import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

/** Memakai sesi login dari cookie, sehingga semua kueri tunduk pada RLS. */
export async function sessionClient() {
  const store = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Component tidak boleh menulis cookie; proxy.ts yang memperbarui sesi.
        }
      },
    },
  });
}
