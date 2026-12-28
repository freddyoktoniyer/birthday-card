import type { Metadata } from "next";
import { RsvpTable } from "@/components/admin/rsvp-table";
import { fetchGuests, fetchSettings } from "@/lib/admin-data";
import { siteUrl } from "@/lib/env";

export const metadata: Metadata = { title: "Konfirmasi" };

export default async function RsvpsPage() {
  const [guests, settings] = await Promise.all([fetchGuests(), fetchSettings()]);
  return <RsvpTable guests={guests} site={siteUrl()} timezone={settings.timezone} />;
}
