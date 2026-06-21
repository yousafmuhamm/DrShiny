import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-auth";
import { getPendingCount } from "@/lib/admin-data";
import Sidebar from "@/components/admin/Sidebar";

export const metadata: Metadata = {
  title: { default: "Admin · Dr. Shiny", template: "%s · Dr. Shiny Admin" },
  robots: { index: false, follow: false },
};

// Admin data is always live; never statically cache.
export const dynamic = "force-dynamic";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  const pending = await getPendingCount();

  return (
    <div className="min-h-screen bg-slate-50 text-navy-900">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <Sidebar adminEmail={admin.email} pendingCount={pending} />
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
