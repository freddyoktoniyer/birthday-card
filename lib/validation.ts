import { z } from "zod";

export const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{20,64}$/);

export const rsvpSchema = z.discriminatedUnion("status", [
  z.object({
    token: tokenSchema,
    status: z.literal("attending"),
    count: z.number().int().min(1).max(20),
  }),
  z.object({ token: tokenSchema, status: z.literal("not_attending"), count: z.null() }),
]);

const maxAttendees = z.coerce
  .number("Batas tamu harus berupa angka.")
  .int("Batas tamu harus bilangan bulat.")
  .min(1, "Batas tamu minimal 1 orang.")
  .max(20, "Batas tamu maksimal 20 orang.");

export const guestSchema = z.object({
  guest_name: z.string().trim().min(1, "Nama tamu wajib diisi.").max(160, "Nama tamu terlalu panjang."),
  guest_group: z.string().trim().max(80, "Nama grup terlalu panjang.").transform((v) => v || null),
  max_attendees: maxAttendees,
});

const text = (label: string, max: number) =>
  z.string().trim().min(1, `${label} wajib diisi.`).max(max, `${label} terlalu panjang.`);
const optional = z.string().trim().transform((v) => v || null);
const time = /^([01]\d|2[0-3]):[0-5]\d$/;

export const settingsSchema = z
  .object({
    event_name: text("Nama acara", 120),
    celebrant_name: text("Nama yang berulang tahun", 120),
    date: optional.refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Tanggal tidak valid."),
    start_time: optional.refine((v) => !v || time.test(v), "Jam mulai tidak valid."),
    end_time: optional.refine((v) => !v || time.test(v), "Jam selesai tidak valid."),
    timezone: z.enum(["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"]),
    venue_name: text("Nama tempat", 160),
    venue_address: text("Alamat", 500),
    google_maps_url: optional.refine(
      (v) => !v || (v.startsWith("https://") && URL.canParse(v)),
      "Tautan Google Maps harus diawali https://",
    ),
    invitation_message: text("Pesan undangan", 2000),
    default_max_attendees: maxAttendees,
    is_published: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (!v.is_published) return;
    if (!v.date || !v.start_time)
      ctx.addIssue({ code: "custom", message: "Isi tanggal dan jam mulai sebelum menerbitkan undangan." });
    if ([v.celebrant_name, v.venue_name, v.venue_address].some((s) => /^\[.*\]$/.test(s)))
      ctx.addIssue({
        code: "custom",
        message: "Ganti teks contoh dalam [kurung siku] sebelum menerbitkan undangan.",
      });
  });

export const firstError = (error: z.ZodError) => error.issues[0]?.message ?? "Data tidak valid.";
