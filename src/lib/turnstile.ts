/**
 * Cloudflare Turnstile (CAPTCHA) server-side verification.
 *
 * Graceful by design: if TURNSTILE_SECRET_KEY is not set we treat verification
 * as a no-op success, so local dev and demo mode keep working without keys.
 * In production, set both NEXT_PUBLIC_TURNSTILE_SITE_KEY (client widget) and
 * TURNSTILE_SECRET_KEY (this verifier) to actually block bots.
 */
export const turnstileConfigured = Boolean(process.env.TURNSTILE_SECRET_KEY);

const VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * Returns true when the token is valid (or when Turnstile is not configured).
 * `remoteIp` is optional but recommended.
 */
export async function verifyTurnstile(
  token: string | undefined,
  remoteIp?: string,
): Promise<boolean> {
  if (!turnstileConfigured) return true; // not enforced in this environment
  if (!token) return false;

  try {
    const body = new URLSearchParams();
    body.set("secret", process.env.TURNSTILE_SECRET_KEY!);
    body.set("response", token);
    if (remoteIp && remoteIp !== "unknown") body.set("remoteip", remoteIp);

    const res = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    // Fail closed: if we can't reach Cloudflare, reject rather than let bots in.
    return false;
  }
}
