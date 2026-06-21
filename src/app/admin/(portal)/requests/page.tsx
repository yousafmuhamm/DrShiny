import type { Metadata } from "next";
import { getPendingBookings } from "@/lib/admin-data";
import { supabaseConfigured } from "@/lib/supabase";
import { Card, EmptyState, PageTitle } from "@/components/admin/ui";
import BookingDetails from "@/components/admin/BookingDetails";
import RequestActions from "./RequestActions";

export const metadata: Metadata = { title: "Requests" };
export const dynamic = "force-dynamic";

export default async function RequestsPage() {
  const requests = await getPendingBookings();

  return (
    <div>
      <PageTitle
        title="Requests"
        subtitle="New booking requests awaiting your approval. The slot is held until you respond."
      />

      {!supabaseConfigured ? (
        <Card>
          <EmptyState
            title="Database not connected"
            hint="Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to load requests."
          />
        </Card>
      ) : requests.length === 0 ? (
        <Card>
          <EmptyState
            title="No pending requests"
            hint="New requests from the website will appear here."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {requests.map((b) => (
            <Card key={b.id} className="p-5">
              <BookingDetails booking={b} />
              <div className="mt-5 border-t border-slate-100 pt-4">
                <RequestActions bookingId={b.id} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
