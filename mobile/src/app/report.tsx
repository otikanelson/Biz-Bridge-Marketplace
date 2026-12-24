import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { REPORT_REASONS, sendReport, type ReportTarget } from '@/api/social';
import { Gate } from '@/components/layout/Gate';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/context/ToastContext';
import { goBack } from '@/lib/nav';

const WHAT: Record<ReportTarget, string> = { service: 'this listing', user: 'this person', conversation: 'this conversation' };

function Form() {
  const { type, id } = useLocalSearchParams<{ type: ReportTarget; id: string }>();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      const { message } = await sendReport({ targetType: type, targetId: id, reason, details: details.trim() });
      toast.success(message);
      goBack();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen header={<StackHeader title="Report" />}>
      <Card title={`What’s wrong with ${WHAT[type] ?? 'this'}?`}>
        <Select title="Reason" value={reason} options={REPORT_REASONS} onChange={setReason} placeholder="Choose a reason" />
        <Input label="Details" optional multiline maxLength={500} value={details} onChangeText={setDetails} />
        <Button title="Send report" variant="primary" disabled={!reason} loading={busy} onPress={submit} />
        <Text size={12} color="textSubtle">The other person isn’t told who reported them. bizzbridge does not settle disputes about bookings.</Text>
      </Card>
    </Screen>
  );
}
export default function Report() {
  return <Gate title="Report"><Form /></Gate>;
}
