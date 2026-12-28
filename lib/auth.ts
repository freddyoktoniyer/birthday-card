import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { sessionClient } from "@/lib/supabase/session";

/** Klien Supabase milik admin yang sedang login, atau null. */
export const getAdmin = cache(async () => {
  const supabase = await sessionClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: isAdmin } = await supabase.rpc("is_admin");
  return isAdmin === true ? supabase : null;
});

/** Wajib dipanggil di setiap halaman dan Server Action admin. */
export async function requireAdmin() {
  const supabase = await getAdmin();
  if (!supabase) redirect("/admin/login");
  return supabase;
}
