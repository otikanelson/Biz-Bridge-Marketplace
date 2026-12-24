import { router, useLocalSearchParams } from 'expo-router';
import { MousePointerClick } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { TextInput, View } from 'react-native';

import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Card';
import { Input, PasswordInput } from '@/components/ui/Field';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { goAfterAuth, paths } from '@/lib/nav';
import { check, loginSchema, type FieldErrors } from '@/lib/validation';
import { space } from '@/theme/tokens';

export default function Login() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { login, demoLogin, meta } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState<'login' | 'demo' | null>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const submit = async () => {
    const found = check(loginSchema, { email, password });
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length) return;
    setBusy('login');
    const res = await login(email.trim(), password);
    setBusy(null);
    if (res.success) goAfterAuth(from);
    else setFailure(res.message);
  };
  const tryDemo = async () => {
    setBusy('demo');
    setFailure('');
    const res = await demoLogin();
    setBusy(null);
    if (res.success) goAfterAuth(from ?? '/services');
    else setFailure(res.message);
  };

  return (
    <AuthLayout
      title="Sign in"
      below={
        <View style={{ gap: space.sm }}>
          <Text center color="textMuted">New to bizzbridge?</Text>
          <Button title="Create customer account" onPress={() => router.push(paths.signup({ type: 'customer', from }))} />
          <Button title="List your services" onPress={() => router.push(paths.signup({ type: 'artisan' }))} />
        </View>
      }
    >
      {failure ? <Notice tone="danger">{failure}</Notice> : null}
      <Input
        label="Email" value={email} onChangeText={setEmail} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
        autoComplete="email" textContentType="username" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <PasswordInput ref={passwordRef} label="Password" value={password} onChangeText={setPassword} error={errors.password} textContentType="password" returnKeyType="go" onSubmitEditing={submit} />
      <Button title="Sign in" variant="primary" loading={busy === 'login'} disabled={!!busy} onPress={submit} />
      {meta.passwordResetEnabled ? <Button title="Forgot your password?" variant="link" onPress={() => router.push(paths.forgotPassword)} /> : null}
      {meta.demoLoginEnabled ? (
        <View style={{ gap: space.sm }}>
          <Text center size={13} color="textSubtle">Just looking around?</Text>
          <Button title="Try as a customer" variant="dark" icon={MousePointerClick} loading={busy === 'demo'} disabled={!!busy} onPress={tryDemo} />
          <Text center size={12} color="textSubtle">No sign-up · shared demo account that resets daily</Text>
        </View>
      ) : null}
    </AuthLayout>
  );
}
