import { readFileSync } from "node:fs";
import { expect, test, type Browser, type Page } from "@playwright/test";

const EMAIL = process.env.E2E_ADMIN_EMAIL ?? "";
const PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "";
const run = Date.now().toString(36);
const guests = {
  attend: `Budi Santoso ${run}`,
  decline: `Siti Rahayu ${run}`,
  limited: `Andi Wijaya ${run}`,
};

test.describe.configure({ mode: "serial" });

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Kata sandi").fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);
}

/** Memakai ulang sesi dari tes pertama agar tidak login berulang kali. */
async function adminPage(browser: Browser) {
  return (await browser.newContext({ storageState: session })).newPage();
}

async function stats(page: Page) {
  await page.goto("/admin/dashboard");
  const read = async (label: string) =>
    parseInt(await page.locator("dl > div", { hasText: label }).locator("dd").innerText(), 10);
  return {
    total: await read("Total Undangan"),
    yes: await read("Undangan Hadir"),
    no: await read("Undangan Tidak Hadir"),
    people: await read("Perkiraan Total Hadir"),
  };
}

async function addGuest(page: Page, name: string, max: number) {
  await page.goto("/admin/guests");
  await page.getByRole("button", { name: "Tambah Tamu" }).click();
  await page.getByLabel("Nama tamu").fill(name);
  await page.getByLabel("Batas jumlah orang").fill(String(max));
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  const wa = await page.getByRole("link", { name: `Kirim undangan ${name} lewat WhatsApp` }).getAttribute("href");
  const text = new URL(wa!).searchParams.get("text")!;
  expect(text).toContain(`Yth. Bapak/Ibu ${name},`);
  return text.match(/\/invite\/[\w-]+/)![0];
}

let session: Awaited<ReturnType<ReturnType<Page["context"]>["storageState"]>>;
const links: Record<string, string> = {};

async function openInvite(page: Page, path: string) {
  await page.goto(path);
  await page.getByRole("button", { name: "Buka Undangan" }).click();
}

test("admin mengatur acara dan menambah tamu", async ({ page }) => {
  await login(page);
  session = await page.context().storageState();
  await page.goto("/admin/settings");
  await page.getByLabel("Nama yang berulang tahun").fill("Ibu Sri Hartati");
  await page.getByLabel("Tanggal").fill("2027-02-13");
  await page.getByLabel("Jam mulai").fill("10:00");
  await page.getByLabel("Jam selesai").fill("13:00");
  await page.getByLabel("Nama tempat").fill("Balai Kartini");
  await page.getByLabel("Alamat lengkap").fill("Jl. Gatot Subroto Kav. 37, Jakarta Selatan");
  const publish = page.getByRole("switch", { name: "Terbitkan undangan" });
  if ((await publish.getAttribute("aria-checked")) !== "true") await publish.click();
  await page.getByRole("button", { name: "Simpan Pengaturan" }).click();
  await expect(page.getByText("Pengaturan tersimpan.")).toBeVisible();

  links.attend = await addGuest(page, guests.attend, 5);
  links.decline = await addGuest(page, guests.decline, 5);
  links.limited = await addGuest(page, guests.limited, 3);
});

test("skenario 1: hadir dengan 2 orang", async ({ page, browser }) => {
  const admin = await adminPage(browser);
  const before = await stats(admin);

  await openInvite(page, links.attend);
  await expect(page.getByRole("heading", { name: guests.attend })).toBeVisible();
  await expect(page.getByText("Balai Kartini", { exact: true })).toBeVisible();
  await page.getByText("Ya, Saya Akan Hadir").click();
  await expect(page.locator("input[name=count]:checked")).toHaveCount(0);
  await page.locator("form").getByRole("button", { name: "Konfirmasi Kehadiran" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText("berapa orang");
  await page.getByText("2 Orang").click();
  await page.locator("form").getByRole("button", { name: "Konfirmasi Kehadiran" }).click();
  await expect(page.getByRole("heading", { name: "Terima Kasih!" })).toBeVisible();
  await expect(page.getByText("Jumlah yang hadir: 2 orang")).toBeVisible();

  expect(await stats(admin)).toEqual({ ...before, yes: before.yes + 1, people: before.people + 2 });
});

test("skenario 2: tidak hadir", async ({ page, browser }) => {
  const admin = await adminPage(browser);
  const before = await stats(admin);

  await openInvite(page, links.decline);
  await page.getByText("Maaf, Saya Tidak Dapat Hadir").click();
  await expect(page.getByText("Berapa orang yang akan hadir?")).toBeHidden();
  await page.getByRole("button", { name: "Kirim Konfirmasi" }).click();
  await expect(page.getByText("Terima kasih telah memberikan konfirmasi.")).toBeVisible();

  expect(await stats(admin)).toEqual({ ...before, no: before.no + 1 });
});

test("skenario 3: mengubah jawaban tidak membuat duplikat", async ({ page, browser }) => {
  const admin = await adminPage(browser);
  const before = await stats(admin);

  await openInvite(page, links.attend);
  await expect(page.getByText("Jumlah yang hadir: 2 orang")).toBeVisible();
  await page.getByRole("button", { name: "Ubah Jawaban" }).click();
  await page.getByText("Maaf, Saya Tidak Dapat Hadir").click();
  await page.getByRole("button", { name: "Kirim Konfirmasi" }).click();
  await expect(page.getByText("Terima kasih telah memberikan konfirmasi.")).toBeVisible();

  expect(await stats(admin)).toEqual({
    total: before.total, yes: before.yes - 1, no: before.no + 1, people: before.people - 2,
  });
});

test("skenario 4: batas 3 orang, kiriman 4 orang yang dipalsukan ditolak", async ({ page }) => {
  await openInvite(page, links.limited);
  await page.getByText("Ya, Saya Akan Hadir").click();
  await expect(page.getByText("3 Orang")).toBeVisible();
  await expect(page.getByText("4 Orang")).toHaveCount(0);
  await page.route("**/invite/**", (route) => {
    const body = route.request().postData();
    if (!body) return route.continue();
    expect(body).toContain('"count":3');
    return route.continue({ postData: body.replace('"count":3', '"count":4') });
  });
  await page.getByText("3 Orang").click();
  await page.locator("form").getByRole("button", { name: "Konfirmasi Kehadiran" }).click();
  await expect(page.getByText("Jumlah orang melebihi batas undangan ini.")).toBeVisible();
});

test("metadata pratinjau tidak memuat nama tamu", async ({ request }) => {
  const html = await (await request.get(links.attend)).text();
  const head = html.slice(0, html.indexOf("</head>"));
  expect(head).toContain("Undangan Ulang Tahun ke-65 Ibu Sri Hartati");
  expect(head).toContain("og:image");
  expect(head).not.toContain(guests.attend);
  const image = await request.get(`${links.attend}/opengraph-image`);
  expect(image.headers()["content-type"]).toBe("image/png");
});

test("admin: pratinjau, CSV, nonaktifkan, dan hapus", async ({ browser }) => {
  const page = await adminPage(browser);
  await openInvite(page, `${links.limited}?preview=1`);
  await expect(page.getByText("Pratinjau admin")).toBeVisible();

  await page.goto("/admin/rsvps");
  await page.getByLabel("Cari nama tamu").fill(run);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Unduh CSV" }).click();
  const csv = readFileSync(await (await download).path(), "utf8");
  expect(csv.trim().split("\r\n")).toHaveLength(4);
  expect(csv).toContain(`${guests.limited},,Belum Konfirmasi,,3`);

  await page.goto("/admin/guests");
  const toggle = page.getByRole("switch", { name: `Undangan aktif untuk ${guests.limited}` });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  expect((await page.request.get(links.limited)).status()).toBe(404);

  for (const name of Object.values(guests)) {
    await page.getByRole("button", { name: `Hapus ${name}` }).click();
    await page.getByRole("button", { name: "Hapus Tamu" }).click();
    await expect(page.getByRole("button", { name: `Hapus ${name}` })).toHaveCount(0);
  }
});
