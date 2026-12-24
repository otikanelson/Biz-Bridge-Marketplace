import { useState } from 'react';

import * as authApi from '@/api/auth';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Card';
import { CodeInput } from '@/components/ui/CodeInput';
import { Input, PasswordInput } from '@/components/ui/Field';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { goAfterAuth, goBack } from '@/lib/nav';
import { check, emailSchema, passwordSchema, type FieldErrors } from '@/lib/validation';

export default function ForgotPassword() {
  const { startSession, meta } = useAuth();
  const toast = useToast();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (found: FieldErrors, action: () => Promise<void>) => {
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setFailure((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const send = () => run(check(emailSchema, { email }), async () => {
    toast.success((await authApi.forgotPassword(email.trim())).message);
    setStep('code');
  });
  const reset = () =>
    run({ ...check(passwordSchema, { password, confirmPassword }), ...(code.length === 6 ? {} : { code: 'Enter the 6-digit code.' }) }, async () => {
      await startSession(await authApi.resetPassword(email.trim(), code, password));
      toast.success('Password changed. You’re signed in.');
      goAfterAuth();
    });

  if (!meta.passwordResetEnabled) {
    return (
      <AuthLayout title="Forgot your password?" text="This server isn’t set up to send email, so passwords can’t be reset here.">
        <Button title="Go back" onPress={goBack} />
      </AuthLayout>
    );
  }
  return step === 'email' ? (
    <AuthLayout title="Forgot your password?" text="Enter your email and we’ll send you a code to choose a new one.">
      {failure ? <Notice tone="danger">{failure}</Notice> : null}
      <Input label="Email" value={email} onChangeText={setEmail} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" onSubmitEditing={send} />
      <Button title="Send code" variant="primary" loading={busy} onPress={send} />
    </AuthLayout>
  ) : (
    <AuthLayout title="Choose a new password" text={`If ${email.trim()} has an account, a code is on its way. It expires in 15 minutes.`}>
      {failure ? <Notice tone="danger">{failure}</Notice> : null}
      <CodeInput label="Code from the email" value={code} onChangeText={setCode} error={errors.code} />
      <PasswordInput label="New password" hint="At least 6 characters." autoComplete="new-password" value={password} onChangeText={setPassword} error={errors.password} />
      <PasswordInput label="Confirm new password" autoComplete="new-password" value={confirmPassword} onChangeText={setConfirm} error={errors.confirmPassword} />
      <Button title="Change password" variant="primary" loading={busy} onPress={reset} />
      <Button title="Use a different email" variant="link" onPress={() => { setStep('email'); setFailure(''); }} />
    </AuthLayout>
  );
}
