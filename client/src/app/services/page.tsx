"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Truck,
  Recycle,
  Building2,
  Sparkles,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { apiFetch } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatCurrency } from "@/lib/utils";
import type { WasteCategory } from "@/types";

const CORE_SERVICES = [
  {
    title: "Residential Doorstep Collection",
    desc: "Convenient scheduled pickups for sorted household plastics, paper, glass, metal, and kitchen organics.",
    icon: Truck,
  },
  {
    title: "Commercial & Office Recycling",
    desc: "Multi-category waste collection tailored for offices, cafes, retail stores, and apartment complexes.",
    icon: Building2,
  },
  {
    title: "Certified Sorting & Recovery",
    desc: "Every batch is weighed, separated into recyclable and non-recyclable streams, and routed to partner centers.",
    icon: Recycle,
  },
  {
    title: "AI Waste Sorting Guidance",
    desc: "24/7 EcoBot guidance helping you classify materials accurately and minimize landfill contamination.",
    icon: Sparkles,
  },
];

export default function ServicesPage() {
  const { data: session } = useSession();
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<WasteCategory[]>("/categories", { requireAuth: false })
      .then(setCategories)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const userRole = (session?.user as { role?: string } | undefined)?.role;
  const pickupHref = session?.user
    ? userRole === "customer"
      ? "/dashboard/request-pickup"
      : "/waste-categories"
    : "/login";

  return (
    <PublicLayout>
      <section className="bg-gradient-to-b from-emerald-50 to-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
            Our Services
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Smart Waste Collection & Recycling Services
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-600 sm:text-base">
            All collection services align directly with our active waste
            categories configured in real time by platform administrators.
          </p>
          <div className="mt-7">
            <Link
              href={pickupHref}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-emerald-700"
            >
              Request Pickup Now
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Core Service Offerings */}
      <section className="bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <div
                  key={svc.title}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/50 p-6"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-slate-900">
                    {svc.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {svc.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dynamic Category-Based Collection Services */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                Live Collection Streams
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Available Waste Collection Services
              </h2>
            </div>
            <Link
              href="/waste-categories"
              className="text-sm font-bold text-emerald-600 hover:underline"
            >
              View Category Details →
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => (
                <div
                  key={cat._id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
                >
                  <div className="relative h-44 w-full bg-slate-100">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-3 right-3 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow">
                      {formatCurrency(cat.pricePerKg)} / kg
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="text-lg font-bold text-slate-900">
                      {cat.name} Collection
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 flex-1">
                      {cat.description}
                    </p>
                    {cat.acceptedExamples?.length > 0 && (
                      <div className="mt-4 space-y-1">
                        {cat.acceptedExamples.slice(0, 3).map((ex) => (
                          <div
                            key={ex}
                            className="flex items-center gap-2 text-xs text-slate-600"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            <span>{ex}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="mt-6 pt-4 border-t border-slate-100">
                      <Link
                        href={pickupHref}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                      >
                        Request Pickup
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
