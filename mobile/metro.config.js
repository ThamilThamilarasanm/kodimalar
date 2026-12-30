// Sentry's version of the normal Expo settings. It marks each bundle, so crash reports show our file names.
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
