const js = require('@eslint/js')
const globals = require('globals')
const jest = require('eslint-plugin-jest')

const FRONTEND_TEST_FILES = [
  'test/spectrumSetup.test.js',
  'test/newsletter.test.js',
  'test/footerNewsletter.test.js',
  'test/actionDemo.test.js',
  'test/app.test.js',
  'test/meshClient.test.js',
  'test/products.test.js',
  'test/layout.test.js',
  'test/productComponents.test.js',
  'test/productsPage.test.js',
  'test/commonComponents.test.js',
  'test/filterSidebar.test.js',
  'test/skeletonLoaders.test.js',
  'test/countries.test.js',
  'test/copyButton.test.js',
  'test/countryVisualView.test.js',
  'test/apiResponseTabs.test.js',
  'test/apiExplorerPage.test.js'
]

module.exports = [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.parcel-cache/**',
      'coverage/**',
      'testMesh/**',
      '.mesh/**',
      '.wrangler/**',
      '.claude/**'
    ]
  },
  {
    files: ['actions/**/*.js', 'test/**/*.js'],
    ignores: FRONTEND_TEST_FILES,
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
    files: FRONTEND_TEST_FILES,
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: { jsx: true }
      },
      globals: {
        ...globals.node,
        ...globals.browser,
        ...globals.jest
      }
    },
    rules: {
      ...js.configs.recommended.rules,
      'no-unused-vars': 'off'
    }
  },
  {
    files: ['web-src/src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: { jsx: true }
      },
      globals: {
        ...globals.browser,
        process: 'readonly'
      }
    },
    rules: {
      ...js.configs.recommended.rules,
      'no-unused-vars': 'off'
    }
  }
]
