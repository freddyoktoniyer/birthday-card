import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { logout } from "@/app/admin/actions";
import { AdminNav } from "@/components/admin/nav";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: { template: "%s | Admin Undangan", default: "Admin Undangan" } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="min-h-svh">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-4 pt-3 sm:px-6 md:pt-0">
          <p className="font-heading text-2xl font-semibold">Undangan ke-65</p>
          <div className="order-last w-full md:order-none md:w-auto md:flex-1"><AdminNav /></div>
          <form action={logout} className="ml-auto">
            <Button variant="ghost" type="submit"><LogOut aria-hidden="true" /> Keluar</Button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
