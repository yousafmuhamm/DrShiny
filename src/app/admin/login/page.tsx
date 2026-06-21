import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <div className="bg-droplets flex min-h-screen items-center justify-center bg-navy-900 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <span className="font-display text-2xl font-extrabold tracking-wide text-white">
            DR. SHINY
          </span>
          <span className="mt-1 block text-[11px] uppercase tracking-[0.3em] text-teal-400">
            Admin Portal
          </span>
        </div>
        <div className="rounded-2xl border border-white/10 bg-navy-850 p-6 shadow-soft">
          <h1 className="mb-1 text-lg font-semibold text-white">Sign in</h1>
          <p className="mb-5 text-sm text-white/55">
            Staff access only. Contact the owner if you need an account.
          </p>
          <Suspense
            fallback={<p className="text-sm text-white/55">Loading…</p>}
          >
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
