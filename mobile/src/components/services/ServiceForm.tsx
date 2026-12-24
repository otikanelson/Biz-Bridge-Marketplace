// Add or edit a service in five steps, like the website's ServicesAdd page.
import { router } from 'expo-router';
import { Check, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';

import * as api from '@/api/services';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { AppImage } from '@/components/ui/AppImage';
import { Button } from '@/components/ui/Button';
import { Card, Notice } from '@/components/ui/Card';
import { Chips } from '@/components/ui/Chips';
import { Input } from '@/components/ui/Field';
import { PhotoButton } from '@/components/ui/PhotoButton';
import { Heading, Text } from '@/components/ui/Text';
import { CATEGORIES, TIERED_CATEGORIES } from '@/constants/categories';
import { LGAS, LOCALITIES } from '@/constants/locations';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useRefreshServices } from '@/hooks/queries';
import { listPrice } from '@/lib/format';
import { goBack, paths } from '@/lib/nav';
import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';
import type { LocalImage, Pricing, PricingType, Service, ServiceLocation } from '@/types';

const STEPS = ['Basics', 'Category', 'Pricing', 'Areas', 'Review'];
const MAX_PHOTOS = 5;
type TierRow = { name: string; price: string; duration: string; description: string; on: boolean };

const PRICING: { type: PricingType; title: string; text: string }[] = [
  { type: 'fixed', title: 'Fixed price', text: 'One price for the whole job.' },
  { type: 'categorized', title: 'Tiered', text: 'A price for each option, such as shelving or cabinets.' },
  { type: 'negotiate', title: 'Negotiable', text: 'Customers describe the job and you quote a price.' },
];

export function ServiceForm({ service }: { service?: Service }) {
  const s = useStyles(styles);
  const { colors } = useTheme();
  const toast = useToast();
  const refresh = useRefreshServices();
  const { needsVerification } = useAuth();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(service?.title ?? '');
  const [description, setDescription] = useState(service?.description ?? '');
  const [category, setCategory] = useState(service?.category ?? '');
  const [type, setType] = useState<PricingType>(service?.pricing.type ?? 'fixed');
  const [price, setPrice] = useState(service?.pricing.basePrice ? String(service.pricing.basePrice) : '');
  const [duration, setDuration] = useState(service?.pricing.baseDuration ?? '');
  const [tiers, setTiers] = useState<TierRow[]>(() => (service?.pricing.categories ?? []).map((t) => ({ name: t.name, price: String(t.price), duration: t.duration, description: t.description ?? '', on: true })));
  const [areas, setAreas] = useState<ServiceLocation[]>(service?.locations ?? []);
  const [openLga, setOpenLga] = useState('');
  const [tags, setTags] = useState((service?.tags ?? []).join(', '));
  const [kept, setKept] = useState<string[]>(service?.images ?? []);
  const [added, setAdded] = useState<LocalImage[]>([]);
  const [isActive, setIsActive] = useState(service?.isActive ?? true);
  const photos = kept.length + added.length;
  const tiered = TIERED_CATEGORIES.includes(category);

  // Suggest the website's standard options for this craft. What the artisan already set is kept.
  useEffect(() => {
    if (type !== 'categorized' || !tiered) return;
    let stale = false;
    api.getBreakdown(category).then((list) => {
      if (stale) return;
      setTiers((old) => {
        const chosen = old.filter((t) => t.on);
        const rest = list.filter((x) => !chosen.some((t) => t.name === x.name));
        return [...chosen, ...rest.map((x) => ({ name: x.name, price: String(x.defaultPrice), duration: x.duration, description: x.description, on: false }))];
      });
    }).catch((e) => toast.error((e as Error).message));
    return () => { stale = true; };
  }, [category, type, tiered, toast]);

  const chooseCategory = (c: string) => {
    if (c !== category) setTiers([]);
    setCategory(c);
    if (type === 'categorized' && !TIERED_CATEGORIES.includes(c)) setType('fixed');
  };
  const editTier = (name: string, change: Partial<TierRow>) => setTiers((all) => all.map((t) => (t.name === name ? { ...t, ...change } : t)));
  const isArea = (a: ServiceLocation) => areas.some((x) => x.name === a.name && x.lga === a.lga && x.type === a.type);
  const toggleArea = (a: ServiceLocation) => setAreas((all) => (isArea(a) ? all.filter((x) => !(x.name === a.name && x.lga === a.lga && x.type === a.type)) : [...all, a]));

  const pricing: Pricing =
    type === 'fixed'
      ? { type, basePrice: Number(price), baseDuration: duration.trim() }
      : type === 'categorized'
        ? { type, categories: tiers.filter((t) => t.on).map((t) => ({ name: t.name, price: Number(t.price), duration: t.duration.trim(), description: t.description })) }
        : { type };

  const problem = (at: number) => {
    if (at === 0) return !title.trim() ? 'Give your service a title.' : !description.trim() ? 'Describe your service.' : '';
    if (at === 1) return category ? '' : 'Choose a category.';
    if (at === 2) {
      if (type === 'fixed') return !Number(price) ? 'Enter a price.' : !duration.trim() ? 'Say how long it takes.' : '';
      if (type === 'categorized') return !pricing.categories?.length ? 'Choose at least one option.' : pricing.categories.some((t) => !t.price || !t.duration) ? 'Give every chosen option a price and duration.' : '';
    }
    if (at === 3) return areas.length ? '' : 'Choose at least one area.';
    return '';
  };
  const next = () => {
    const msg = problem(step);
    if (msg) return toast.error(msg);
    setStep(step + 1);
  };
  const back = () => (step ? setStep(step - 1) : goBack());

  const save = async () => {
    if (!service && needsVerification) return router.push(paths.verifyEmail());
    setSaving(true);
    try {
      const draft: api.ServiceDraft = {
        title, description, category, pricing, locations: areas, isActive, newImages: added,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        removeImages: (service?.images ?? []).filter((x) => !kept.includes(x)),
      };
      const saved = service ? await api.updateService(service._id, draft) : await api.createService(draft);
      await refresh();
      toast.success(service ? 'Changes saved' : 'Your service is listed. Add an advert to show it off.');
      if (service) goBack();
      else router.replace(paths.advert(saved._id));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      key={step} // each step starts at the top
      header={<StackHeader title={service ? 'Edit service' : 'Add a service'} />}
      footer={
        <>
          <Button title={step ? 'Back' : 'Cancel'} onPress={back} disabled={saving} style={{ flex: 1 }} />
          {step < STEPS.length - 1 ? <Button title="Next" variant="primary" onPress={next} style={{ flex: 1 }} /> : <Button title={service ? 'Save changes' : 'Publish'} variant="primary" loading={saving} onPress={save} style={{ flex: 1 }} />}
        </>
      }
    >
      <View accessible accessibilityLabel={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
        <View style={{ flexDirection: 'row', gap: 6 }}>{STEPS.map((x, i) => <View key={x} style={[s.bar, i <= step && { backgroundColor: colors.brand }]} />)}</View>
        <Text size={13} color="textSubtle" style={{ marginTop: 6 }}>Step {step + 1} of {STEPS.length}</Text>
        <Heading size={20}>{STEPS[step]}</Heading>
      </View>

      {step === 0 && (
        <Card>
          <Input label="Title" placeholder="e.g. Solid wood dining table" maxLength={120} value={title} onChangeText={setTitle} />
          <Input label="Description" multiline maxLength={3000} placeholder="What you make, the materials you use, what the customer gets" value={description} onChangeText={setDescription} />
          <View style={{ gap: space.sm }}>
            <Text size={14} weight="500">Photos <Text size={14} color="textSubtle">({photos} of {MAX_PHOTOS})</Text></Text>
            {photos > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                {[...kept.map((uri) => ({ uri, drop: () => setKept((k) => k.filter((x) => x !== uri)) })), ...added.map((a) => ({ uri: a.uri, drop: () => setAdded((l) => l.filter((x) => x !== a)) }))].map((p, i) => (
                  <View key={p.uri}>
                    <AppImage src={p.uri} accessibilityLabel={`Photo ${i + 1}`} style={{ width: 104, height: 104, borderRadius: radius.sm }} />
                    <Pressable onPress={p.drop} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove photo ${i + 1}`} style={s.remove}><X size={14} color="#fff" /></Pressable>
                    {i === 0 ? <View style={s.cover}><Text size={10} weight="700" style={{ color: '#fff' }}>Cover</Text></View> : null}
                  </View>
                ))}
              </ScrollView>
            )}
            {photos < MAX_PHOTOS && <PhotoButton title="Add photos" limit={MAX_PHOTOS - photos} onPick={(imgs) => setAdded((l) => [...l, ...imgs])} />}
          </View>
        </Card>
      )}

      {step === 1 && (
        <Card>
          <Text color="textMuted">Customers filter by this.</Text>
          <Chips wrap options={CATEGORIES.map((c) => ({ id: c, label: c }))} value={category} onChange={chooseCategory} />
        </Card>
      )}

      {step === 2 && (
        <>
          <View style={{ gap: space.sm }}>
            {PRICING.map((p) => {
              const off = p.type === 'categorized' && !tiered;
              const on = type === p.type;
              return (
                <Pressable key={p.type} disabled={off} onPress={() => setType(p.type)} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: off }} style={[s.option, on && s.optionOn, off && { opacity: 0.5 }]}>
                  <View style={{ flex: 1 }}>
                    <Text weight="600">{p.title}</Text>
                    <Text size={13} color="textMuted">{off ? `Only for ${TIERED_CATEGORIES.join(', ')}.` : p.text}</Text>
                  </View>
                  {on ? <Check size={20} color={colors.warning} /> : null}
                </Pressable>
              );
            })}
          </View>
          {type === 'fixed' && (
            <Card>
              <Input label="Price (₦)" keyboardType="number-pad" value={price} onChangeText={(v) => setPrice(v.replace(/\D/g, ''))} placeholder="e.g. 45000" />
              <Input label="How long it takes" value={duration} onChangeText={setDuration} placeholder="e.g. 5–7 days" />
            </Card>
          )}
          {type === 'categorized' && (
            <Card title="Your options">
              <Text size={13} color="textMuted">Turn on the ones you offer and set your price.</Text>
              {tiers.map((t) => (
                <View key={t.name} style={s.tier}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                    <View style={{ flex: 1 }}>
                      <Text weight="600">{t.name}</Text>
                      <Text size={13} color="textSubtle">{t.description}</Text>
                    </View>
                    <Switch accessibilityLabel={`Offer ${t.name}`} value={t.on} onValueChange={(on) => editTier(t.name, { on })} trackColor={{ true: colors.primaryBorder, false: colors.borderStrong }} thumbColor="#fff" />
                  </View>
                  {t.on && (
                    <View style={{ flexDirection: 'row', gap: space.md }}>
                      <View style={{ flex: 1 }}><Input label="Price (₦)" keyboardType="number-pad" value={t.price} onChangeText={(v) => editTier(t.name, { price: v.replace(/\D/g, '') })} /></View>
                      <View style={{ flex: 1 }}><Input label="Duration" value={t.duration} onChangeText={(v) => editTier(t.name, { duration: v })} /></View>
                    </View>
                  )}
                </View>
              ))}
            </Card>
          )}
          {type === 'negotiate' && <Notice>Your listing will say “Quote on request”. When a request comes in, you can name a price as you accept it.</Notice>}
        </>
      )}

      {step === 3 && (
        <Card>
          <Text color="textMuted">Where do you work? Tap an LGA to add all of it. Tap “Choose areas” to pick places inside it.</Text>
          {areas.length > 0 && <Text size={13} weight="600">{areas.map((a) => a.name).join(', ')}</Text>}
          {LGAS.map((lga) => {
            const whole: ServiceLocation = { name: lga, lga, type: 'lga' };
            const open = openLga === lga;
            return (
              <View key={lga} style={{ gap: space.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <View style={{ flex: 1 }}><Chips wrap options={[{ id: lga, label: lga }]} value={isArea(whole) ? lga : ''} onChange={() => toggleArea(whole)} /></View>
                  <Button size="sm" variant="link" title={open ? 'Hide areas' : 'Choose areas'} onPress={() => setOpenLga(open ? '' : lga)} />
                </View>
                {open && (
                  <View style={{ paddingLeft: space.lg }}>
                    <Chips
                      wrap
                      options={LOCALITIES[lga].map((l) => ({ id: l, label: l }))}
                      value={areas.filter((a) => a.lga === lga && a.type === 'locality').map((a) => a.name)}
                      onChange={(name) => toggleArea({ name, lga, type: 'locality' })}
                    />
                  </View>
                )}
              </View>
            );
          })}
        </Card>
      )}

      {step === 4 && (
        <>
          <Card>
            {photos > 0 ? <AppImage src={kept[0] ?? added[0]?.uri} style={{ width: '100%', height: 180, borderRadius: radius.sm }} /> : <Notice tone="warning">No photos yet. Listings with photos are easier to choose.</Notice>}
            <View>
              <Heading size={18}>{title}</Heading>
              <Text color="textMuted">{category} · {listPrice({ pricing })}</Text>
            </View>
            <Text size={14} color="textMuted" numberOfLines={5}>{description}</Text>
            <Text size={13} color="textSubtle">Areas: {areas.map((a) => a.name).join(', ')}</Text>
          </Card>
          <Card>
            <Input label="Search words" optional hint="Separate with commas, e.g. wardrobe, iroko, carpentry" autoCapitalize="none" value={tags} onChangeText={setTags} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <View style={{ flex: 1 }}>
                <Text weight="500">Visible to customers</Text>
                <Text size={13} color="textSubtle">Turn off to keep it paused.</Text>
              </View>
              <Switch accessibilityLabel="Visible to customers" value={isActive} onValueChange={setIsActive} trackColor={{ true: colors.primaryBorder, false: colors.borderStrong }} thumbColor="#fff" />
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    bar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: c.muted },
    remove: { position: 'absolute', top: 5, right: 5, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center' },
    cover: { position: 'absolute', left: 5, bottom: 5, backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 4, paddingHorizontal: 6 },
    option: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderWidth: 1, borderColor: c.borderStrong, borderRadius: radius.md, backgroundColor: c.surface },
    optionOn: { borderColor: c.primaryBorder, backgroundColor: c.warningBg },
    tier: { gap: space.sm, paddingTop: space.md, borderTopWidth: 1, borderTopColor: c.border },
  });
