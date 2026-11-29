import { useCallback, useEffect, useRef, useState } from 'react';

import { MAX_ATTACHMENTS } from '@core/domain';
import {
  MAX_IMAGE_BYTES,
  doneUrls,
  hasError,
  isUploading,
  markDone,
  markError,
  markRetrying,
  remainingSlots,
  removeEntry,
  type Attachment,
} from '@core/uploads/attachment-list';

import { uploadImage, type LocalImage } from './upload-image';

let counter = 0;
const newId = () => `att-${Date.now()}-${++counter}`;

/** Same rules as the web's `validateFile`, for a device file instead of a DOM File. */
function validate(image: LocalImage): string | null {
  if (!image.type.startsWith('image/')) return 'Not an image';
  if (image.size !== undefined && image.size > MAX_IMAGE_BYTES) return 'Over 32 MB';
  return null;
}

/**
 * Android counterpart of the web's useIssueAttachments: the shared, pure
 * attachment-list state machine, driven by device files and `uploadImage`.
 * One AbortController per upload; everything in flight is cancelled on
 * unmount. Submitting is blocked while anything is uploading or has failed —
 * a failed image must be retried or removed, as on the web.
 */
export function useAttachments() {
  const [items, setItems] = useState<Attachment[]>([]);
  const itemsRef = useRef<Attachment[]>([]);
  const controllers = useRef(new Map<string, AbortController>());
  const files = useRef(new Map<string, LocalImage>());

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const startUpload = useCallback((id: string, image: LocalImage) => {
    const ac = new AbortController();
    controllers.current.set(id, ac);
    uploadImage(image, ac.signal)
      .then((url) => setItems((list) => markDone(list, id, url)))
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setItems((list) => markError(list, id, err instanceof Error ? err.message : 'Upload failed.'));
      })
      .finally(() => controllers.current.delete(id));
  }, []);

  const addImages = useCallback(
    (incoming: LocalImage[]) => {
      let slots = remainingSlots(itemsRef.current, MAX_ATTACHMENTS);
      const added: Attachment[] = [];
      for (const image of incoming) {
        if (slots <= 0) break;
        slots -= 1;
        const id = newId();
        const reason = validate(image);
        if (reason) {
          added.push({ id, name: image.name, localUrl: image.uri, status: 'error', error: reason });
          continue;
        }
        files.current.set(id, image);
        added.push({ id, name: image.name, localUrl: image.uri, status: 'uploading' });
        startUpload(id, image);
      }
      itemsRef.current = [...itemsRef.current, ...added];
      setItems((list) => [...list, ...added]);
    },
    [startUpload],
  );

  const retry = useCallback(
    (id: string) => {
      const image = files.current.get(id);
      if (!image) return;
      setItems((list) => markRetrying(list, id));
      startUpload(id, image);
    },
    [startUpload],
  );

  const remove = useCallback((id: string) => {
    controllers.current.get(id)?.abort();
    controllers.current.delete(id);
    files.current.delete(id);
    setItems((list) => removeEntry(list, id));
  }, []);

  const reset = useCallback(() => {
    for (const ac of controllers.current.values()) ac.abort();
    controllers.current.clear();
    files.current.clear();
    itemsRef.current = [];
    setItems([]);
  }, []);

  useEffect(() => {
    const inFlight = controllers.current;
    return () => {
      for (const ac of inFlight.values()) ac.abort();
    };
  }, []);

  return {
    items,
    addImages,
    retry,
    remove,
    reset,
    slotsLeft: remainingSlots(items, MAX_ATTACHMENTS),
    isUploading: isUploading(items),
    hasError: hasError(items),
    urls: doneUrls(items),
  };
}

export type Attachments = ReturnType<typeof useAttachments>;
