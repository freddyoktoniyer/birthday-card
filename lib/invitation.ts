import "server-only";
import { cache } from "react";
import { getAdmin } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase/service";
import type { Invitation } from "@/lib/types";
import { tokenSchema } from "@/lib/validation";

/** Undangan aktif untuk sebuah token, atau null bila tidak dikenal/dinonaktifkan. */
export const getInvitation = cache(async (token: string): Promise<Invitation | null> => {
  if (!tokenSchema.safeParse(token).success) return null;
  const { data, error } = await serviceClient().rpc("get_invitation", { p_token: token });
  if (error) throw new Error(`get_invitation gagal: ${error.message}`);
  return data;
});

/** Admin boleh melihat undangan yang belum terbit, dan pratinjau tidak bisa mengirim RSVP. */
export async function isAdminPreview(invitation: Invitation, requested: boolean) {
  if (!requested && invitation.event.is_published) return false;
  return (await getAdmin()) !== null;
}
