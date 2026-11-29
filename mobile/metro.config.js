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

// React must be a single copy. Shared files under ../src resolve bare imports
// from the root node_modules first, which holds the *web* app's React — a
// second copy whose hook dispatcher is never set, so the first shared hook
// (src/uploads/use-image-retry) crashed with "Cannot read property
// 'useMemoCache' of null". Resolve every `react` / `react/*` import as if it
// came from this app, whatever file asked for it.
const appEntry = path.join(projectRoot, 'package.json');
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'react' || moduleName.startsWith('react/')) {
    return context.resolveRequest({ ...context, originModulePath: appEntry }, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
