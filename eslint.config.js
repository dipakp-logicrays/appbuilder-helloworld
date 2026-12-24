const js = require('@eslint/js')
const globals = require('globals')
const jest = require('eslint-plugin-jest')

module.exports = [
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/.parcel-cache/**', 'coverage/**']
  },
  {
    files: ['actions/**/*.js', 'test/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: globals.node
    },
    rules: {
      ...js.configs.recommended.rules,
      'no-unused-vars': 'warn'
    }
  },
  {
    ...jest.configs['flat/recommended'],
    files: ['test/**/*.js']
  },
  {
    files: ['web-src/src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: { jsx: true }
      },
      globals: globals.browser
    },
    rules: {
      ...js.configs.recommended.rules,
      'no-unused-vars': 'off'
    }
  }
]
