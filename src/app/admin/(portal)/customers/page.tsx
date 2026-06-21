import type { Metadata } from "next";
import Link from "next/link";
import { listCustomers } from "@/lib/admin-data";
import { supabaseConfigured } from "@/lib/supabase";
import { money } from "@/lib/admin-format";
import { Card, EmptyState, PageTitle } from "@/components/admin/ui";
import CustomerSearch from "@/components/admin/CustomerSearch";

export const metadata: Metadata = { title: "Customers" };
export const dynamic = "force-dynamic";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const search = params.q?.trim() || "";
  const customers = supabaseConfigured ? await listCustomers(search) : [];

  return (
    <div>
      <PageTitle
        title="Customers"
        subtitle="Everyone who has booked, with history and lifetime value."
      />

      {!supabaseConfigured ? (
        <Card>
          <EmptyState
            title="Database not connected"
            hint="Set your Supabase env vars to see customers."
          />
        </Card>
      ) : (
        <Card>
          <CustomerSearch search={search} />

          {customers.length === 0 ? (
            <EmptyState
              title="No customers found"
              hint="They'll appear here after their first booking."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                    <th className="px-5 py-3 font-semibold">Name</th>
                    <th className="px-5 py-3 font-semibold">Contact</th>
                    <th className="px-5 py-3 text-right font-semibold">
                      Bookings
                    </th>
                    <th className="px-5 py-3 text-right font-semibold">
                      Lifetime
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {customers.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <Link
                          href={`/admin/customers/${c.id}`}
                          className="font-medium text-navy-900 hover:text-teal-700"
                        >
                          {c.name || "—"}
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        <div>{c.email}</div>
                        {c.phone && (
                          <div className="text-xs text-slate-400">{c.phone}</div>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right text-slate-600">
                        {c.total_bookings}
                      </td>
                      <td className="px-5 py-3 text-right font-medium text-navy-900">
                        {money(c.lifetime_spend_cents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
