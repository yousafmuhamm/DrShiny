import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/stripe-server";
import { captureBooking, getBooking } from "@/lib/booking-store";
import { sendCustomerConfirmedEmail } from "@/lib/email";

/** Owner clicks "Confirm & charge" in the approval email → capture the hold. */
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
    if (existing.status === "succeeded") return result("confirmed"); // idempotent
    if (existing.status === "canceled") return result("declined");

    const booking = await captureBooking(intentId);
    if (!booking) return result("error");

    await sendCustomerConfirmedEmail({
      metadata: booking.metadata,
      amountCents: booking.amountCents,
    });
    return result("confirmed");
  } catch (err) {
    console.error("confirm failed", err);
    return result("error");
  }
}
