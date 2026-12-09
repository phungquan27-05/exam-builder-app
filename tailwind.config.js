const color = (name) => 'rgb(var(--' + name + ') / <alpha-value>)';

module.exports = {
  darkMode: 'class',
  content: ['./{app,components,domains}/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: color('background'),
        foreground: color('foreground'),
        card: { DEFAULT: color('background'), foreground: color('foreground') },
        primary: { DEFAULT: color('foreground'), foreground: color('background'), pressed: color('pressed') },
        secondary: { DEFAULT: color('secondary'), foreground: color('foreground') },
        muted: { DEFAULT: color('muted'), foreground: color('subtle') },
        accent: { DEFAULT: color('accent'), foreground: color('accent-foreground') },
        destructive: { DEFAULT: color('destructive'), foreground: color('background'), soft: color('destructive-soft'), border: color('destructive-border') },
        success: { DEFAULT: color('success'), soft: color('success-soft') },
        warning: { DEFAULT: color('warning'), soft: color('warning-soft') },
        border: color('border'),
        input: color('input'),
        ring: color('ring'),
        subtle: color('subtle'),
        secondaryText: color('secondary-text'),
      },
      fontFamily: {
        sans: ['Inter_400Regular'],
        'body-medium': ['Inter_500Medium'],
        'body-semibold': ['Inter_600SemiBold'],
        'body-bold': ['Inter_700Bold'],
        display: ['Newsreader_500Medium'],
      },
    },
  },
};
