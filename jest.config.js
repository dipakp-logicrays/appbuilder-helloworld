module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/test/**/*.test.js'],
  clearMocks: true,
  transform: {
    '^.+\\.js$': ['babel-jest', {
      babelrc: false,
      presets: [
        ['@babel/preset-env', { targets: { node: '20' } }]
      ]
    }]
  }
}
