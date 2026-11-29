import * as Clipboard from 'expo-clipboard';
import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

import type { LocalImage } from './upload-image';

const extOf = (mime: string) => (mime.split('/')[1] ?? 'jpg').replace('jpeg', 'jpg');

/**
 * Android's system photo picker (the web's ＋ file picker). On Android 13+ it
 * needs no storage permission: the system hands over only the chosen photos.
 */
export async function pickFromGallery(limit: number): Promise<LocalImage[]> {
  if (limit <= 0) return [];
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: limit > 1,
    selectionLimit: limit,
    quality: 1,
  });
  if (result.canceled) return [];
  return result.assets.slice(0, limit).map((a, i) => {
    const type = a.mimeType ?? 'image/jpeg';
    return {
      uri: a.uri,
      name: a.fileName ?? `photo-${Date.now()}-${i}.${extOf(type)}`,
      type,
      ...(a.fileSize !== undefined ? { size: a.fileSize } : {}),
    };
  });
}

/**
 * The image on the clipboard (the web's Cmd/Ctrl+V), written to the app's
 * cache folder so it can be uploaded as a file. Null when there is none.
 */
export async function pasteFromClipboard(): Promise<LocalImage | null> {
  if (!(await Clipboard.hasImageAsync())) return null;
  const image = await Clipboard.getImageAsync({ format: 'png' });
  if (!image) return null;
  const base64 = image.data.replace(/^data:image\/\w+;base64,/, '');
  const file = new File(Paths.cache, `pasted-${Date.now()}.png`);
  file.writeSync(base64, { encoding: 'base64' });
  const size = file.size;
  return {
    uri: file.uri,
    name: 'pasted-image.png',
    type: 'image/png',
    ...(size != null ? { size } : {}),
  };
}
