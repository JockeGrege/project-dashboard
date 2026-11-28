// https://docs.expo.dev/guides/using-eslint/
// Without this file ESLint's flat-config lookup walks up to the web app's
// ../eslint.config.js, whose `files: ["src/**"]` never matches mobile/src, so
// every mobile file reports as "ignored".
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  globalIgnores(['dist/*', '.expo/*', 'android/*', 'ios/*']),
  expoConfig,
]);
