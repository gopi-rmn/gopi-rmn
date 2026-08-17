const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// expo-sqlite's web build loads a wa-sqlite.wasm asset — Metro only treats
// it as a bundleable asset (instead of failing module resolution) once
// "wasm" is registered as an asset extension.
config.resolver.assetExts.push('wasm');

module.exports = withNativeWind(config, { input: './global.css' });
