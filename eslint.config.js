import js from '@eslint/js';
import reactYouMightNotNeedAnEffect from 'eslint-plugin-react-you-might-not-need-an-effect';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default [
  {ignores: ['node_modules']},
  js.configs.recommended,
  ...tseslint.configs.recommended,
  reactYouMightNotNeedAnEffect.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'module',
      globals: globals.browser,
    },
    rules: {
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },
];
