import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "./db";
import { requireAdmin } from "./admin-access.server";
import { createServerSupabase } from "./supabase";
const auth = z.object({ token: z.string().min(1) });
const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const listAdmins = createServerFn({ method: "POST" })
  .validator(auth.parse)
  .handler(async ({ data }) => {
    const me = await requireAdmin(data.token);
    return { me, admins: await db.adminAccess.findMany({ orderBy: { createdAt: "asc" } }) };
  });
export const changeAdmin = createServerFn({ method: "POST" })
  .validator(auth.extend({ email: emailSchema, action: z.enum(["add", "remove"]) }).parse)
  .handler(async ({ data }) => {
    const me = await requireAdmin(data.token);
    const { email, action } = data;
    if (email === me) throw Error("You cannot change your own access.");
    await db.$transaction(
      async (tx) => {
        await tx.adminAccess.findUniqueOrThrow({ where: { email: me } });
        if (action === "add") await tx.adminAccess.create({ data: { email } });
        else await tx.adminAccess.delete({ where: { email } });
        await tx.adminActivity.create({
          data: { action: me + (action === "add" ? " approved " : " removed ") + email },
        });
      },
      { isolationLevel: "Serializable" },
    );
    return true;
  });

// Public first-time password enrollment. Do not reveal which addresses are approved.
export const enrollAdmin = createServerFn({ method: "POST" })
  .validator(z.object({ email: emailSchema, password: z.string().min(10).max(128) }).parse)
  .handler(async ({ data }) => {
    if (await db.adminAccess.findUnique({ where: { email: data.email } })) {
      const { error } = await createServerSupabase().auth.signUp({
        ...data,
        options: { emailRedirectTo: "https://www.aarrkkaa.com/admin" },
      });
      if (error && error.code !== "user_already_exists") return { retry: true };
    }
    return { retry: false };
  });
