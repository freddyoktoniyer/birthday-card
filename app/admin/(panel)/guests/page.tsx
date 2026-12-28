import type { Metadata } from "next";
import { GuestManager } from "@/components/admin/guest-manager";
import { fetchGuests, fetchSettings } from "@/lib/admin-data";
import { siteUrl } from "@/lib/env";

export const metadata: Metadata = { title: "Tamu" };

export default async function GuestsPage() {
  const [guests, settings] = await Promise.all([fetchGuests(), fetchSettings()]);
  return (
    <GuestManager
      guests={guests}
      site={siteUrl()}
      celebrant={settings.celebrant_name}
      defaultMax={settings.default_max_attendees}
      published={settings.is_published}
    />
  );
}
