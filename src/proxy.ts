/**
 * Proxy (Next.js 16's renamed middleware). First gate for the admin portal:
 * refreshes the Supabase auth session cookie and redirects unauthenticated
 * visitors away from /admin/* to the login page.
 *
 * This only checks that a session exists. The allow-list check (admin_users)
 * happens server-side in requireAdmin() — defense in depth.
 */
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The login + logout routes must stay reachable while signed out.
  const isAuthRoute =
    pathname === "/admin/login" || pathname === "/admin/logout";

  const response = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // If auth isn't configured, don't lock anyone out of a broken portal — the
  // server-side requireAdmin() will still refuse access to data.
  if (!supabaseUrl || !anonKey) {
    if (!isAuthRoute) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      return NextResponse.redirect(url);
    }
    return response;
  }

  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Already signed in but visiting the login page → send to the dashboard.
  if (user && pathname === "/admin/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
