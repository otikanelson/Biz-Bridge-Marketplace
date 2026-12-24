// Starting points for the advert builder. The wording makes no promises on the artisan's behalf.
import type { AdvertBlock, IconName } from '@/types';

type BlockType = AdvertBlock['type'];
export const BLOCK_LABEL: Record<BlockType, string> = {
  banner: 'Banner photo', heading: 'Heading', featureStrip: 'Highlights', imageText: 'Photo with text', gallery: 'Gallery',
};
export const MAX_BLOCKS = 12;
export const MAX_ITEMS = 4;
export const ICON_NAMES: IconName[] = [
  'hammer', 'ruler', 'truck', 'shield', 'clock', 'award', 'leaf', 'sparkles', 'palette', 'wrench', 'star', 'heart', 'check-circle', 'zap', 'package', 'users',
];

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const item = (icon: IconName, title = '', text = '') => ({ icon, title, text });

export function newBlock(type: BlockType): AdvertBlock {
  const base = { id: newId(), order: 0 };
  switch (type) {
    case 'banner': return { ...base, type, data: { image: '', alt: '' } };
    case 'heading': return { ...base, type, data: { title: '', subtitle: '' } };
    case 'featureStrip': return { ...base, type, data: { items: [item('star'), item('clock')] } };
    case 'imageText': return { ...base, type, data: { image: '', alt: '', title: '', text: '', imagePosition: 'left' } };
    case 'gallery': return { ...base, type, data: { images: [] } };
  }
}

export const TEMPLATES: { name: string; text: string; build: () => AdvertBlock[] }[] = [
  {
    name: 'Show the work',
    text: 'A banner, a heading and four highlights',
    build: () => [
      newBlock('banner'),
      { ...newBlock('heading'), type: 'heading', data: { title: 'Made by hand, made for you', subtitle: 'Say in one line what makes your work yours' } },
      {
        ...newBlock('featureStrip'), type: 'featureStrip',
        data: { items: [item('ruler', 'Made to measure', 'Built to the size you need'), item('palette', 'Your colours', 'Choose the finish you like'), item('clock', 'Clear timing', 'You know the dates before we start'), item('hammer', 'Hand-finished', 'Every piece finished by hand')] },
      },
    ],
  },
  {
    name: 'Tell your story',
    text: 'A heading and a photo with text',
    build: () => [
      { ...newBlock('heading'), type: 'heading', data: { title: 'Our workshop', subtitle: 'Where the work happens' } },
      { ...newBlock('imageText'), type: 'imageText', data: { image: '', alt: '', title: 'How we work', text: 'Describe how you started, the materials you use and the steps from first message to finished piece.', imagePosition: 'left' } },
    ],
  },
  { name: 'Photo gallery', text: 'A heading and up to four photos', build: () => [{ ...newBlock('heading'), type: 'heading', data: { title: 'Recent work', subtitle: '' } }, newBlock('gallery')] },
];

/** Mirrors the API's rules, so problems show next to the block instead of after saving. */
export function blockProblem(b: AdvertBlock): string | null {
  switch (b.type) {
    case 'banner': return b.data.image ? null : 'Add a photo.';
    case 'heading': return b.data.title.trim() ? null : 'Add a title.';
    case 'featureStrip': return !b.data.items.length ? 'Add at least one highlight.' : b.data.items.some((i) => !i.title.trim() || !i.text.trim()) ? 'Give every highlight a title and text.' : null;
    case 'imageText': return !b.data.image ? 'Add a photo.' : !b.data.title.trim() || !b.data.text.trim() ? 'Add a title and text.' : null;
    case 'gallery': return b.data.images.length < 2 ? 'Add at least two photos.' : null;
  }
}
