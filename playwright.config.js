const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.js",
  use: { baseURL: "http://127.0.0.1:8000", browserName: "chromium" },
  workers: 2,
  webServer: {
    command: "python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log",
    url: "http://127.0.0.1:8000/",
    reuseExistingServer: true,
  },
});
