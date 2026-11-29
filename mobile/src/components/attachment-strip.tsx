import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Attachment } from '@core/uploads/attachment-list';

import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';

const SIZE = 72;

/**
 * The composer's attachment previews (web: uploads/AttachmentStrip): the local
 * image straight away, dimmed with a spinner while it uploads; on failure a red
 * outline, the reason, and Retry / Remove.
 */
export function AttachmentStrip({
  items,
  onRetry,
  onRemove,
}: {
  items: readonly Attachment[];
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {items.map((a) => (
        <View key={a.id} style={styles.tileWrap}>
          <View style={[styles.tile, a.status === 'error' && styles.tileError]}>
            <Image
              source={{ uri: a.localUrl }}
              style={[styles.image, a.status === 'uploading' && styles.dimmed]}
              contentFit="cover"
              accessibilityLabel={a.name}
            />
            {a.status === 'uploading' ? (
              <ActivityIndicator style={StyleSheet.absoluteFill} color={Brand.ink100} />
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${a.name}`}
              hitSlop={8}
              onPress={() => onRemove(a.id)}
              style={styles.remove}>
              <Text style={styles.removeGlyph}>×</Text>
            </Pressable>
          </View>
          {a.status === 'error' ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText} numberOfLines={2}>
                {a.error}
              </Text>
              <Text accessibilityRole="button" style={styles.retry} onPress={() => onRetry(a.id)}>
                Retry
              </Text>
            </View>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { gap: BrandSpace[2] },
  tileWrap: { width: SIZE, gap: BrandSpace[1] },
  tile: {
    width: SIZE,
    height: SIZE,
    borderRadius: BrandRadius.sm,
    borderWidth: 1,
    borderColor: Brand.rule,
    overflow: 'hidden',
    backgroundColor: Brand.vault700,
  },
  tileError: { borderColor: Brand.danger },
  image: { width: '100%', height: '100%' },
  dimmed: { opacity: 0.45 },
  remove: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  removeGlyph: { color: Brand.ink100, fontSize: 15, lineHeight: 17 },
  errorBox: { gap: 2 },
  errorText: { fontFamily: BrandFont.body, fontSize: 11, color: Brand.danger },
  retry: { fontFamily: BrandFont.mono, fontSize: 12, color: Brand.ink100, textDecorationLine: 'underline' },
});
