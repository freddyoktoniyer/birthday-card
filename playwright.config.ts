import { defineConfig, devices } from "@playwright/test";

// Butuh aplikasi yang berjalan dengan database UJI (bukan produksi): tes ini
// mengubah pengaturan acara dan menambah tamu. Lihat README.
export default defineConfig({
  testDir: "e2e",
  workers: 2,
  timeout: 60_000,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    locale: "id-ID",
    trace: "retain-on-failure",
    ...devices["Pixel 7"],
    channel: process.env.E2E_CHANNEL,
  },
});
