import { useState } from 'react';

import * as authApi from '@/api/auth';
import { Gate } from '@/components/layout/Gate';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Card, Notice } from '@/components/ui/Card';
import { PasswordInput } from '@/components/ui/Field';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { goBack } from '@/lib/nav';
import { check, passwordSchema, type FieldErrors } from '@/lib/validation';

function Form() {
  const { startSession } = useAuth();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const found = { ...check(passwordSchema, { password, confirmPassword }), ...(current ? {} : { current: 'Enter your current password.' }) };
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const res = await authApi.changePassword(current, password);
      await startSession(res); // the old session no longer works
      toast.success(res.message);
      goBack();
    } catch (e) {
      setErrors({ form: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen header={<StackHeader title="Change password" />}>
      <Card>
        {errors.form ? <Notice tone="danger">{errors.form}</Notice> : null}
        <PasswordInput label="Current password" value={current} onChangeText={setCurrent} error={errors.current} />
        <PasswordInput label="New password" hint="At least 6 characters." autoComplete="new-password" value={password} onChangeText={setPassword} error={errors.password} />
        <PasswordInput label="Confirm new password" autoComplete="new-password" value={confirmPassword} onChangeText={setConfirm} error={errors.confirmPassword} />
        <Button title="Change password" variant="primary" loading={busy} onPress={submit} />
      </Card>
      <Notice>Other phones and browsers signed in to your account will be signed out.</Notice>
    </Screen>
  );
}
export default function ChangePassword() {
  return <Gate title="Change password"><Form /></Gate>;
}
