import { router } from 'expo-router';
import { TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';

import { deleteAccount } from '@/api/users';
import { Gate } from '@/components/layout/Gate';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Card, Notice } from '@/components/ui/Card';
import { PasswordInput } from '@/components/ui/Field';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { confirm } from '@/lib/confirm';
import { paths } from '@/lib/nav';

function Form() {
  const { isArtisan, logout } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!password) return setError('Enter your password to confirm.');
    if (!(await confirm('Delete your account for good?', 'This can’t be undone.', 'Delete account'))) return;
    setBusy(true);
    setError('');
    try {
      const { message } = await deleteAccount(password);
      await logout();
      router.dismissTo(paths.home);
      toast.success(message);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  const points = [
    'Your profile, saved items, addresses and the messages you sent are deleted.',
    isArtisan ? 'Your listings are deleted and open requests are declined.' : 'Your open requests are cancelled.',
    'Active bookings are cancelled and the other person is told.',
    'The people you worked with keep a record of past bookings and any reviews, without your name or street address. What you typed when requesting a job stays in that record.',
  ];
  return (
    <Screen header={<StackHeader title="Delete account" />}>
      <Notice tone="danger" icon={TriangleAlert}>This is permanent. Nobody can bring the account back.</Notice>
      <Card title="What happens">{points.map((p) => <Text key={p} color="textMuted">{`•  ${p}`}</Text>)}</Card>
      <Card>
        <PasswordInput label="Your password" value={password} onChangeText={setPassword} error={error} />
        <Button title="Delete my account" variant="danger" loading={busy} onPress={submit} />
      </Card>
    </Screen>
  );
}
export default function DeleteAccount() {
  return <Gate title="Delete account"><Form /></Gate>;
}
