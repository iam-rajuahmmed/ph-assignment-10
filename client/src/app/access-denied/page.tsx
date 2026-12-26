"use client";

import Link from "next/link";
import { ShieldAlert, LayoutDashboard, Home } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { useSession } from "@/lib/auth-client";
import { getDashboardRoute } from "@/lib/utils";

export default function AccessDeniedPage() {
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;

  return (
    <PublicLayout>
      <section className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-rose-100 text-rose-600">
          <ShieldAlert className="h-10 w-10" />
        </div>
        <span className="mt-6 text-sm font-extrabold uppercase tracking-widest text-rose-600">
          403 Access Denied
        </span>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          Permission Restricted
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Your current account role does not have permission to view this page.
          Please return to your own workspace or the public homepage.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {role && (
            <Link
              href={getDashboardRoute(role)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <LayoutDashboard className="h-4 w-4" />
              My Dashboard
            </Link>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Home className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
