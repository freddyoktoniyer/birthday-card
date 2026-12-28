import "server-only";
import { requireAdmin } from "@/lib/auth";
import type { EventSettings, GuestRow } from "@/lib/types";

const PAGE = 1000; // batas baris bawaan Supabase per permintaan

export async function fetchGuests(): Promise<GuestRow[]> {
  const supabase = await requireAdmin();
  const all: GuestRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("guests")
      .select(
        "id, invitation_token, guest_name, guest_group, max_attendees, is_active, created_at, rsvps(attendance_status, attendee_count, submitted_at, updated_at)",
      )
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1)
      .overrideTypes<GuestRow[], { merge: false }>();
    if (error) throw new Error(`Gagal memuat tamu: ${error.message}`);
    all.push(...data);
    if (data.length < PAGE) return all;
  }
}

export async function fetchSettings(): Promise<EventSettings> {
  const supabase = await requireAdmin();
  const { data, error } = await supabase.from("event_settings").select("*").single<EventSettings>();
  if (error) throw new Error(`Gagal memuat pengaturan: ${error.message}`);
  return data;
}

export async function fetchStats() {
  const supabase = await requireAdmin();
  const { data, error } = await supabase.rpc("get_rsvp_stats");
  if (error) throw new Error(`Gagal memuat ringkasan: ${error.message}`);
  return data as {
    total_invitations: number;
    confirmed: number;
    declined: number;
    expected_attendees: number;
  };
}
