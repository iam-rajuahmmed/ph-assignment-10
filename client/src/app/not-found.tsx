import Link from "next/link";
import { FileQuestion, Home, ArrowLeft } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";

export default function NotFoundPage() {
  return (
    <PublicLayout>
      <section className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-700">
          <FileQuestion className="h-10 w-10" />
        </div>
        <span className="mt-6 text-sm font-extrabold uppercase tracking-widest text-emerald-600">
          404 Error
        </span>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          Page Not Found
        </h1>
        <p className="mt-3 text-base text-slate-600">
          The page you are looking for might have been moved, renamed, or does
          not exist on EcoPulse.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Home className="h-4 w-4" />
            Back to Home
          </Link>
          <Link
            href="/waste-categories"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Browse Categories
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
