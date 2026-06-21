/**
 * Browser Supabase client (anon/publishable key) for the admin login form.
 * Only proves *who* the admin is — never touches privileged data, which is
 * handled server-side with the service-role client.
 */
import { createBrowserClient } from "@supabase/ssr";

export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
