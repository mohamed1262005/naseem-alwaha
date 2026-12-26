import { forwardRef, useEffect, useState, type ImgHTMLAttributes } from 'react';
import { idbDel, idbGet, idbKeys, idbSet } from '@/lib/idb';

// Drop-in replacement for <img>. Remote images are saved on the device (IndexedDB) the first time they load,
// so they still show when the phone is offline and they load instantly the next time.
const MAX_IMAGES = 300;
const MAX_BYTES = 2_000_000; // do not store a single image bigger than ~2 MB
type Entry = { blob: Blob; at: number };

const urlCache = new Map<string, string>();
const inflight = new Set<string>();

async function trim() {
  try {
    const keys = (await idbKeys('images')) as string[];
    if (keys.length <= MAX_IMAGES) return;
    const entries = await Promise.all(keys.map(async (k) => ({ k, at: ((await idbGet<Entry>('images', k)) ?? { at: 0 }).at })));
    entries.sort((a, b) => a.at - b.at);
    for (const e of entries.slice(0, keys.length - MAX_IMAGES + 20)) await idbDel('images', e.k);
  } catch { /* ignore */ }
}

async function saveInBackground(src: string) {
  if (inflight.has(src)) return;
  inflight.add(src);
  try {
    const res = await fetch(src, { mode: 'cors' });
    if (!res.ok) return;
    const blob = await res.blob();
    if (blob.size > MAX_BYTES || !blob.type.startsWith('image/')) return;
    await idbSet('images', src, { blob, at: Date.now() } satisfies Entry);
    void trim();
  } catch { /* offline or blocked by CORS: keep using the normal URL */ }
  finally { inflight.delete(src); }
}

export const CachedImg = forwardRef<HTMLImageElement, ImgHTMLAttributes<HTMLImageElement>>(function CachedImg(props, ref) {
  const { src, ...rest } = props;
  const remote = typeof src === 'string' && /^https?:\/\//i.test(src);
  const [cached, setCached] = useState<string | undefined>(() => (remote ? urlCache.get(src as string) : undefined));

  useEffect(() => {
    if (!remote) { setCached(undefined); return; }
    const url = src as string;
    const known = urlCache.get(url);
    if (known) { setCached(known); return; }
    let alive = true;
    (async () => {
      try {
        const hit = await idbGet<Entry>('images', url);
        if (hit?.blob) {
          const objUrl = URL.createObjectURL(hit.blob);
          urlCache.set(url, objUrl);
          if (alive) setCached(objUrl);
          void idbSet('images', url, { blob: hit.blob, at: Date.now() } satisfies Entry);
        } else {
          void saveInBackground(url);
        }
      } catch { /* ignore */ }
    })();
    return () => { alive = false; };
  }, [src, remote]);

  return <img ref={ref} {...rest} src={cached ?? src} />;
});

export default CachedImg;
