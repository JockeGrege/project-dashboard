import { useIncomingShare } from 'expo-sharing';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AddIdeaForm } from '@/components/add-idea-form';
import { Brand, BrandFont, BrandSpace } from '@/constants/brand';
import type { LocalImage } from '@/media/upload-image';

/**
 * "Share to Hypomone": an image (or several) shared from another app opens
 * here as an Add form with the images already attached and uploading. The
 * Android-only path the web can't have.
 *
 * `clearSharedPayloads()` deletes expo-sharing's copies of the files at once,
 * so it only runs when the form is done — after a successful add (uploads are
 * finished by then; Add is blocked until they are) or on Cancel.
 */
export default function ShareScreen() {
  const { resolvedSharedPayloads, isResolving, error, clearSharedPayloads } = useIncomingShare();

  const images = useMemo<LocalImage[]>(
    () =>
      resolvedSharedPayloads.flatMap((p, i) =>
        p.contentType === 'image' && p.contentUri
          ? [
              {
                uri: p.contentUri,
                name: p.originalName ?? `shared-image-${i + 1}.jpg`,
                type: p.contentMimeType ?? 'image/jpeg',
                ...(p.contentSize != null ? { size: p.contentSize } : {}),
              },
            ]
          : [],
      ),
    [resolvedSharedPayloads],
  );

  const finish = () => {
    clearSharedPayloads();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  if (isResolving) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={Brand.ink500} />
        <Text style={styles.muted}>Opening the shared image…</Text>
      </SafeAreaView>
    );
  }

  if (images.length === 0) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.muted}>
          {error ? `Couldn't read what was shared: ${error.message}` : 'Nothing to add — share an image from another app.'}
        </Text>
        <Pressable accessibilityRole="button" onPress={finish} style={styles.back}>
          <Text style={styles.backLabel}>‹ back to the board</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // Keyed by the shared files, so a new share while this screen is open starts a fresh form.
  return <AddIdeaForm key={images.map((i) => i.uri).join('|')} initialImages={images} onDone={finish} />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: BrandSpace[3],
    padding: BrandSpace[4],
    backgroundColor: Brand.vault800,
  },
  muted: { fontFamily: BrandFont.body, fontSize: 15, color: Brand.ink300, textAlign: 'center' },
  back: { minHeight: 44, justifyContent: 'center' },
  backLabel: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink500 },
});
