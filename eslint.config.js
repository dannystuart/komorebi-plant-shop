import js from '@eslint/js'
import ts from 'typescript-eslint'
import globals from 'globals'
export default ts.config(js.configs.recommended, ...ts.configs.recommended, {
  files: ['**/*.{ts,tsx,js,mjs}'],
  languageOptions: { globals: { ...globals.node, ...globals.browser } },
  rules: {
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    'no-empty': ['error', { allowEmptyCatch: true }],
  },
})
