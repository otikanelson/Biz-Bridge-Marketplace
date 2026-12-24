import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthLayout } from '@/components/layout/AuthLayout';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Card';
import { Tabs } from '@/components/ui/Chips';
import { Input, PasswordInput } from '@/components/ui/Field';
import { PhotoButton } from '@/components/ui/PhotoButton';
import { Select } from '@/components/ui/Select';
import { Text } from '@/components/ui/Text';
import { options } from '@/constants/categories';
import { LGAS } from '@/constants/locations';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { goAfterAuth, paths } from '@/lib/nav';
import { artisanSchema, check, customerSchema, type FieldErrors } from '@/lib/validation';
import { space } from '@/theme/tokens';
import type { LocalImage } from '@/types';

const EMPTY = { fullName: '', contactName: '', businessName: '', contactPhone: '', lga: '', email: '', username: '', password: '', confirmPassword: '' };

export default function Signup() {
  const params = useLocalSearchParams<{ type?: string; from?: string }>();
  const { register, meta } = useAuth();
  const toast = useToast();
  const type = params.type === 'artisan' ? 'artisan' : 'customer';
  const isArtisan = type === 'artisan';
  const [f, setF] = useState(EMPTY);
  const [photo, setPhoto] = useState<LocalImage | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const bind = (key: keyof typeof EMPTY) => ({
    value: f[key],
    error: errors[key],
    onChangeText: (v: string) => { setF((x) => ({ ...x, [key]: v })); setErrors((e) => ({ ...e, [key]: undefined })); },
  });

  const submit = async () => {
    const found = check(isArtisan ? artisanSchema : customerSchema, f);
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length) return setFailure('Please check the fields marked in red.');
    setBusy(true);
    const common = { email: f.email.trim(), username: f.username.trim(), password: f.password };
    const res = await register(
      type,
      isArtisan
        ? { ...common, contactName: f.contactName.trim(), businessName: f.businessName.trim(), contactPhone: f.contactPhone.trim(), lga: f.lga }
        : { ...common, fullName: f.fullName.trim(), customerLga: f.lga },
      photo,
    );
    setBusy(false);
    if (!res.success) return setFailure(res.message);
    toast.success('Account created');
    if (res.user.isEmailVerified) goAfterAuth(params.from);
    else router.replace(paths.verifyEmail(params.from));
  };

  return (
    <AuthLayout
      title="Create account"
      below={<Text center color="textMuted">Already have an account? <Text weight="600" color="link" accessibilityRole="link" onPress={() => router.push(paths.login(params.from))}>Sign in</Text></Text>}
    >
      <Tabs value={type} onChange={(t) => { router.setParams({ type: t }); setErrors({}); setFailure(''); }} tabs={[{ id: 'customer', label: 'I need a service' }, { id: 'artisan', label: 'I offer services' }]} />
      {failure ? <Notice tone="danger">{failure}</Notice> : null}
      {isArtisan ? (
        <>
          <Input label="Your name" autoComplete="name" {...bind('contactName')} />
          <Input label="Business name" autoComplete="organization" {...bind('businessName')} />
          <Input label="Phone number" keyboardType="phone-pad" autoComplete="tel" placeholder="0803 123 4567" {...bind('contactPhone')} />
        </>
      ) : (
        <Input label="Your name" autoComplete="name" {...bind('fullName')} />
      )}
      <Select label="Local government area" optional={!isArtisan} value={f.lga} options={options(LGAS)} error={errors.lga} onChange={(lga) => { setF((x) => ({ ...x, lga })); setErrors((e) => ({ ...e, lga: undefined })); }} />
      <Input label="Email" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" {...bind('email')} />
      <Input label="Username" autoCapitalize="none" autoCorrect={false} autoComplete="username-new" maxLength={30} {...bind('username')} />
      <PasswordInput label="Password" hint="At least 6 characters." autoComplete="new-password" {...bind('password')} />
      <PasswordInput label="Confirm password" autoComplete="new-password" {...bind('confirmPassword')} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Avatar src={photo?.uri} name={f.businessName || f.fullName || f.contactName} size={48} />
        <PhotoButton title={photo ? 'Change photo' : isArtisan ? 'Add logo or photo (optional)' : 'Add photo (optional)'} square onPick={([img]) => setPhoto(img)} style={{ flex: 1 }} />
      </View>
      <Button title={isArtisan ? 'Create seller account' : 'Create account'} variant="primary" loading={busy} onPress={submit} />
      <Text size={12} color="textSubtle">
        {meta.emailVerification === 'required' ? 'We’ll send a 6-digit code to confirm your email. ' : ''}bizzbridge is an open-source demo, so please don’t use sensitive personal details.
      </Text>
    </AuthLayout>
  );
}
