import { NextResponse } from "next/server";
import { getEventDetails } from "@/lib/calendly";

/** Resolve a freshly scheduled Calendly event into a date/time + invitee. */
export async function POST(request: Request) {
  let eventUri = "";
  let inviteeUri = "";
  try {
    const body = await request.json();
    eventUri = String(body.eventUri || "");
    inviteeUri = String(body.inviteeUri || "");
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const details = await getEventDetails(eventUri, inviteeUri);
  return NextResponse.json(details);
}
