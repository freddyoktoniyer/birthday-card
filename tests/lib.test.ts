import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";
import { formatDate, formatTime, mapsUrl, toDateInput, toInstant, whatsappUrl } from "@/lib/format";
import { guestSchema, rsvpSchema, settingsSchema } from "@/lib/validation";

const token = "a".repeat(32);

describe("format", () => {
  it("mengubah tanggal lokal menjadi waktu absolut sesuai zona", () => {
    expect(toInstant("2027-02-13", "10:00", "Asia/Jakarta")).toBe("2027-02-13T03:00:00.000Z");
    expect(toInstant("2027-02-13", "10:00", "Asia/Jayapura")).toBe("2027-02-13T01:00:00.000Z");
  });
  it("tanggal tidak bergeser untuk acara dini hari", () => {
    const iso = toInstant("2027-02-13", "00:30", "Asia/Jakarta");
    expect(toDateInput(iso, "Asia/Jakarta")).toBe("2027-02-13");
    expect(formatDate(iso, "Asia/Jakarta")).toBe("Sabtu, 13 Februari 2027");
  });
  it("jam dan placeholder", () => {
    expect(formatTime({ start_time: "10:00", end_time: "13:30", timezone: "Asia/Jakarta" })).toBe("10.00 – 13.30 WIB");
    expect(formatTime({ start_time: null, end_time: null, timezone: "Asia/Jakarta" })).toContain("[JAM MULAI]");
    expect(formatDate(null, "Asia/Jakarta")).toBe("[TANGGAL ACARA]");
  });
  it("tautan peta dan WhatsApp ter-encode", () => {
    expect(mapsUrl({ google_maps_url: null, venue_name: "A & B", venue_address: "Jl. 1" })).toContain("A%20%26%20B");
    const url = whatsappUrl("Budi & Ani", "Ibu Sri", "https://x.id/invite/abc");
    const text = new URL(url).searchParams.get("text")!;
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    expect(text).toContain("Yth. Bapak/Ibu Budi & Ani,");
    expect(text).toContain("https://x.id/invite/abc");
  });
});

describe("csv", () => {
  it("meng-escape kutip, koma, dan rumus", () => {
    expect(toCsv([['A "B", C', 2, null], ["=HYPERLINK(1)", -1, "x"]])).toBe(
      '\uFEFF"A ""B"", C",2,\r\n\'=HYPERLINK(1),-1,x\r\n',
    );
  });
});

describe("validasi", () => {
  it("RSVP", () => {
    expect(rsvpSchema.safeParse({ token, status: "attending", count: 2 }).success).toBe(true);
    expect(rsvpSchema.safeParse({ token, status: "not_attending", count: null }).success).toBe(true);
    for (const bad of [
      { token, status: "attending", count: null },
      { token, status: "attending", count: 1.5 },
      { token, status: "not_attending", count: 2 },
      { token: "x", status: "attending", count: 1 },
    ])
      expect(rsvpSchema.safeParse(bad).success).toBe(false);
  });
  it("tamu", () => {
    expect(guestSchema.parse({ guest_name: " Budi ", guest_group: "", max_attendees: "3" })).toEqual({
      guest_name: "Budi", guest_group: null, max_attendees: 3,
    });
    expect(guestSchema.safeParse({ guest_name: " ", guest_group: "", max_attendees: "3" }).success).toBe(false);
  });
  it("undangan tidak dapat terbit dengan placeholder atau tanpa tanggal", () => {
    const base = {
      event_name: "Acara", celebrant_name: "Ibu Sri", date: "2027-02-13", start_time: "10:00", end_time: "",
      timezone: "Asia/Jakarta", venue_name: "Gedung", venue_address: "Jl. 1", google_maps_url: "",
      invitation_message: "Halo", default_max_attendees: "5", is_published: true,
    };
    expect(settingsSchema.safeParse(base).success).toBe(true);
    expect(settingsSchema.safeParse({ ...base, date: "" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...base, venue_name: "[LOKASI ACARA]" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...base, venue_name: "[LOKASI ACARA]", is_published: false }).success).toBe(true);
    expect(settingsSchema.safeParse({ ...base, google_maps_url: "javascript:alert(1)" }).success).toBe(false);
  });
});
