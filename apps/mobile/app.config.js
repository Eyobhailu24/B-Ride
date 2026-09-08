const fs = require('fs')
const path = require('path')

/**
 * Reads one key out of apps/mobile/.env.
 *
 * Expo does not populate process.env from .env before evaluating this file,
 * so the value is read directly. A real environment variable still wins,
 * which is what lets EAS build secrets override the local file.
 */
function readEnvValue(key) {
  if (process.env[key]) {
    return process.env[key]
  }

  const envPath = path.join(__dirname, '.env')

  if (!fs.existsSync(envPath)) {
    return undefined
  }

  const line = fs
    .readFileSync(envPath, 'utf8')
    .split(/\r?\n/)
    .find((candidate) => candidate.trim().startsWith(`${key}=`))

  if (!line) {
    return undefined
  }

  const value = line.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')

  return value.length > 0 ? value : undefined
}

// Layers build-time secrets onto app.json so the Google Maps key stays out of
// source control while still reaching the native manifest, where
// react-native-maps reads it.
//
// In Expo Go the map falls back to Expo's own key, so an unset value is fine
// for local development; a development or production build needs a real one.
module.exports = ({ config }) => {
  const googleMapsKey = readEnvValue('EXPO_PUBLIC_GOOGLE_MAPS_KEY')

  return {
    ...config,
    android: {
      ...config.android,
      // Change this before the first Play Store upload — it is permanent once
      // published and cannot be renamed afterwards.
      package: config.android?.package ?? 'com.bishoftu.ride',
      config: {
        ...config.android?.config,
        ...(googleMapsKey ? { googleMaps: { apiKey: googleMapsKey } } : {}),
      },
    },
    ios: {
      ...config.ios,
      bundleIdentifier: config.ios?.bundleIdentifier ?? 'com.bishoftu.ride',
      config: {
        ...config.ios?.config,
        ...(googleMapsKey ? { googleMapsApiKey: googleMapsKey } : {}),
      },
    },
  }
}
