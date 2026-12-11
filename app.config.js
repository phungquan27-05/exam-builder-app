module.exports = ({ config }) => {
  const iosClientId = process.env.GOOGLE_IOS_CLIENT_ID?.trim();
  if (!iosClientId) {
    return {
      ...config,
      plugins: [...(config.plugins ?? []), './plugins/withGoogleSignInPods'],
    };
  }

  if (!/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(iosClientId)) {
    throw new Error('GOOGLE_IOS_CLIENT_ID phải là OAuth Client ID của iOS.');
  }

  return {
    ...config,
    extra: { ...config.extra, googleIosClientId: iosClientId },
    plugins: [
      ...(config.plugins ?? []),
      ['react-native-nitro-google-signin', { iosUrlScheme: iosClientId.split('.').reverse().join('.') }],
      './plugins/withGoogleCallback',
    ],
  };
};
