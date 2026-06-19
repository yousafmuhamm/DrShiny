/**
 * Server-only Calendly helpers. A Personal Access Token lets us read the booked
 * time (for emails) and cancel events when the owner declines. Everything here
 * degrades gracefully when the token is missing.
 */
const TZ = "America/Edmonton"; // Calgary

export const calendlyConfigured = Boolean(process.env.CALENDLY_API_TOKEN);

function authHeaders() {
  return {
    Authorization: `Bearer ${process.env.CALENDLY_API_TOKEN}`,
    "Content-Type": "application/json",
  };
}

const dateFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const timeFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export type CalendlyDetails = {
  date: string; // YYYY-MM-DD in Calgary time (or "" if unknown)
  slot: string; // e.g. "9:30 AM" (or a fallback label)
  name?: string;
  email?: string;
};

/** Read the scheduled time + invitee from a Calendly event/invitee URI. */
export async function getEventDetails(
  eventUri: string,
  inviteeUri: string,
): Promise<CalendlyDetails> {
  if (!calendlyConfigured || !eventUri) {
    return { date: "", slot: "Scheduled via Calendly" };
  }
  try {
    const eventRes = await fetch(eventUri, { headers: authHeaders() });
    if (!eventRes.ok) throw new Error(`event ${eventRes.status}`);
    const event = await eventRes.json();
    const start: string | undefined = event?.resource?.start_time;

    let name: string | undefined;
    let email: string | undefined;
    if (inviteeUri) {
      const invRes = await fetch(inviteeUri, { headers: authHeaders() });
      if (invRes.ok) {
        const inv = await invRes.json();
        name = inv?.resource?.name;
        email = inv?.resource?.email;
      }
    }

    if (!start) return { date: "", slot: "Scheduled via Calendly", name, email };
    const d = new Date(start);
    return { date: dateFmt.format(d), slot: timeFmt.format(d), name, email };
  } catch (err) {
    console.error("calendly getEventDetails failed", err);
    return { date: "", slot: "Scheduled via Calendly" };
  }
}

/** Cancel a scheduled Calendly event (best-effort) so the slot frees up. */
export async function cancelEvent(
  eventUri: string,
  reason = "Booking not confirmed by Dr. Shiny.",
): Promise<boolean> {
  if (!calendlyConfigured || !eventUri) return false;
  try {
    const res = await fetch(`${eventUri}/cancellation`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ reason }),
    });
    return res.ok;
  } catch (err) {
    console.error("calendly cancelEvent failed", err);
    return false;
  }
}
