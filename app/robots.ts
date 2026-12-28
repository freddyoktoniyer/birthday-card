import type { MetadataRoute } from "next";

// Pengindeksan dicegah lewat meta noindex. Perayapan tetap diizinkan agar
// WhatsApp dan Facebook dapat mengambil pratinjau tautan.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" } };
}
