// Advert builder: a small landing page for a service, made of blocks.
import { router, useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router';
import { ChevronDown, ChevronUp, Plus, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import * as api from '@/api/services';
import { Gate } from '@/components/layout/Gate';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { AdvertContent, ADVERT_ICONS } from '@/components/services/AdvertContent';
import { AppImage } from '@/components/ui/AppImage';
import { Button } from '@/components/ui/Button';
import { Badge, Card, Row, RowGroup } from '@/components/ui/Card';
import { Chips, Tabs } from '@/components/ui/Chips';
import { Input } from '@/components/ui/Field';
import { PhotoButton } from '@/components/ui/PhotoButton';
import { Sheet } from '@/components/ui/Sheet';
import { ErrorState, Loading } from '@/components/ui/States';
import { Heading, Text } from '@/components/ui/Text';
import { BLOCK_LABEL, blockProblem, ICON_NAMES, MAX_BLOCKS, MAX_ITEMS, newBlock, TEMPLATES } from '@/constants/adverts';
import { useToast } from '@/context/ToastContext';
import { useMyServices, useRefreshServices } from '@/hooks/queries';
import { confirm } from '@/lib/confirm';
import { paths } from '@/lib/nav';
import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';
import type { AdvertBlock, LocalImage, Service } from '@/types';

export default function AdvertRoute() {
  return <Gate title="Advert" role="artisan"><Loader /></Gate>;
}
function Loader() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  const { data, error, isPending, refetch } = useMyServices();
  const service = data?.find((s) => s._id === serviceId);
  if (service) return <Builder service={service} />;
  return <Screen header={<StackHeader title="Advert" />}>{isPending ? <Loading /> : <ErrorState error={error ?? new Error('This isn’t one of your services.')} onRetry={refetch} />}</Screen>;
}

function Builder({ service }: { service: Service }) {
  const toast = useToast();
  const refresh = useRefreshServices();
  const navigation = useNavigation();
  const [blocks, setBlocks] = useState<AdvertBlock[]>(() => [...(service.richContent?.blocks ?? [])].sort((a, b) => a.order - b.order));
  const [live, setLive] = useState(!!service.richContent?.enabled);
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const [adding, setAdding] = useState(false);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState<'draft' | 'publish' | 'delete' | null>(null);
  const [dirty, setDirty] = useState(false);

  usePreventRemove(dirty, ({ data }) => {
    confirm('Leave without saving?', 'Your changes to this advert will be lost.', 'Leave').then((ok) => ok && navigation.dispatch(data.action));
  });

  const change = (next: AdvertBlock[]) => { setBlocks(next); setDirty(true); };
  const update = (b: AdvertBlock) => change(blocks.map((x) => (x.id === b.id ? b : x)));
  const move = (i: number, by: number) => { const next = [...blocks]; [next[i], next[i + by]] = [next[i + by], next[i]]; change(next); };

  const save = async (publish: boolean) => {
    setChecked(true);
    if (!blocks.length) return toast.error('Add a block first.');
    if (blocks.some(blockProblem)) { setTab('edit'); return toast.error('Some blocks need finishing. They’re marked in red.'); }
    setSaving(publish ? 'publish' : 'draft');
    try {
      await api.saveAdvert(service._id, blocks.map((b, order) => ({ ...b, order })), publish);
      setLive(publish);
      setDirty(false);
      await refresh();
      toast.success(publish ? 'Your advert is live' : 'Draft saved. Customers can’t see it.');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(null);
    }
  };
  const remove = async () => {
    if (!(await confirm('Remove this advert?', 'The listing itself stays. This can’t be undone.', 'Remove'))) return;
    setSaving('delete');
    try {
      await api.deleteAdvert(service._id);
      setBlocks([]);
      setLive(false);
      setDirty(false);
      await refresh();
      toast.success('Advert removed');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(null);
    }
  };

  return (
    <Screen
      header={<StackHeader title="Advert" />}
      footer={
        blocks.length ? (
          <>
            <Button title={live ? 'Unpublish' : 'Save draft'} loading={saving === 'draft'} disabled={!!saving} onPress={() => save(false)} style={{ flex: 1 }} />
            <Button title={live ? 'Update' : 'Publish'} variant="primary" loading={saving === 'publish'} disabled={!!saving} onPress={() => save(true)} style={{ flex: 1 }} />
          </>
        ) : undefined
      }
    >
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Heading size={18} numberOfLines={2} style={{ flexShrink: 1 }}>{service.title}</Heading>
          <Badge label={live ? 'Live' : blocks.length ? 'Draft' : 'None yet'} tone={live ? 'green' : 'gray'} />
        </View>
        <Text size={14} color="textMuted">Shown on your service page under “From the artisan”.</Text>
      </View>
      {!blocks.length ? (
        <>
          <RowGroup title="Start from a template">
            {TEMPLATES.map((t, i) => <Row key={t.name} title={t.name} subtitle={t.text} onPress={() => change(t.build())} last={i === TEMPLATES.length - 1} />)}
          </RowGroup>
          <Button title="Start with a blank advert" icon={Plus} onPress={() => setAdding(true)} />
          <Button title="Skip for now" variant="link" onPress={() => router.dismissTo(paths.dashboard({ tab: 'listings' }))} />
        </>
      ) : (
        <>
          <Tabs value={tab} onChange={setTab} tabs={[{ id: 'edit', label: 'Edit' }, { id: 'preview', label: 'Preview' }]} />
          {tab === 'preview' ? <AdvertContent blocks={blocks.map((b, order) => ({ ...b, order }))} /> : (
            <>
              {blocks.map((b, i) => (
                <BlockEditor
                  key={b.id}
                  block={b}
                  serviceId={service._id}
                  problem={checked ? blockProblem(b) : null}
                  onChange={update}
                  onUp={i > 0 ? () => move(i, -1) : undefined}
                  onDown={i < blocks.length - 1 ? () => move(i, 1) : undefined}
                  onDelete={() => change(blocks.filter((x) => x.id !== b.id))}
                />
              ))}
              <Button title={blocks.length >= MAX_BLOCKS ? `That’s the maximum of ${MAX_BLOCKS}` : 'Add a block'} icon={Plus} disabled={blocks.length >= MAX_BLOCKS} onPress={() => setAdding(true)} />
              <Button title="Remove advert" icon={Trash2} variant="link" loading={saving === 'delete'} onPress={remove} />
            </>
          )}
        </>
      )}
      <Sheet open={adding} onClose={() => setAdding(false)} title="Add a block">
        {(Object.keys(BLOCK_LABEL) as AdvertBlock['type'][]).map((type) => (
          <Button key={type} title={BLOCK_LABEL[type]} onPress={() => { change([...blocks, newBlock(type)]); setAdding(false); }} />
        ))}
      </Sheet>
    </Screen>
  );
}

type EditorProps = { block: AdvertBlock; serviceId: string; problem: string | null; onChange: (b: AdvertBlock) => void; onUp?: () => void; onDown?: () => void; onDelete: () => void };

function BlockEditor({ block: b, serviceId, problem, onChange, onUp, onDown, onDelete }: EditorProps) {
  const { colors } = useTheme();
  const s = useStyles(styles);
  const toast = useToast();
  const [uploading, setUploading] = useState(false);
  const [iconFor, setIconFor] = useState<number | null>(null);

  const upload = async (images: LocalImage[], done: (urls: string[]) => void) => {
    setUploading(true);
    try {
      done(await Promise.all(images.map((img) => api.uploadAdvertImage(serviceId, img))));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };
  const tool = (Icon: typeof ChevronUp, label: string, onPress?: () => void) => (
    <Pressable onPress={onPress} disabled={!onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={label} style={!onPress && { opacity: 0.3 }}><Icon size={20} color={colors.textMuted} /></Pressable>
  );

  let body;
  if (b.type === 'heading') {
    body = (
      <>
        <Input label="Title" maxLength={80} value={b.data.title} onChangeText={(title) => onChange({ ...b, data: { ...b.data, title } })} />
        <Input label="Subtitle" optional maxLength={160} value={b.data.subtitle ?? ''} onChangeText={(subtitle) => onChange({ ...b, data: { ...b.data, subtitle } })} />
      </>
    );
  } else if (b.type === 'banner' || b.type === 'imageText') {
    body = (
      <>
        {b.data.image ? <AppImage src={b.data.image} style={s.image} /> : null}
        <PhotoButton title={b.data.image ? 'Change photo' : 'Add photo'} loading={uploading} onPick={(imgs) => upload(imgs, ([image]) => onChange({ ...b, data: { ...b.data, image } } as AdvertBlock))} />
        {b.type === 'banner' ? (
          <Input label="Describe the photo" optional hint="Read out to people who can’t see it." maxLength={100} value={b.data.alt ?? ''} onChangeText={(alt) => onChange({ ...b, data: { ...b.data, alt } })} />
        ) : (
          <>
            <Input label="Title" maxLength={80} value={b.data.title} onChangeText={(title) => onChange({ ...b, data: { ...b.data, title } })} />
            <Input label="Text" multiline maxLength={600} value={b.data.text} onChangeText={(text) => onChange({ ...b, data: { ...b.data, text } })} />
            <Chips wrap options={[{ id: 'left', label: 'Photo first' }, { id: 'right', label: 'Text first' }]} value={b.data.imagePosition} onChange={(imagePosition: 'left' | 'right') => onChange({ ...b, data: { ...b.data, imagePosition } })} />
          </>
        )}
      </>
    );
  } else if (b.type === 'gallery') {
    const { images } = b.data;
    const set = (next: typeof images) => onChange({ ...b, data: { images: next } });
    body = (
      <>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {images.map((img, i) => (
            <View key={`${img.image}-${i}`}>
              <AppImage src={img.image} style={{ width: 92, height: 92, borderRadius: radius.sm }} />
              <Pressable onPress={() => set(images.filter((_, j) => j !== i))} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove photo ${i + 1}`} style={s.remove}><X size={13} color="#fff" /></Pressable>
            </View>
          ))}
        </View>
        {images.length < MAX_ITEMS && <PhotoButton title={`Add photos (${images.length} of ${MAX_ITEMS})`} limit={MAX_ITEMS - images.length} loading={uploading} onPick={(imgs) => upload(imgs, (urls) => set([...images, ...urls.map((image) => ({ image, alt: '' }))]))} />}
      </>
    );
  } else {
    const { items } = b.data;
    const set = (next: typeof items) => onChange({ ...b, data: { items: next } });
    const edit = (i: number, change: Partial<(typeof items)[number]>) => set(items.map((x, j) => (j === i ? { ...x, ...change } : x)));
    body = (
      <>
        {items.map((it, i) => {
          const Icon = ADVERT_ICONS[it.icon];
          return (
            <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>
              <Pressable onPress={() => setIconFor(i)} accessibilityRole="button" accessibilityLabel={`Change icon, now ${it.icon}`} style={s.icon}><Icon size={22} color={colors.brandText} /></Pressable>
              <View style={{ flex: 1, gap: 6 }}>
                <Input placeholder="Title" maxLength={40} value={it.title} onChangeText={(title) => edit(i, { title })} />
                <Input placeholder="Short text" maxLength={60} value={it.text} onChangeText={(text) => edit(i, { text })} />
              </View>
              {items.length > 1 ? <View style={{ justifyContent: 'center' }}>{tool(X, `Remove highlight ${i + 1}`, () => set(items.filter((_, j) => j !== i)))}</View> : null}
            </View>
          );
        })}
        {items.length < MAX_ITEMS && <Button size="sm" title="Add a highlight" icon={Plus} onPress={() => set([...items, { icon: 'heart', title: '', text: '' }])} style={{ alignSelf: 'flex-start' }} />}
        <Sheet open={iconFor !== null} onClose={() => setIconFor(null)} title="Choose an icon">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {ICON_NAMES.map((name) => {
              const Icon = ADVERT_ICONS[name];
              return <Pressable key={name} onPress={() => { edit(iconFor!, { icon: name }); setIconFor(null); }} accessibilityRole="button" accessibilityLabel={name} style={s.icon}><Icon size={24} color={colors.text} /></Pressable>;
            })}
          </View>
        </Sheet>
      </>
    );
  }
  return (
    <Card style={!!problem && { borderColor: colors.danger }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <Text weight="600" style={{ flex: 1 }}>{BLOCK_LABEL[b.type]}</Text>
        {tool(ChevronUp, 'Move up', onUp)}
        {tool(ChevronDown, 'Move down', onDown)}
        {tool(Trash2, 'Delete block', onDelete)}
      </View>
      {body}
      {problem ? <Text size={13} color="danger">{problem}</Text> : null}
    </Card>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    image: { width: '100%', height: 150, borderRadius: radius.sm },
    remove: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center' },
    icon: { width: 46, height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: c.borderStrong, alignItems: 'center', justifyContent: 'center' },
  });
