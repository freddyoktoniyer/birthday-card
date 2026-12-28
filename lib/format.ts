import type { EventInfo } from "@/lib/types";

export const TIMEZONES = {
  "Asia/Jakarta": { label: "WIB", offset: "+07:00" },
  "Asia/Makassar": { label: "WITA", offset: "+08:00" },
  "Asia/Jayapura": { label: "WIT", offset: "+09:00" },
} as const;

export type Timezone = keyof typeof TIMEZONES;

const zone = (tz: string) => TIMEZONES[tz as Timezone] ?? TIMEZONES["Asia/Jakarta"];

/** Tanggal & jam lokal acara menjadi satu titik waktu absolut. */
export function toInstant(date: string, time: string, tz: string) {
  return new Date(`${date}T${time}:00${zone(tz).offset}`).toISOString();
}

export function dateParts(iso: string, tz: string) {
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { weekday: get("weekday"), day: get("day"), month: get("month"), year: get("year") };
}

export function formatDate(iso: string | null, tz: string) {
  if (!iso) return "[TANGGAL ACARA]";
  const d = dateParts(iso, tz);
  return `${d.weekday}, ${d.day} ${d.month} ${d.year}`;
}

/** YYYY-MM-DD untuk <input type="date">. */
export function toDateInput(iso: string | null, tz: string) {
  return iso ? new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(iso)) : "";
}

export function formatTime(e: Pick<EventInfo, "start_time" | "end_time" | "timezone">) {
  if (!e.start_time) return "[JAM MULAI] – [JAM SELESAI]";
  const dot = (t: string) => t.replace(":", ".");
  return `${dot(e.start_time)} – ${e.end_time ? dot(e.end_time) : "selesai"} ${zone(e.timezone).label}`;
}

export function formatDateTime(iso: string, tz: string) {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: tz, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso));
}

export function mapsUrl(e: Pick<EventInfo, "google_maps_url" | "venue_name" | "venue_address">) {
  if (e.google_maps_url) return e.google_maps_url;
  const query = encodeURIComponent(`${e.venue_name}, ${e.venue_address}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

export const inviteUrl = (site: string, token: string) => `${site}/invite/${token}`;

export function whatsappUrl(guestName: string, celebrantName: string, url: string) {
  const text = `Yth. Bapak/Ibu ${guestName},

Dengan penuh sukacita, kami mengundang Bapak/Ibu untuk hadir dalam perayaan ulang tahun ke-65 ${celebrantName}.

Informasi lengkap acara dan konfirmasi kehadiran dapat dilihat melalui tautan berikut:

${url}

Merupakan kebahagiaan bagi kami apabila Bapak/Ibu dapat hadir.

Terima kasih.`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
