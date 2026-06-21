"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CustomerSearch({ search }: { search: string }) {
  const router = useRouter();
  const [q, setQ] = useState(search);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const params = new URLSearchParams();
        if (q.trim()) params.set("q", q.trim());
        const s = params.toString();
        router.push(`/admin/customers${s ? `?${s}` : ""}`);
      }}
      className="flex items-center gap-2 border-b border-slate-100 px-5 py-3"
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search name, email, phone…"
        className="w-64 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
      />
      <button
        type="submit"
        className="rounded-lg bg-teal-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-teal-400"
      >
        Search
      </button>
    </form>
  );
}
