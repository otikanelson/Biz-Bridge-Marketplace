import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Switch, View } from 'react-native';

import { updateMyProfile, uploadProfileImage } from '@/api/users';
import { Gate } from '@/components/layout/Gate';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card, Notice, Row, RowGroup } from '@/components/ui/Card';
import { Chips } from '@/components/ui/Chips';
import { Input } from '@/components/ui/Field';
import { PhotoButton } from '@/components/ui/PhotoButton';
import { Select } from '@/components/ui/Select';
import { ErrorState, Loading } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { CATEGORIES, options } from '@/constants/categories';
import { LGAS } from '@/constants/locations';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useMyProfile } from '@/hooks/queries';
import { goBack } from '@/lib/nav';
import { artisanProfileSchema, check, type FieldErrors } from '@/lib/validation';
import { useTheme } from '@/theme/ThemeProvider';
import type { LocalImage, Profile } from '@/types';

export default function EditProfile() {
  return <Gate title="Edit profile"><Loader /></Gate>;
}
function Loader() {
  const { isDemo } = useAuth();
  const { data, error, isPending, refetch } = useMyProfile();
  if (isDemo) return <Screen header={<StackHeader title="Edit profile" />}><Notice tone="info">The demo account can’t change its profile. Create your own account to do this.</Notice></Screen>;
  if (!data) return <Screen header={<StackHeader title="Edit profile" />}>{isPending ? <Loading /> : <ErrorState error={error} onRetry={refetch} />}</Screen>;
  return <EditForm profile={data} />;
}

function EditForm({ profile: p }: { profile: Profile }) {
  const { refreshUser } = useAuth();
  const { colors } = useTheme();
  const toast = useToast();
  const qc = useQueryClient();
  const isArtisan = p.role === 'artisan';
  const [photo, setPhoto] = useState<LocalImage | null>(null);
  const [f, setF] = useState({
    fullName: p.fullName ?? '',
    lga: (isArtisan ? p.location?.lga : p.customerLocation?.lga) ?? '',
    contactName: p.contactName ?? '',
    businessName: p.businessName ?? '',
    businessDescription: p.businessDescription ?? '',
    phoneNumber: p.phoneNumber ?? '',
    whatsappNumber: p.whatsappNumber ?? '',
    address: p.location?.address ?? '',
    websiteURL: p.business?.websiteURL ?? '',
    instagram: p.business?.socialMedia?.instagram ?? '',
    yearEstablished: p.business?.yearEstablished ? String(p.business.yearEstablished) : '',
    experience: p.professional?.experience ?? '',
  });
  const [picks, setPicks] = useState<string[]>((isArtisan ? p.professional?.specialties : p.preferences?.favoriteCategories) ?? []);
  const [show, setShow] = useState({
    showPhoneNumber: p.settings?.showPhoneNumber ?? true,
    showWhatsApp: p.settings?.showWhatsApp ?? true,
    showAddress: p.settings?.showAddress ?? false,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const bind = (key: keyof typeof f) => ({
    value: f[key],
    error: errors[key],
    onChangeText: (v: string) => { setF((x) => ({ ...x, [key]: v })); setErrors((e) => ({ ...e, [key]: undefined })); },
  });
  const toggle = (c: string) => setPicks((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]));

  const save = async () => {
    const found = isArtisan ? check(artisanProfileSchema, f) : f.fullName.trim() ? {} : { fullName: 'Enter your name.' };
    setErrors(found);
    if (Object.keys(found).length) return toast.error(Object.values(found)[0]!);
    setSaving(true);
    try {
      const t = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()])) as typeof f;
      const fields: Record<string, unknown> = isArtisan
        ? {
            contactName: t.contactName, businessName: t.businessName, businessDescription: t.businessDescription, phoneNumber: t.phoneNumber,
            'location.lga': t.lga, 'location.address': t.address, 'professional.experience': t.experience, 'professional.specialties': picks,
            ...Object.fromEntries(Object.entries(show).map(([k, v]) => [`settings.${k}`, v])),
          }
        : { fullName: t.fullName, 'customerLocation.lga': t.lga, 'preferences.favoriteCategories': picks };
      if (isArtisan) {
        // The API checks the format of these, so an emptied one is sent as null.
        fields.whatsappNumber = t.whatsappNumber || null;
        fields['business.websiteURL'] = t.websiteURL || null;
        fields['business.socialMedia.instagram'] = t.instagram || null;
        fields['business.yearEstablished'] = t.yearEstablished ? Number(t.yearEstablished) : null;
      }
      if (photo) await uploadProfileImage(photo);
      await updateMyProfile(fields);
      await Promise.all([refreshUser(), qc.invalidateQueries({ queryKey: ['me'] }), qc.invalidateQueries({ queryKey: ['profile'] })]);
      toast.success('Profile updated');
      goBack();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const toggles = [
    ['showPhoneNumber', 'Show my phone number'],
    ['showWhatsApp', 'Show my WhatsApp number'],
    ['showAddress', 'Show my street address'],
  ] as const;
  return (
    <Screen header={<StackHeader title="Edit profile" />} footer={<Button title="Save changes" variant="primary" loading={saving} onPress={save} style={{ flex: 1 }} />}>
      <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Avatar src={photo?.uri ?? p.profileImage} name={f.businessName || f.contactName || f.fullName} size={68} />
        <View style={{ flex: 1, gap: 4 }}>
          <PhotoButton title="Change photo" square onPick={([img]) => setPhoto(img)} />
          <Text size={12} color="textSubtle">{p.username} · {p.email}</Text>
        </View>
      </Card>
      {isArtisan ? (
        <>
          <Card title="Your business">
            <Input label="Your name" {...bind('contactName')} autoComplete="name" maxLength={100} />
            <Input label="Business name" optional {...bind('businessName')} maxLength={150} />
            <Input label="About your business" optional multiline maxLength={1000} {...bind('businessDescription')} />
            <Input label="Experience" optional multiline maxLength={500} {...bind('experience')} />
            <Input label="Year you started" optional keyboardType="number-pad" maxLength={4} {...bind('yearEstablished')} />
          </Card>
          <Card title="Contact">
            <Input label="Phone number" keyboardType="phone-pad" autoComplete="tel" {...bind('phoneNumber')} />
            <Input label="WhatsApp number" optional keyboardType="phone-pad" {...bind('whatsappNumber')} />
            <Select label="Local government area" value={f.lga} options={options(LGAS)} onChange={(lga) => setF((x) => ({ ...x, lga }))} />
            <Input label="Street address" optional maxLength={200} {...bind('address')} />
            <Input label="Website" optional keyboardType="url" autoCapitalize="none" autoCorrect={false} placeholder="https://" {...bind('websiteURL')} />
            <Input label="Instagram username" optional autoCapitalize="none" autoCorrect={false} {...bind('instagram')} />
          </Card>
          <RowGroup title="What people can see">
            {toggles.map(([key, label], i) => (
              <Row
                key={key}
                title={label}
                last={i === toggles.length - 1}
                right={<Switch accessibilityLabel={label} value={show[key]} onValueChange={(v) => setShow((x) => ({ ...x, [key]: v }))} trackColor={{ true: colors.primaryBorder, false: colors.borderStrong }} thumbColor="#fff" />}
              />
            ))}
          </RowGroup>
        </>
      ) : (
        <Card>
          <Input label="Your name" autoComplete="name" maxLength={100} {...bind('fullName')} />
          <Select label="Local government area" value={f.lga} options={options(LGAS)} onChange={(lga) => setF((x) => ({ ...x, lga }))} />
        </Card>
      )}
      <Card title={isArtisan ? 'Your specialties' : 'Crafts you’re interested in'}>
        <Chips wrap options={CATEGORIES.map((c) => ({ id: c, label: c }))} value={picks} onChange={toggle} />
      </Card>
    </Screen>
  );
}
