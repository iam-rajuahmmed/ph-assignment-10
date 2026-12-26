"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Info,
  X,
  ArrowRight,
  Search,
  Recycle,
} from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { apiFetch } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatCurrency } from "@/lib/utils";
import type { WasteCategory } from "@/types";

function CategoriesContent() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const initialCatId = searchParams.get("category");

  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<WasteCategory | null>(null);

  useEffect(() => {
    apiFetch<WasteCategory[]>("/categories", { requireAuth: false })
      .then((data) => {
        setCategories(data);
        if (initialCatId) {
          const match = data.find((c) => c._id === initialCatId);
          if (match) setSelected(match);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [initialCatId]);

  const filtered = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase()) ||
      c.acceptedExamples.some((ex) =>
        ex.toLowerCase().includes(search.toLowerCase())
      )
  );

  const userRole = (session?.user as { role?: string } | undefined)?.role;
  const pickupHref = session?.user
    ? userRole === "customer"
      ? "/dashboard/request-pickup"
      : "/services"
    : "/login";

  return (
    <>
      <section className="bg-gradient-to-b from-emerald-50 to-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                Accepted Materials & Rates
              </span>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Waste Categories
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
                Browse every active waste category managed by EcoPulse, review
                accepted item examples, and check per-kilogram collection rates.
              </p>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search categories or items..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 shadow-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-12 pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
              <Recycle className="mx-auto h-10 w-10 text-slate-400" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                No matching active waste categories found.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((cat) => (
                <div
                  key={cat._id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="relative h-48 w-full bg-slate-100">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-3 right-3 rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-emerald-700 shadow-xs">
                      {formatCurrency(cat.pricePerKg)} / kg
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <h2 className="text-xl font-bold text-slate-900">
                      {cat.name}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {cat.description}
                    </p>

                    {cat.acceptedExamples?.length > 0 && (
                      <div className="mt-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Accepted Examples
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {cat.acceptedExamples.map((ex) => (
                            <span
                              key={ex}
                              className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                            >
                              {ex}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSelected(cat)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Info className="h-3.5 w-3.5" />
                        Details
                      </button>
                      <Link
                        href={pickupHref}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Request Pickup
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Category Details Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="relative h-52 w-full bg-slate-100">
              <img
                src={selected.image}
                alt={selected.name}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="absolute top-3 right-3 rounded-full bg-slate-900/70 p-2 text-white hover:bg-slate-900"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
              <span className="absolute bottom-3 left-4 rounded-full bg-white px-3.5 py-1 text-xs font-extrabold text-emerald-700 shadow">
                {formatCurrency(selected.pricePerKg)} per kg
              </span>
            </div>

            <div className="p-6 space-y-4">
              <h3 className="text-2xl font-extrabold text-slate-900">
                {selected.name}
              </h3>
              <p className="text-sm leading-relaxed text-slate-600">
                {selected.description}
              </p>

              {selected.acceptedExamples?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Examples of Accepted Waste
                  </h4>
                  <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {selected.acceptedExamples.map((ex) => (
                      <li
                        key={ex}
                        className="flex items-center gap-2 text-sm text-slate-700"
                      >
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>{ex}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selected.recyclableGuide && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
                  <span className="font-bold">Preparation Tip: </span>
                  {selected.recyclableGuide}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                <Link
                  href={pickupHref}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700"
                >
                  Request Pickup
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function WasteCategoriesPage() {
  return (
    <PublicLayout>
      <Suspense fallback={<div className="p-16 text-center text-sm text-slate-500">Loading categories...</div>}>
        <CategoriesContent />
      </Suspense>
    </PublicLayout>
  );
}
