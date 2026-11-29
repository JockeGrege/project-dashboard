// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(projectRoot);

// The web app's src/domain, src/selectors, and the Store interface are
// platform-agnostic by design (see ../ARCHITECTURE.md §2) and are imported
// directly from here via the "@core/*" path alias (tsconfig.json) rather than
// being duplicated. Metro refuses to resolve anything outside projectRoot
// unless it's listed here.
config.watchFolders = [workspaceRoot];

module.exports = config;
