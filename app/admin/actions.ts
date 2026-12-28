"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { toInstant } from "@/lib/format";
import { sessionClient } from "@/lib/supabase/session";
import type { ActionResult } from "@/lib/types";
import { firstError, guestSchema, settingsSchema } from "@/lib/validation";

const fail = (error: string): ActionResult => ({ ok: false, error });
const idSchema = z.uuid();

function done(error: { message: string } | null, rows: unknown[] | null): ActionResult {
  if (error?.message.includes("MAX_BELOW_RSVP"))
    return fail("Tamu ini sudah mengonfirmasi lebih banyak orang daripada batas baru.");
  if (error) {
    console.error("Aksi admin gagal:", error.message);
    return fail("Perubahan gagal disimpan. Silakan coba lagi.");
  }
  if (!rows?.length) return fail("Data tidak ditemukan. Muat ulang halaman lalu coba lagi.");
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function login(_: string | null, form: FormData): Promise<string | null> {
  const parsed = z
    .object({ email: z.email(), password: z.string().min(1) })
    .safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return "Isi email dan kata sandi dengan benar.";

  const supabase = await sessionClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error)
    return error.status === 429
      ? "Terlalu banyak percobaan. Coba lagi beberapa menit lagi."
      : "Email atau kata sandi salah.";

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) {
    await supabase.auth.signOut();
    return "Akun ini tidak terdaftar sebagai admin.";
  }
  redirect("/admin/dashboard");
}

export async function logout() {
  const supabase = await sessionClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function saveGuest(id: string | null, input: Record<string, string>): Promise<ActionResult> {
  const supabase = await requireAdmin();
  const parsed = guestSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  if (id !== null && !idSchema.safeParse(id).success) return fail("Tamu tidak valid.");

  const query = id
    ? supabase.from("guests").update(parsed.data).eq("id", id)
    : supabase.from("guests").insert(parsed.data); // token acak dibuat oleh database
  const { data, error } = await query.select("id");
  return done(error, data);
}

export async function setGuestActive(id: string, active: boolean): Promise<ActionResult> {
  const supabase = await requireAdmin();
  if (!idSchema.safeParse(id).success || typeof active !== "boolean") return fail("Tamu tidak valid.");
  const { data, error } = await supabase.from("guests").update({ is_active: active }).eq("id", id).select("id");
  return done(error, data);
}

export async function regenerateToken(id: string): Promise<ActionResult> {
  const supabase = await requireAdmin();
  if (!idSchema.safeParse(id).success) return fail("Tamu tidak valid.");
  const { data, error } = await supabase
    .from("guests")
    .update({ invitation_token: randomBytes(16).toString("hex") })
    .eq("id", id)
    .select("id");
  return done(error, data);
}

export async function deleteGuest(id: string): Promise<ActionResult> {
  const supabase = await requireAdmin();
  if (!idSchema.safeParse(id).success) return fail("Tamu tidak valid.");
  const { data, error } = await supabase.from("guests").delete().eq("id", id).select("id");
  return done(error, data);
}

export async function saveSettings(input: Record<string, unknown>): Promise<ActionResult> {
  const supabase = await requireAdmin();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  const { date, ...values } = parsed.data;
  const { data, error } = await supabase
    .from("event_settings")
    .update({
      ...values,
      event_date: date ? toInstant(date, values.start_time ?? "00:00", values.timezone) : null,
    })
    .not("id", "is", null) // tabel ini hanya memiliki satu baris
    .select("id");
  return done(error, data);
}
