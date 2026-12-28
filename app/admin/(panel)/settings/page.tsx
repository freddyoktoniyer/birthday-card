import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { fetchSettings } from "@/lib/admin-data";

export const metadata: Metadata = { title: "Pengaturan" };

export default async function SettingsPage() {
  return <SettingsForm settings={await fetchSettings()} />;
}
