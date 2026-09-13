/**
 * Expo Go does not ship the ClerkExpo native module. @clerk/expo still
 * requires NativeClerkModule at import time; exporting null keeps JS auth
 * (useSSO / tokenCache) working without a development build.
 */
module.exports = null;
