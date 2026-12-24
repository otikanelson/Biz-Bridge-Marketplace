// Enter the 6-digit code. While the server runs in demo-mail mode the "email" is shown right here.
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Inbox, RotateCw, ShieldCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import * as authApi from '@/api/auth';
import type { ApiError } from '@/api/client';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Gate } from '@/components/layout/Gate';
import { Button } from '@/components/ui/Button';
import { Card, Notice } from '@/components/ui/Card';
import { CodeInput } from '@/components/ui/CodeInput';
import { Heading, Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { timeAgo } from '@/lib/format';
import { goAfterAuth } from '@/lib/nav';
import { space } from '@/theme/tokens';

export default function VerifyEmailRoute() {
  return <Gate title="Verify your email"><VerifyEmail /></Gate>;
}

function VerifyEmail() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { user, meta, updateUser } = useAuth();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<{ tone: 'danger' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const demoMail = meta.mailProvider === 'demo';
  const inbox = useQuery({ queryKey: ['demo-inbox', user?._id], queryFn: authApi.getDemoInbox, enabled: demoMail && !user?.isEmailVerified, staleTime: 0 });
  const latest = inbox.data?.messages[0];
  const demoCode = latest?.text.match(/\b\d{6}\b/)?.[0];

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submit = async (value = code) => {
    if (!/^\d{6}$/.test(value)) return setStatus({ tone: 'danger', text: 'Enter the 6-digit code.' });
    setBusy(true);
    setStatus(null);
    try {
      const res = await authApi.verifyEmail(value);
      updateUser(res.user);
      toast.success('Email verified');
      goAfterAuth(from);
    } catch (e) {
      const err = e as ApiError;
      setStatus({ tone: 'danger', text: err.message });
      if (err.code === 'TOO_MANY_ATTEMPTS' || err.code === 'CODE_EXPIRED') setCode('');
    } finally {
      setBusy(false);
    }
  };
  const resend = async () => {
    setStatus(null);
    try {
      const res = await authApi.resendVerification();
      setCooldown(res.retryAfterSeconds ?? 60);
      setStatus({ tone: 'info', text: demoMail ? 'New code sent. It’s in the demo inbox below.' : 'New code sent. Check your email.' });
      inbox.refetch();
    } catch (e) {
      const err = e as ApiError;
      if (err.data.retryAfterSeconds) setCooldown(Number(err.data.retryAfterSeconds));
      setStatus({ tone: 'danger', text: err.message });
    }
  };

  if (user?.isEmailVerified) {
    return (
      <AuthLayout title="Your email is verified">
        <ShieldCheck size={48} color="#059669" />
        <Button title="Continue" variant="dark" onPress={() => goAfterAuth(from)} />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout
      title="Verify your email"
      text={`We sent a 6-digit code to ${user?.email}. It expires in 10 minutes.`}
      below={
        demoMail ? (
          <Card>
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <Inbox size={20} color="#6b7280" />
              <View style={{ flex: 1 }}>
                <Heading size={15}>Demo inbox</Heading>
                <Text size={13} color="textSubtle">This project doesn’t send real email. Messages that would be emailed to you appear here.</Text>
              </View>
            </View>
            {latest ? (
              <>
                <Text size={13} color="textMuted">{latest.subject} · {timeAgo(latest.createdAt)}</Text>
                {demoCode ? <Button title={`Use code ${demoCode}`} loading={busy} onPress={() => { setCode(demoCode); submit(demoCode); }} /> : <Text size={13}>{latest.text}</Text>}
              </>
            ) : <Text size={13} color="textMuted">{inbox.isPending ? 'Loading…' : 'No messages yet. Tap “Resend code”.'}</Text>}
          </Card>
        ) : null
      }
    >
      {status ? <Notice tone={status.tone}>{status.text}</Notice> : null}
      <CodeInput label="Verification code" value={code} onChangeText={setCode} onSubmitEditing={() => submit()} />
      <Button title="Verify email" variant="primary" loading={busy} onPress={() => submit()} />
      <Button title={cooldown ? `Resend in ${cooldown}s` : 'Resend code'} icon={RotateCw} variant="link" disabled={cooldown > 0} onPress={resend} />
      <Button title="Skip for now and keep browsing" variant="link" onPress={() => goAfterAuth('/services')} />
    </AuthLayout>
  );
}
