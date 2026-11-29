import { File } from 'expo-file-system';

import { getImageUploadUrl } from '@/firebase/config';

/** An image on the device, ready to upload: a file/content URI plus its name and type. */
export interface LocalImage {
  uri: string;
  name: string;
  type: string;
  /** Bytes, when the picker reports it. */
  size?: number;
}

/**
 * POST one image to the Cloudflare Worker (worker/) — the same contract as the
 * web's WorkerImageUploader:
 *
 *   POST <endpoint>   multipart/form-data, field "image"
 *   → 200 { "url": "https://i.ibb.co/…" }
 *   → 4xx/5xx { "error": "reason" }
 *
 * Rejects with a message safe to show.
 *
 * Expo SDK 58's global fetch is Expo's own (expo/fetch), not React Native's:
 * its multipart encoder rejects RN's legacy `{ uri, name, type }` part with
 * "Unsupported FormDataPart implementation". It takes any object with
 * `name`, `type` and `bytes()` instead — so the name and MIME type stay ours
 * (the Worker requires `image/*`) and expo-file-system reads the bytes.
 */
export async function uploadImage(image: LocalImage, signal?: AbortSignal): Promise<string> {
  const endpoint = getImageUploadUrl();
  if (!endpoint) throw new Error('Image uploads are not set up (no VITE_IMAGE_UPLOAD_URL).');

  const source = new File(image.uri);
  const part = { name: image.name, type: image.type, bytes: () => source.bytes() };
  const body = new FormData();
  body.append('image', part as unknown as Blob, image.name);

  let res: Response;
  try {
    res = await fetch(endpoint, { method: 'POST', body, ...(signal ? { signal } : {}) });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw err;
    console.warn('Image upload fetch failed', err);
    throw new Error("Couldn't reach the image server. Check your connection and retry.");
  }
  const data = (await res.json().catch(() => null)) as { url?: unknown; error?: unknown } | null;
  if (!res.ok || !data || typeof data.url !== 'string') {
    throw new Error(
      data && typeof data.error === 'string' ? data.error : `Upload failed (${res.status}).`,
    );
  }
  return data.url;
}
