const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const target = platform === 'web' && moduleName === 'lucide-react-native' ? 'lucide-react' : moduleName;
  return context.resolveRequest(context, target, platform);
};

module.exports = withNativeWind(config, { input: './app/globals.css' });
