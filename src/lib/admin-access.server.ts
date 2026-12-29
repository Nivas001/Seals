import { createServerSupabase } from "./supabase";
import { db } from "./db";

// Verify the actual Supabase account on every operation, including after revocation.
// Email and confirmation must come from Auth, never from user-editable metadata.
export async function adminEmail(token: string) {
  const {
    data: { user },
    error,
  } = await createServerSupabase().auth.getUser(token);
  if (error || !user?.email_confirmed_at || !user.email) throw Error("Sign in again to continue.");
  const email = user.email.trim().toLowerCase();
  return (await db.adminAccess.findUnique({ where: { email } }))?.email ?? null;
}
export async function requireAdmin(token: string) {
  const email = await adminEmail(token);
  if (!email) throw Error("Administrator access required.");
  return email;
}
