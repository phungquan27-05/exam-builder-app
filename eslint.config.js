const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expo,
  { ignores: ['dist/**', '.expo/**', 'lib/api/gen/**'] },
  {
    files: ['{components,hooks,lib}/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [
        { group: ['@/domains/*', '**/domains/**'], message: 'Đặt hợp đồng API ở lib/api và logic dùng chung ở lib.' },
      ] }],
    },
  },
]);
