// Picking photos from the gallery or camera.
import * as ImagePicker from 'expo-image-picker';

import type { LocalImage } from '@/types';

const MAX_BYTES = 5 * 1024 * 1024; // the API's limit

export class ImageError extends Error {}

function toLocal(asset: ImagePicker.ImagePickerAsset): LocalImage {
  if (asset.fileSize && asset.fileSize > MAX_BYTES) throw new ImageError('That photo is over 5 MB. Choose a smaller one.');
  const type = asset.mimeType ?? 'image/jpeg';
  if (!/^image\/(jpe?g|png|gif|webp)$/.test(type)) throw new ImageError('Use a JPG, PNG, GIF or WebP photo.');
  const extension = type.split('/')[1].replace('jpeg', 'jpg');
  return { uri: asset.uri, type, name: `photo-${Date.now()}.${extension}`, file: asset.file };
}

type Options = { limit?: number; square?: boolean };

/** Returns [] when the person changes their mind. */
export async function pickImages({ limit = 1, square = false }: Options = {}): Promise<LocalImage[]> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.6,
    allowsMultipleSelection: limit > 1,
    selectionLimit: limit,
    allowsEditing: square,
    aspect: square ? [1, 1] : undefined,
  });
  return res.canceled ? [] : res.assets.slice(0, limit).map(toLocal);
}

export async function takePhoto({ square = false }: Options = {}): Promise<LocalImage[]> {
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  if (!granted) throw new ImageError("Camera access is off. You can turn it on in your phone's settings.");
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6, allowsEditing: square, aspect: square ? [1, 1] : undefined });
  return res.canceled ? [] : res.assets.map(toLocal);
}
