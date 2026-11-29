import { Pressable, StyleSheet, Text, ToastAndroid, View } from 'react-native';

import { BrandFont, Brand, BrandSpace } from '@/constants/brand';
import { getImageUploadUrl } from '@/firebase/config';
import { pasteFromClipboard, pickFromGallery } from '@/media/pick-images';
import type { Attachments } from '@/media/use-attachments';

/**
 * "＋ photo" (Android's photo picker — the web's ＋ control) and "paste image"
 * (the clipboard — the web's Cmd/Ctrl+V). Hidden when uploads aren't set up.
 */
export function AttachButtons({ att }: { att: Attachments }) {
  if (!getImageUploadUrl()) return null;
  const full = att.slotsLeft <= 0;

  async function pick() {
    att.addImages(await pickFromGallery(att.slotsLeft));
  }

  async function paste() {
    const image = await pasteFromClipboard();
    if (!image) {
      ToastAndroid.show('No image on the clipboard. Copy one first.', ToastAndroid.SHORT);
      return;
    }
    att.addImages([image]);
  }

  return (
    <View style={styles.row}>
      <Btn label="＋ photo" accessibilityLabel="Add image" disabled={full} onPress={pick} />
      <Btn label="paste image" accessibilityLabel="Paste image" disabled={full} onPress={paste} />
      {full ? <Text style={styles.hint}>8 images max</Text> : null}
    </View>
  );
}

function Btn({
  label,
  accessibilityLabel,
  disabled,
  onPress,
}: {
  label: string;
  accessibilityLabel: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={() => void onPress()}
      style={styles.btn}>
      <Text style={[styles.label, disabled && styles.disabled]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[4] },
  btn: { minHeight: 40, justifyContent: 'center' },
  label: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink300 },
  disabled: { color: Brand.ink500 },
  hint: { fontFamily: BrandFont.mono, fontSize: 12, color: Brand.ink500 },
});
