export default {
  testEnvironment: 'node',
  coveragePathIgnorePatterns: ['/node_modules/'],
  testMatch: ['**/src/tests/**/*.test.js'],
  setupFilesAfterEnv: ['./src/tests/setup.js'],
  transform: {},
  testTimeout: 30000,
};
