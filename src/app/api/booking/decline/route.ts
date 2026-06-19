import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/stripe-server";
import { cancelBooking, getBooking } from "@/lib/booking-store";
import { sendCustomerDeclinedEmail } from "@/lib/email";
import { cancelEvent } from "@/lib/calendly";

/** Owner clicks "Decline" in the approval email → release the hold (no charge). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const intentId = url.searchParams.get("pi") || "";
  const token = url.searchParams.get("token");
  const result = (status: string) =>
    NextResponse.redirect(new URL(`/book/result?status=${status}`, url.origin));

  if (!intentId || !verifyToken(intentId, token)) {
    return result("error");
  }

  try {
    const existing = await getBooking(intentId);
    if (!existing) return result("error");
    if (existing.status === "canceled") return result("declined"); // idempotent
    if (existing.status === "succeeded") return result("confirmed");

    const booking = await cancelBooking(intentId);
    if (!booking) return result("error");

    // Free the Calendly slot too (best-effort — requires CALENDLY_API_TOKEN).
    if (booking.metadata.calendlyEventUri) {
      await cancelEvent(booking.metadata.calendlyEventUri);
    }

    await sendCustomerDeclinedEmail({
      metadata: booking.metadata,
      amountCents: booking.amountCents,
    });
    return result("declined");
  } catch (err) {
    console.error("decline failed", err);
    return result("error");
  }
}
