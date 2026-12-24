// "Request this service". The artisan accepts (creating a booking and a sample agreement) or declines.
import { router, useLocalSearchParams } from 'expo-router';
import { FileCheck2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { createRequest } from '@/api/orders';
import { Gate } from '@/components/layout/Gate';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { AppImage } from '@/components/ui/AppImage';
import { Button } from '@/components/ui/Button';
import { Card, Notice } from '@/components/ui/Card';
import { Chips } from '@/components/ui/Chips';
import { DateField } from '@/components/ui/DateField';
import { Input } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { ErrorState, Loading } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { options } from '@/constants/categories';
import { LGAS } from '@/constants/locations';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useAddresses, useRefreshOrders, useService } from '@/hooks/queries';
import { artisanName, naira, PRICING_LABEL } from '@/lib/format';
import { paths } from '@/lib/nav';
import { enablePush } from '@/lib/push';
import { check, requestSchema, type FieldErrors } from '@/lib/validation';
import { useStyles } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';
import type { SavedAddress } from '@/types';

export default function RequestService() {
  return <Gate title="Request a service" role="customer" why="Sign in to send this artisan a request."><RequestForm /></Gate>;
}

function RequestForm() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  const s = useStyles(styles);
  const toast = useToast();
  const { user, isDemo } = useAuth();
  const refresh = useRefreshOrders();
  const { data: service, error, isPending, refetch } = useService(serviceId);
  const { data: addresses = [] } = useAddresses();
  const [form, setForm] = useState({ tier: '', message: '', preferredDate: '', budget: '', lga: user?.customerLocation?.lga ?? '', address: '', landmark: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sending, setSending] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const fillAddress = (a: SavedAddress) => setForm((f) => ({ ...f, lga: a.lga, address: a.address ?? '', landmark: a.landmark ?? '' }));

  const preferred = addresses.find((a) => a.isDefault);
  const [prefilled, setPrefilled] = useState(false);
  if (preferred && !prefilled) {
    setPrefilled(true); // once, and never over something already typed
    if (!form.address && !form.landmark) fillAddress(preferred);
  }

  if (!service) return <Screen header={<StackHeader title="Request a service" />}>{isPending ? <Loading /> : <ErrorState error={error} onRetry={refetch} />}</Screen>;

  const { pricing } = service;
  const tiers = pricing.type === 'categorized' ? (pricing.categories ?? []) : [];
  const tier = tiers.find((t) => t.name === form.tier) ?? (tiers.length === 1 ? tiers[0] : undefined);
  const price = pricing.type === 'fixed' ? naira(pricing.basePrice) : tiers.length ? (tier ? `${naira(tier.price)} · ${tier.duration}` : 'Choose an option') : 'The artisan will quote a price';

  const send = async () => {
    const found = { ...check(requestSchema, form), ...(tiers.length && !tier ? { tier: 'Choose one of the options.' } : {}) };
    setErrors(found);
    if (Object.keys(found).length) return toast.error(Object.values(found)[0]!);
    setSending(true);
    try {
      const { request } = await createRequest({
        serviceId,
        message: form.message.trim(),
        selectedCategory: tier?.name,
        preferredDate: form.preferredDate,
        budget: pricing.type === 'negotiate' && form.budget ? Number(form.budget) : undefined,
        location: { lga: form.lga, address: form.address.trim(), landmark: form.landmark.trim() },
      });
      await refresh();
      toast.success('Request sent. The artisan has 7 days to respond.');
      router.dismissTo(paths.service(serviceId));
      router.push(paths.request(request._id));
      // A good moment to ask: they are now waiting for an answer.
      if (!isDemo) enablePush(true).catch(() => {});
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen header={<StackHeader title="Request a service" />} footer={<Button title="Send request" variant="primary" loading={sending} onPress={send} style={{ flex: 1 }} />}>
      <Card style={{ flexDirection: 'row' }}>
        <AppImage src={service.images?.[0]} style={{ width: 64, height: 64, borderRadius: radius.sm }} />
        <View style={{ flex: 1 }}>
          <Text weight="600" numberOfLines={2}>{service.title}</Text>
          <Text size={13} color="textMuted">by {artisanName(service.artisan)}</Text>
          <Text size={14}><Text size={14} color="textSubtle">{PRICING_LABEL[pricing.type]}: </Text>{price}</Text>
        </View>
      </Card>
      <Card>
        {tiers.length > 0 && (
          <View style={{ gap: space.sm }}>
            <Text size={14} weight="500">Choose an option</Text>
            {tiers.map((t) => {
              const on = tier?.name === t.name;
              return (
                <Pressable key={t.name} onPress={() => set('tier')(t.name)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={[s.tier, on && s.tierOn]}>
                  <View style={{ flex: 1 }}>
                    <Text weight="600">{t.name}</Text>
                    <Text size={13} color="textMuted">{[t.duration, t.description].filter(Boolean).join(' · ')}</Text>
                  </View>
                  <Text weight="700">{naira(t.price)}</Text>
                </Pressable>
              );
            })}
            {errors.tier ? <Text size={12} color="danger">{errors.tier}</Text> : null}
          </View>
        )}
        <Input label="What do you need?" multiline maxLength={1000} value={form.message} onChangeText={set('message')} error={errors.message} placeholder="Sizes, colours, materials, anything the artisan should know" />
        <DateField label="Preferred start date" value={form.preferredDate} onChange={set('preferredDate')} error={errors.preferredDate} />
        {pricing.type === 'negotiate' && (
          <Input label="Your budget (₦)" optional keyboardType="number-pad" value={form.budget} onChangeText={(v) => set('budget')(v.replace(/\D/g, ''))} placeholder="e.g. 40000" />
        )}
      </Card>
      <Card title="Where should the work happen?">
        {addresses.length > 0 && (
          <Chips
            options={addresses.map((a) => ({ id: a._id, label: a.label }))}
            value={addresses.find((a) => a.lga === form.lga && (a.address ?? '') === form.address)?._id ?? ''}
            onChange={(id) => fillAddress(addresses.find((a) => a._id === id)!)}
          />
        )}
        <Select label="Local government area" value={form.lga} options={options(LGAS)} onChange={set('lga')} error={errors.lga} />
        <Input label="Street address" optional hint="Shared with the artisan." maxLength={200} value={form.address} onChangeText={set('address')} autoComplete="street-address" />
        <Input label="Nearest landmark" optional maxLength={100} value={form.landmark} onChangeText={set('landmark')} />
      </Card>
      <Notice icon={FileCheck2}>
        The artisan has 7 days to accept or decline. If they accept, you’ll get a sample agreement to confirm. Payment is arranged directly with the artisan; bizzbridge never handles money.
      </Notice>
    </Screen>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    tier: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderWidth: 1, borderColor: c.borderStrong, borderRadius: radius.md },
    tierOn: { borderColor: c.primaryBorder, backgroundColor: c.warningBg },
  });
