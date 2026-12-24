import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Switch, View } from 'react-native';

import * as api from '@/api/users';
import { Gate } from '@/components/layout/Gate';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { Sheet } from '@/components/ui/Sheet';
import { CardSkeletons, EmptyState, ErrorState } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { options } from '@/constants/categories';
import { LGAS, LOCALITIES } from '@/constants/locations';
import { useToast } from '@/context/ToastContext';
import { keys, useAddresses } from '@/hooks/queries';
import { confirm } from '@/lib/confirm';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import type { SavedAddress } from '@/types';

const MAX = 5;

function AddressSheet({ address, onClose, onSaved }: { address: SavedAddress | null; onClose: () => void; onSaved: (list: SavedAddress[]) => void }) {
  const toast = useToast();
  const { colors } = useTheme();
  const [f, setF] = useState({
    label: address?.label ?? '', lga: address?.lga ?? '', locality: address?.locality ?? '', address: address?.address ?? '',
    landmark: address?.landmark ?? '', isDefault: address?.isDefault ?? false,
  });
  const set = (key: 'label' | 'lga' | 'locality' | 'address' | 'landmark') => (v: string) => setF((x) => ({ ...x, [key]: v, ...(key === 'lga' ? { locality: '' } : {}) }));
  const save = useMutation({
    mutationFn: () => (address ? api.updateAddress(address._id, f) : api.addAddress(f)),
    onSuccess: ({ addresses }) => { onSaved(addresses); onClose(); toast.success('Address saved'); },
    onError: (e) => { onClose(); toast.error(e.message); },
  });
  return (
    <Sheet
      open
      onClose={onClose}
      title={address ? 'Edit address' : 'New address'}
      footer={<Button title="Save address" variant="primary" loading={save.isPending} disabled={!f.label.trim() || !f.lga} onPress={() => save.mutate()} style={{ flex: 1 }} />}
    >
      <Input label="Name" placeholder="Home, office…" maxLength={50} value={f.label} onChangeText={set('label')} />
      <Select label="Local government area" value={f.lga} options={options(LGAS)} onChange={set('lga')} />
      {f.lga ? <Select label="Area" optional value={f.locality} options={options(LOCALITIES[f.lga] ?? [])} onChange={set('locality')} /> : null}
      <Input label="Street address" optional maxLength={200} value={f.address} onChangeText={set('address')} autoComplete="street-address" />
      <Input label="Nearest landmark" optional maxLength={100} value={f.landmark} onChangeText={set('landmark')} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text weight="500">Use this by default</Text>
        <Switch accessibilityLabel="Use this by default" value={f.isDefault} onValueChange={(isDefault) => setF((x) => ({ ...x, isDefault }))} trackColor={{ true: colors.primaryBorder, false: colors.borderStrong }} thumbColor="#fff" />
      </View>
    </Sheet>
  );
}

function AddressList() {
  const toast = useToast();
  const qc = useQueryClient();
  const { data, error, isPending, refetch } = useAddresses();
  const [editing, setEditing] = useState<SavedAddress | 'new' | null>(null);
  const store = (list: SavedAddress[]) => qc.setQueryData(keys.addresses, list);
  const remove = async (a: SavedAddress) => {
    if (!(await confirm('Delete this address?', a.label, 'Delete'))) return;
    try {
      store((await api.deleteAddress(a._id)).addresses);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  return (
    <Screen
      header={<StackHeader title="Saved addresses" />}
      onRefresh={refetch}
      footer={data?.length ? <Button title={data.length >= MAX ? `You can save up to ${MAX}` : 'Add an address'} icon={Plus} variant="primary" disabled={data.length >= MAX} onPress={() => setEditing('new')} style={{ flex: 1 }} /> : undefined}
    >
      {isPending ? <CardSkeletons /> : !data ? <ErrorState error={error} onRetry={refetch} /> : data.length ? data.map((a) => (
        <Card key={a._id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Text weight="600">{a.label}</Text>
            {a.isDefault ? <Badge label="Default" tone="green" /> : null}
          </View>
          <Text size={14} color="textMuted">{[a.address, a.landmark && `near ${a.landmark}`, a.locality, a.lga].filter(Boolean).join(', ')}</Text>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button size="sm" title="Edit" icon={Pencil} onPress={() => setEditing(a)} />
            <Button size="sm" title="Delete" icon={Trash2} variant="danger" onPress={() => remove(a)} />
          </View>
        </Card>
      )) : (
        <EmptyState icon={MapPin} title="No saved addresses" action={<Button title="Add an address" icon={Plus} variant="primary" onPress={() => setEditing('new')} />}>Save the places you use often to fill in requests faster.</EmptyState>
      )}
      {editing && <AddressSheet address={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={store} />}
    </Screen>
  );
}

export default function Addresses() {
  return <Gate title="Saved addresses"><AddressList /></Gate>;
}
