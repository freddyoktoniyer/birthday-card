"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/admin/dashboard", "Ringkasan"],
  ["/admin/guests", "Tamu"],
  ["/admin/rsvps", "Konfirmasi"],
  ["/admin/settings", "Pengaturan"],
] as const;

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Menu admin" className="-mx-1 flex overflow-x-auto">
      {LINKS.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : undefined}
          className="border-b-2 border-transparent px-3 py-4 whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current=page]:border-gold aria-[current=page]:font-bold aria-[current=page]:text-foreground"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
