import { Image, type ImageContentFit } from 'expo-image';
import { Pressable, StyleSheet, Text, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';

import { useImageRetry } from '@core/uploads/use-image-retry';

import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';

interface RemoteImageProps {
  url: string;
  style: StyleProp<ImageStyle>;
  contentFit: ImageContentFit;
  accessibilityLabel?: string;
  /** Show a Retry button once automatic retries run out. Off for thumbnails (already pressable). */
  retryButton?: boolean;
}

/**
 * An attachment image that recovers from imgbb's transient failures, using the
 * same retry policy as the web (`src/uploads/use-image-retry`). expo-image
 * reports an error status as a failed load; a placeholder served as a success
 * is caught by its 180×180 size.
 */
export function RemoteImage({ url, style, contentFit, accessibilityLabel, retryButton = false }: RemoteImageProps) {
  const img = useImageRetry(url);

  if (img.failed) {
    return (
      <View style={[style as StyleProp<ViewStyle>, styles.state]} accessibilityRole="image" accessibilityLabel="Image unavailable">
        <Text style={styles.stateText}>Image unavailable</Text>
        {retryButton ? (
          <Pressable accessibilityRole="button" onPress={img.retry} style={styles.retry}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <Image
      source={{ uri: img.src }}
      style={[style, img.retrying ? styles.hidden : null]}
      contentFit={contentFit}
      accessibilityLabel={accessibilityLabel}
      onLoad={(e) => img.onLoad(e.source.width, e.source.height)}
      onError={img.onError}
    />
  );
}

const styles = StyleSheet.create({
  // While a retry waits, what loaded was imgbb's error card.
  hidden: { opacity: 0 },
  state: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: BrandSpace[2],
    padding: BrandSpace[1],
    backgroundColor: Brand.vault700,
  },
  stateText: { fontFamily: BrandFont.mono, fontSize: 10, color: Brand.ink500, textAlign: 'center' },
  retry: {
    backgroundColor: Brand.brass,
    borderRadius: BrandRadius.sm,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  retryText: { fontFamily: BrandFont.body, fontWeight: '600', fontSize: 14, color: Brand.vault900 },
});
