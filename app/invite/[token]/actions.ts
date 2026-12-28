"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { serviceClient } from "@/lib/supabase/service";
import type { ActionResult, Rsvp } from "@/lib/types";
import { rsvpSchema } from "@/lib/validation";

const GENERIC = "Maaf, konfirmasi belum berhasil dikirim. Silakan coba beberapa saat lagi.";

export async function submitRsvp(input: { token: string } & Rsvp): Promise<ActionResult> {
  const parsed = rsvpSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, error: "Mohon pilih kehadiran dan jumlah orang terlebih dahulu." };
  const { token, status, count } = parsed.data;

  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const hash = (v: string) => createHash("sha256").update(v).digest("hex");
  const db = serviceClient();

  // Batas per IP dibuat longgar: banyak tamu bisa berbagi satu IP seluler atau WiFi keluarga.
  const limits = await Promise.all([
    db.rpc("hit_rate_limit", { p_key: `token:${hash(token)}`, p_limit: 10, p_window_seconds: 600 }),
    db.rpc("hit_rate_limit", { p_key: `ip:${hash(ip)}`, p_limit: 60, p_window_seconds: 600 }),
  ]);
  const limitError = limits.find((l) => l.error)?.error;
  if (limitError) {
    console.error("hit_rate_limit gagal:", limitError.message);
    return { ok: false, error: GENERIC };
  }
  if (limits.some((l) => l.data !== true))
    return { ok: false, error: "Terlalu banyak percobaan. Silakan coba lagi dalam 10 menit." };

  const { error } = await db.rpc("submit_rsvp", { p_token: token, p_status: status, p_count: count });
  if (!error) return { ok: true };
  if (error.message.includes("ATTENDEE_LIMIT"))
    return { ok: false, error: "Jumlah orang melebihi batas undangan ini." };
  if (error.message.includes("INVITATION_NOT_FOUND"))
    return { ok: false, error: "Undangan ini sudah tidak aktif. Silakan hubungi keluarga penyelenggara." };
  console.error("submit_rsvp gagal:", error.message);
  return { ok: false, error: GENERIC };
}
