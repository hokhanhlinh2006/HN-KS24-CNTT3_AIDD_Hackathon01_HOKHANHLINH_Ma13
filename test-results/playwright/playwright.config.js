const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: '.',
  timeout: 60000,
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: '../reports/playwright-report.json' }],
    ['html', { outputFolder: '../reports/html', open: 'never' }],
  ],
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,
    screenshot: 'only-on-failure',
  },
});
