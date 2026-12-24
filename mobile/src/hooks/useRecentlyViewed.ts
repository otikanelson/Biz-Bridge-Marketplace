import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { readJson, writeJson } from '@/lib/storage';

const KEY = 'bizzbridge_recently_viewed_v1'; // same key as the website
const MAX = 10;

export async function addRecentlyViewed(id: string) {
  const ids = (await readJson<string[]>(KEY)) ?? [];
  await writeJson(KEY, [id, ...ids.filter((x) => x !== id)].slice(0, MAX));
}

/** Ids of the last services opened, re-read each time the screen comes into view. */
export function useRecentlyViewed() {
  const [ids, setIds] = useState<string[]>([]);
  useFocusEffect(
    useCallback(() => {
      readJson<string[]>(KEY).then((next) => {
        if (next) setIds((old) => (old.join() === next.join() ? old : next));
      });
    }, []),
  );
  return ids;
}
