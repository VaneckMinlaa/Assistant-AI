// Expo config plugin — merge AccessibilityService into the host app.

const {
  withAndroidManifest,
  AndroidConfig,
} = require('@expo/config-plugins');

function withVaneckA11y(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults;
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
    if (!app.service) app.service = [];

    const exists = app.service.some(
      (s) => s.$?.['android:name'] === 'com.vaneck.a11y.VaneckAccessibilityService',
    );
    if (!exists) {
      app.service.push({
        $: {
          'android:name': 'com.vaneck.a11y.VaneckAccessibilityService',
          'android:exported': 'false',
          'android:permission': 'android.permission.BIND_ACCESSIBILITY_SERVICE',
        },
        'intent-filter': [
          {
            action: [
              {
                $: {
                  'android:name':
                    'android.accessibilityservice.AccessibilityService',
                },
              },
            ],
          },
        ],
        'meta-data': [
          {
            $: {
              'android:name': 'android.accessibilityservice',
              'android:resource': '@xml/vaneck_accessibility_service',
            },
          },
        ],
      });
    }
    return config;
  });
}

module.exports = withVaneckA11y;
