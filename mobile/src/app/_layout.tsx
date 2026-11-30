import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AuthGate } from '@/components/auth-gate';
import { SnackbarProvider } from '@/components/snackbar';
import { Brand } from '@/constants/brand';
import { StoreProvider } from '@/data/store-provider';

// The board is always the bottom of the stack, so a route opened from outside
// (a share into the app on a cold start) still presents as a modal over it.
export const unstable_settings = { anchor: 'index' };

// Dark-only, like the web app's tokens. Navigator surfaces take the brand
// colours so no white frame flashes between screens.
const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Brand.vault900,
    card: Brand.vault800,
    text: Brand.ink100,
    border: Brand.rule,
    primary: Brand.brass,
  },
};

export default function RootLayout() {
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <AuthGate>
        <StoreProvider>
          <SnackbarProvider>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="add" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
              <Stack.Screen name="share" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
              <Stack.Screen name="search" options={{ presentation: 'modal', animation: 'fade' }} />
              <Stack.Screen name="edit/[id]" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            </Stack>
          </SnackbarProvider>
        </StoreProvider>
      </AuthGate>
    </ThemeProvider>
  );
}
