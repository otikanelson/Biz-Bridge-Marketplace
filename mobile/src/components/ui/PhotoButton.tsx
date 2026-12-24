// "Add photo" with a choice of camera or gallery.
import { Camera, ImagePlus, Images } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { useToast } from '@/context/ToastContext';
import { ImageError, pickImages, takePhoto } from '@/lib/images';
import type { LocalImage } from '@/types';
import { Button } from './Button';
import { Sheet } from './Sheet';

type Props = { onPick: (images: LocalImage[]) => void; limit?: number; square?: boolean; title?: string; disabled?: boolean; loading?: boolean; children?: ReactNode; style?: StyleProp<ViewStyle> };

export function PhotoButton({ onPick, limit = 1, square, title = 'Add photo', disabled, loading, children, style }: Props) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const run = async (source: typeof pickImages) => {
    setOpen(false);
    // iOS can't show the picker until the sheet has gone.
    if (Platform.OS === 'ios') await new Promise((r) => setTimeout(r, 450));
    try {
      const images = await source({ limit, square });
      if (images.length) onPick(images);
    } catch (e) {
      toast.error(e instanceof ImageError ? e.message : 'Couldn’t open your photos.');
    }
  };
  const press = () => (Platform.OS === 'web' ? run(pickImages) : setOpen(true));
  return (
    <>
      {children ? (
        <Pressable onPress={press} disabled={disabled} accessibilityRole="button" accessibilityLabel={title} style={style}>{children}</Pressable>
      ) : (
        <Button title={title} icon={ImagePlus} onPress={press} disabled={disabled} loading={loading} style={style} />
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        <Button title="Take a photo" icon={Camera} onPress={() => run(takePhoto)} />
        <Button title={limit > 1 ? `Choose from gallery (up to ${limit})` : 'Choose from gallery'} icon={Images} onPress={() => run(pickImages)} />
      </Sheet>
    </>
  );
}
