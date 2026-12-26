import Link from "next/link";
import { Lock, LogIn, Home } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";

export default function UnauthorizedPage() {
  return (
    <PublicLayout>
      <section className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-100 text-amber-600">
          <Lock className="h-10 w-10" />
        </div>
        <span className="mt-6 text-sm font-extrabold uppercase tracking-widest text-amber-600">
          401 Unauthorized
        </span>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          Authentication Required
        </h1>
        <p className="mt-3 text-base text-slate-600">
          You need to sign in to access this dashboard or protected resource.
          Please log in with your EcoPulse account to continue.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <LogIn className="h-4 w-4" />
            Go to Login
          </Link>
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
