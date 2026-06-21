/**
 * Admin authorization helpers. Two gates protect the portal:
 *   1. middleware.ts redirects unauthenticated requests to /admin/login.
 *   2. requireAdmin() (here) re-verifies the session AND checks the user is on
 *      the admin_users allow-list before any privileged action runs.
 *
 * Server-only. Never import from a client component.
 */
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getSupabase } from "@/lib/supabase";
import type { AdminUserRow } from "@/lib/supabase";

export type AdminContext = {
  userId: string;
  email: string;
  role: "owner" | "staff";
};

/**
 * Returns the current admin, or null if the visitor is not signed in / not on
 * the allow-list. Does not redirect — callers decide what to do.
 */
export async function getAdmin(): Promise<AdminContext | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // Verify the user is allow-listed (service-role read, bypasses RLS).
  const { data, error } = await getSupabase()
    .from("admin_users")
    .select("user_id, email, role")
    .eq("user_id", user.id)
    .maybeSingle<Pick<AdminUserRow, "user_id" | "email" | "role">>();

  if (error || !data) return null;

  return {
    userId: data.user_id,
    email: data.email || user.email || "",
    role: data.role,
  };
}

/**
 * Server-component guard: redirects to /admin/login when the visitor is not an
 * allow-listed admin. Returns the admin context otherwise.
 */
export async function requireAdmin(): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/**
 * Route-handler guard: returns the admin context or null. The caller returns a
 * 401 JSON response when null (instead of redirecting).
 */
export async function requireAdminApi(): Promise<AdminContext | null> {
  return getAdmin();
}
