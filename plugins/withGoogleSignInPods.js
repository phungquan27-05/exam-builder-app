const { withPodfile } = require('expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

// Nitro Google Sign-In is auto-linked even before an iOS OAuth client ID is configured.
module.exports = function withGoogleSignInPods(config) {
  return withPodfile(config, (mod) => {
    mod.modResults.contents = mergeContents({
      tag: 'react-native-nitro-google-signin-google-pods',
      src: mod.modResults.contents,
      newSrc: [
        "  pod 'AppCheckCore', :modular_headers => true",
        "  pod 'GoogleUtilities', :modular_headers => true",
        "  pod 'RecaptchaInterop', :modular_headers => true",
      ].join('\n'),
      anchor: /use_native_modules!/,
      offset: 0,
      comment: '#',
    }).contents;
    return mod;
  });
};
