const { withAppDelegate } = require('expo/config-plugins');

module.exports = function withGoogleCallback(config) {
  return withAppDelegate(config, (mod) => {
    const appDelegate = mod.modResults;
    if (appDelegate.contents.includes('GIDSignIn.sharedInstance.handle(url)')) return mod;

    const declaration = /^class AppDelegate: ExpoAppDelegate\b[^\n{]*\{\r?\n/m;
    if (appDelegate.language !== 'swift' || !declaration.test(appDelegate.contents)) {
      throw new Error('Không tìm thấy lớp AppDelegate của Expo.');
    }

    // Expo forwards scene URL events to AppDelegate on SDK 58.
    const openURL = `  public override func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    if GIDSignIn.sharedInstance.handle(url) { return true }
    return super.application(app, open: url, options: options)
  }

`;
    appDelegate.contents = `import GoogleSignIn\n${appDelegate.contents.replace(
      declaration,
      (line) => `${line}${openURL}`,
    )}`;
    return mod;
  });
};
