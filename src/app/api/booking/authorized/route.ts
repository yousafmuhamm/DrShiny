import { NextResponse } from "next/server";
import { getBooking } from "@/lib/booking-store";
import { ownerLinks } from "@/lib/stripe-server";
import { sendOwnerApprovalEmail } from "@/lib/email";

/**
 * Called by the client once the card authorization succeeds. Verifies the hold
 * is in place, then emails the owner the confirm/decline approval links.
 */
export async function POST(request: Request) {
  let intentId = "";
  try {
    intentId = String((await request.json()).intentId || "");
  } catch {
    /* fall through to validation below */
  }
  if (!intentId) {
    return NextResponse.json({ error: "Missing intentId" }, { status: 400 });
  }

  const booking = await getBooking(intentId);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  if (booking.status !== "requires_capture") {
    return NextResponse.json(
      { error: `Unexpected payment status: ${booking.status}` },
      { status: 409 },
    );
  }

  const { confirm, decline } = ownerLinks(intentId);
  try {
    await sendOwnerApprovalEmail({
      metadata: booking.metadata,
      amountCents: booking.amountCents,
      confirmUrl: confirm,
      declineUrl: decline,
    });
  } catch (err) {
    console.error("owner email failed", err);
    return NextResponse.json(
      { error: "Authorized, but the approval email failed to send." },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true });
}
