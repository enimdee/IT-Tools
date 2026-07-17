// Flat ESLint config for the IT Admin Toolkit monorepo.
// Kept intentionally lenient: rules are surfaced as warnings so `npm run lint`
// stays green (no errors) while still highlighting things worth cleaning up.
const js = require('@eslint/js');
const tseslint = require('typescript-eslint');
const globals = require('globals');
const reactHooks = require('eslint-plugin-react-hooks');
const prettier = require('eslint-config-prettier');

module.exports = tseslint.config(
  {
    // Generated output and vendored code — never lint these.
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/node_modules/**',
      '**/*.min.js',
      'apps/web/public/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      // Downgrade the common "recommended" errors to warnings so a fresh
      // codebase can adopt linting incrementally without a red build.
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-empty-function': 'warn',
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-unused-expressions': 'warn',
      'no-empty': 'warn',
      'no-constant-condition': 'warn',
      'no-useless-escape': 'warn',
      'prefer-const': 'warn',
    },
  },
  {
    // React hooks correctness — warnings only.
    files: ['apps/web/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'warn',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    // Config / build scripts run in Node and may use CommonJS globals.
    files: ['**/*.config.{js,cjs,mjs,ts}', '**/*.cjs'],
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      // Flat config is authored in CommonJS; require() is expected here.
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  // Turn off stylistic rules that Prettier owns.
  prettier,
);
