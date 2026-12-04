const fs = require('node:fs');
const path = require('node:path');

/**
 * Keeps google-services.json out of git: attaches it automatically when present
 * locally or decoded in GitHub Actions from ANDROID_GOOGLE_SERVICES_JSON_BASE64.
 */
module.exports = ({ config }) => {
  const googleServicesPath = path.join(__dirname, 'google-services.json');
  const hasGoogleServices = fs.existsSync(googleServicesPath);

  return {
    ...config,
    android: {
      ...config.android,
      ...(hasGoogleServices ? { googleServicesFile: './google-services.json' } : {}),
    },
  };
};
