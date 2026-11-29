import Constants from 'expo-constants';

export interface AuthConfig {
  /** The one account allowed in. Null until configured — see app.config.ts. */
  allowedUid: string | null;
  /** OAuth web client ID from google-services.json. */
  googleWebClientId: string | null;
}

export function getAuthConfig(): AuthConfig {
  const extra = (Constants.expoConfig?.extra ?? {}) as Partial<AuthConfig>;
  return {
    allowedUid: extra.allowedUid ?? null,
    googleWebClientId: extra.googleWebClientId ?? null,
  };
}

/** The image-upload Worker endpoint, or null when not configured. */
export function getImageUploadUrl(): string | null {
  const extra = (Constants.expoConfig?.extra ?? {}) as { imageUploadUrl?: string | null };
  return extra.imageUploadUrl ?? null;
}

export function getAppVersion(): string {
  return Constants.expoConfig?.version ?? '0.0.0';
}
