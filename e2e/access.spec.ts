import { expect, test } from "@playwright/test";

test("skenario 5: token tidak valid menampilkan halaman ramah", async ({ page }) => {
  const res = await page.goto(`/invite/${"0".repeat(32)}`);
  expect(res!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Undangan tidak ditemukan" })).toBeVisible();
});

test("skenario 6: area admin tertutup tanpa login", async ({ page, request }) => {
  for (const path of ["dashboard", "guests", "rsvps", "settings"]) {
    await page.goto(`/admin/${path}`);
    await expect(page).toHaveURL(/\/admin\/login/);
    const raw = await request.get(`/admin/${path}`, { maxRedirects: 0 });
    expect(raw.status()).toBe(307);
    expect(await raw.text()).not.toContain("/invite/");
  }
});
