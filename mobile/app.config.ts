/// <reference types="node" />
// ^ This file runs in Node at build time; the RN tsconfig doesn't load Node types.
import fs from 'node:fs';
import path from 'node:path';

import type { ConfigContext, ExpoConfig } from 'expo/config';

// Extends app.json. The two values below stay out of the public repo the same
// way the web app's do: both are read at build time from git-ignored files.
// Neither is a secret (both end up inside the app, as they do in the web
// bundle) — they are personal identifiers, kept out of git by convention.

const UNSET_UID = '__REPLACE_ME__';

/** A value from the repo-root .env the web app already uses; blank → null. */
function readRootEnv(name: string): string | null {
  const envPath = path.resolve(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return null;
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const match = new RegExp(`^\\s*${name}\\s*=\\s*(.*?)\\s*$`).exec(line);
    if (!match) continue;
    const value = match[1].replace(/^["']|["']$/g, '');
    return value === '' ? null : value;
  }
  return null;
}

function readAllowedUid(): string | null {
  const value = readRootEnv('VITE_ALLOWED_UID');
  return value === UNSET_UID ? null : value;
}

/**
 * The OAuth *web* client (client_type 3) from google-services.json. Native
 * Google Sign-In needs it as `webClientId` to mint an ID token Firebase Auth
 * accepts — the Android client alone isn't enough.
 */
function readGoogleWebClientId(): string | null {
  const filePath = path.resolve(__dirname, 'google-services.json');
  if (!fs.existsSync(filePath)) return null;
  const json = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
    client?: { oauth_client?: { client_id?: string; client_type?: number }[] }[];
  };
  for (const client of json.client ?? []) {
    const web = client.oauth_client?.find((o) => o.client_type === 3);
    if (web?.client_id) return web.client_id;
  }
  return null;
}

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'Hypomone',
  slug: config.slug ?? 'hypomone',
  extra: {
    ...config.extra,
    allowedUid: readAllowedUid(),
    googleWebClientId: readGoogleWebClientId(),
    // The Cloudflare Worker that proxies image uploads to imgbb (worker/) —
    // the same endpoint the web uses. Null → attaching images is unavailable.
    imageUploadUrl: readRootEnv('VITE_IMAGE_UPLOAD_URL'),
  },
});
