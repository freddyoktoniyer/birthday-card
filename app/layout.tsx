import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Lato } from "next/font/google";
import { siteUrl } from "@/lib/env";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600"],
});
const lato = Lato({ variable: "--font-lato", subsets: ["latin"], weight: ["400", "700"] });

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl()),
    title: "Undangan Ulang Tahun ke-65",
    description: "Undangan digital perayaan ulang tahun ke-65.",
    robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = { themeColor: "#f8f7f3" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${cormorant.variable} ${lato.variable} antialiased`}>
      <body className="min-h-svh">{children}</body>
    </html>
  );
}
