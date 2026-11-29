import { RemoteImage } from '@/components/remote-image';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand, BrandFont, BrandSpace } from '@/constants/brand';

/**
 * Full-screen image viewer (web: ui/Lightbox). Prev/next when there's more
 * than one; Android Back, the × button, or a tap on the backdrop closes it.
 */
export function Lightbox({
  urls,
  index,
  onClose,
  onIndexChange,
}: {
  urls: readonly string[];
  index: number;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const many = urls.length > 1;
  const go = (delta: number) => onIndexChange((index + delta + urls.length) % urls.length);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close image" />
        <RemoteImage
          url={urls[index]!}
          style={styles.image}
          contentFit="contain"
          accessibilityLabel={`Image ${index + 1} of ${urls.length}`}
          retryButton
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          hitSlop={8}
          style={[styles.close, { top: insets.top + BrandSpace[2] }]}>
          <Text style={styles.closeGlyph}>×</Text>
        </Pressable>
        {many ? (
          <View style={[styles.nav, { bottom: insets.bottom + BrandSpace[5] }]}>
            <NavBtn label="‹" a11y="Previous image" onPress={() => go(-1)} />
            <Text style={styles.counter}>
              {index + 1} / {urls.length}
            </Text>
            <NavBtn label="›" a11y="Next image" onPress={() => go(1)} />
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function NavBtn({ label, a11y, onPress }: { label: string; a11y: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress} hitSlop={8} style={styles.navBtn}>
      <Text style={styles.navGlyph}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center' },
  image: { width: '100%', height: '78%' },
  close: {
    position: 'absolute',
    right: BrandSpace[3],
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeGlyph: { color: Brand.ink100, fontSize: 30, lineHeight: 32 },
  nav: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: BrandSpace[5],
  },
  navBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  navGlyph: { color: Brand.ink100, fontSize: 32, lineHeight: 34 },
  counter: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink300 },
});
