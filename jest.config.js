module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/test/**/*.test.js'],
  clearMocks: true,
  setupFilesAfterEnv: ['<rootDir>/test/setupTests.js'],
  moduleNameMapper: {
    '\\.css$': '<rootDir>/test/__mocks__/styleMock.js'
  },
  transform: {
    '^.+\\.jsx?$': ['babel-jest', {
      babelrc: false,
      presets: [
        ['@babel/preset-env', { targets: { node: '20' } }],
        ['@babel/preset-react', { runtime: 'classic' }]
      ]
    }]
  }
}
