// Menjalankan migrasi asli di Postgres (PGlite) dengan tiruan minimal peran & skema
// auth Supabase, lalu menguji skenario RSVP dan RLS.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const ADMIN = "00000000-0000-0000-0000-00000000000a";
const STRANGER = "00000000-0000-0000-0000-00000000000b";
const dir = join(import.meta.dirname, "../supabase/migrations");

let db: PGlite;

async function as<T>(role: string, uid: string | null, fn: () => Promise<T>) {
  await db.exec(`select set_config('test.uid', '${uid ?? ""}', false); set role ${role};`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
  }
}

async function addGuest(name: string, max = 5) {
  const { rows } = await db.query<{ id: string; invitation_token: string }>(
    "insert into guests (guest_name, max_attendees) values ($1, $2) returning id, invitation_token",
    [name, max],
  );
  return { id: rows[0].id, token: rows[0].invitation_token };
}

const submit = (token: string, status: string, count: number | null) =>
  as("service_role", null, () =>
    db.query("select submit_rsvp($1, $2, $3)", [token, status, count]),
  );

const rsvps = async () =>
  (
    await db.query<{ id: string; attendance_status: string; attendee_count: number | null }>(
      "select id, attendance_status, attendee_count from rsvps",
    )
  ).rows;

const stats = () =>
  as("authenticated", ADMIN, async () =>
    (await db.query<{ s: Record<string, number> }>("select get_rsvp_stats() s")).rows[0].s,
  );

// Boot Postgres mahal, jadi satu instance dipakai bersama; datanya direset tiap tes.
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
    -- Sama seperti Supabase: objek baru otomatis terbuka untuk peran API.
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  `);
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(join(dir, f), "utf8"));
  await db.exec(`
    insert into auth.users values ('${ADMIN}'), ('${STRANGER}');
    insert into admin_users (user_id) values ('${ADMIN}');
  `);
}, 90_000);

beforeEach(() =>
  db.exec("truncate guests, rsvps, rate_limits; update event_settings set is_published = true"),
);
afterAll(() => db.close());

describe("RSVP", () => {
  it("skenario 1: hadir 2 orang tersimpan dan masuk total", async () => {
    const g = await addGuest("Budi Santoso dan Keluarga");
    await submit(g.token, "attending", 2);
    expect(await rsvps()).toMatchObject([{ attendance_status: "attending", attendee_count: 2 }]);
    expect(await stats()).toEqual({
      total_invitations: 1, confirmed: 1, declined: 0, expected_attendees: 2,
    });
  });

  it("skenario 2: tidak hadir menyimpan attendee_count NULL", async () => {
    const g = await addGuest("Siti");
    await submit(g.token, "not_attending", null);
    expect(await rsvps()).toMatchObject([{ attendance_status: "not_attending", attendee_count: null }]);
    expect(await stats()).toMatchObject({ declined: 1, expected_attendees: 0 });
  });

  it("skenario 3: perubahan memperbarui baris yang sama", async () => {
    const g = await addGuest("Andi");
    await submit(g.token, "attending", 4);
    const [before] = await rsvps();
    await submit(g.token, "not_attending", null);
    const after = await rsvps();
    expect(after).toHaveLength(1);
    expect(after[0]).toMatchObject({ id: before.id, attendance_status: "not_attending", attendee_count: null });
  });

  it("skenario 4: melebihi batas undangan ditolak", async () => {
    const g = await addGuest("Dewi", 3);
    await expect(submit(g.token, "attending", 4)).rejects.toThrow("ATTENDEE_LIMIT");
    expect(await rsvps()).toHaveLength(0);
    await submit(g.token, "attending", 3);
  });

  it("menolak kombinasi status dan jumlah yang tidak sah", async () => {
    const g = await addGuest("Rina");
    await expect(submit(g.token, "attending", null)).rejects.toThrow("rsvps_count_matches_status");
    await expect(submit(g.token, "attending", 0)).rejects.toThrow("rsvps_count_matches_status");
    await expect(submit(g.token, "not_attending", 2)).rejects.toThrow("rsvps_count_matches_status");
    await expect(submit(g.token, "maybe", null)).rejects.toThrow();
  });

  it("skenario 5: token salah, nonaktif, atau belum terbit ditolak", async () => {
    const g = await addGuest("Tono");
    await expect(submit("x".repeat(32), "not_attending", null)).rejects.toThrow("INVITATION_NOT_FOUND");
    await db.exec("update guests set is_active = false");
    await expect(submit(g.token, "not_attending", null)).rejects.toThrow("INVITATION_NOT_FOUND");
    await db.exec("update guests set is_active = true; update event_settings set is_published = false");
    await expect(submit(g.token, "not_attending", null)).rejects.toThrow("INVITATION_NOT_FOUND");
  });

  it("total menjumlahkan orang, bukan menghitung baris RSVP", async () => {
    for (const n of [1, 2, 5]) await submit((await addGuest(`Tamu ${n}`)).token, "attending", n);
    await submit((await addGuest("Absen")).token, "not_attending", null);
    expect(await stats()).toEqual({
      total_invitations: 4, confirmed: 3, declined: 1, expected_attendees: 8,
    });
  });

  it("batas tidak dapat diturunkan di bawah jumlah terkonfirmasi", async () => {
    const g = await addGuest("Maya", 5);
    await submit(g.token, "attending", 4);
    await expect(db.exec("update guests set max_attendees = 3")).rejects.toThrow("MAX_BELOW_RSVP");
    await db.exec("update guests set max_attendees = 4");
  });
});

describe("skenario 6: keamanan", () => {
  const TABLES = ["guests", "rsvps", "event_settings", "admin_users", "rate_limits"];

  it("anon tidak dapat menyentuh tabel maupun fungsi", async () => {
    const g = await addGuest("Rahasia");
    for (const t of TABLES)
      await expect(as("anon", null, () => db.query(`select * from ${t}`))).rejects.toThrow("permission denied");
    for (const call of [
      `get_invitation('${g.token}')`,
      `submit_rsvp('${g.token}', 'not_attending', null)`,
      "hit_rate_limit('k', 1, 1)",
      "get_rsvp_stats()",
    ])
      await expect(as("anon", null, () => db.query(`select ${call}`))).rejects.toThrow("permission denied");
  });

  it("pengguna login yang bukan admin tidak melihat atau mengubah apa pun", async () => {
    const g = await addGuest("Rahasia");
    await submit(g.token, "attending", 2);
    await as("authenticated", STRANGER, async () => {
      for (const t of ["guests", "rsvps", "event_settings"])
        expect((await db.query(`select * from ${t}`)).rows).toEqual([]);
      expect((await db.query("update guests set guest_name = 'x' returning id")).rows).toEqual([]);
      expect((await db.query("delete from guests returning id")).rows).toEqual([]);
      await expect(db.query("insert into guests (guest_name) values ('x')")).rejects.toThrow("row-level security");
      await expect(db.query(`insert into admin_users values ('${STRANGER}')`)).rejects.toThrow("permission denied");
      await expect(db.query(`select get_invitation('${g.token}')`)).rejects.toThrow("permission denied");
    });
  });

  it("admin dapat mengelola tamu dan membaca RSVP", async () => {
    const g = await addGuest("Tamu");
    await submit(g.token, "attending", 2);
    await as("authenticated", ADMIN, async () => {
      expect((await db.query("select * from rsvps")).rows).toHaveLength(1);
      await db.query("insert into guests (guest_name) values ('Baru')");
      expect((await db.query("delete from guests returning id")).rows).toHaveLength(2);
      expect((await db.query("select * from rsvps")).rows).toHaveLength(0);
    });
  });

  it("get_invitation tidak membocorkan ID, token, grup, atau tamu lain", async () => {
    const g = await addGuest("Budi");
    await addGuest("Tamu Lain");
    const json = await as("service_role", null, async () =>
      JSON.stringify((await db.query("select get_invitation($1)", [g.token])).rows),
    );
    expect(json).toContain("Budi");
    for (const leak of [g.id, g.token, "Tamu Lain", "guest_group"]) expect(json).not.toContain(leak);
  });

  it("pembatas laju menolak setelah batas dan pulih setelah jendela waktu", async () => {
    const hit = () =>
      as("service_role", null, async () =>
        (await db.query<{ ok: boolean }>("select hit_rate_limit('ip', 2, 60) ok")).rows[0].ok,
      );
    expect([await hit(), await hit(), await hit()]).toEqual([true, true, false]);
    await db.exec("update rate_limits set window_start = now() - interval '61 seconds'");
    expect(await hit()).toBe(true);
  });

  it("token unik dan acak", async () => {
    const tokens = new Set<string>();
    for (let i = 0; i < 50; i++) tokens.add((await addGuest(`T${i}`)).token);
    expect(tokens.size).toBe(50);
    for (const t of tokens) expect(t).toMatch(/^[0-9a-f]{32}$/);
  });
});
