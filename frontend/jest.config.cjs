module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: { '\\.css$': 'identity-obj-proxy' },
  collectCoverageFrom: ['src/**/*.{js,jsx}', '!src/main.jsx', '!src/scene/**', '!src/__tests__/**'],
  coverageReporters: ['lcov', 'text'],
};
