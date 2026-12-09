const { withAppDelegate } = require('expo/config-plugins');

module.exports = function withGoogleCallback(config) {
  return withAppDelegate(config, (mod) => {
    const appDelegate = mod.modResults;
    if (appDelegate.contents.includes('GIDSignIn.sharedInstance.handle(url)')) return mod;

    // Expo forwards the iOS scene's URL event through this AppDelegate method.
    const openURL = /(^[ \t]*open url: URL,\r?\n[ \t]*options: \[UIApplication\.OpenURLOptionsKey: Any\] = \[:\]\s*\) -> Bool \{\r?\n)/m;
    if (appDelegate.language !== 'swift' || !openURL.test(appDelegate.contents)) {
      throw new Error('Không tìm thấy hàm xử lý URL trong AppDelegate của Expo.');
    }

    appDelegate.contents = `import GoogleSignIn\n${appDelegate.contents.replace(
      openURL,
      '$1    if GIDSignIn.sharedInstance.handle(url) { return true }\n',
    )}`;
    return mod;
  });
};
