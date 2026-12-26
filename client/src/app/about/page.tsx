import Link from "next/link";
import { Leaf, Users, Recycle, ShieldCheck, ArrowRight } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";

export default function AboutPage() {
  return (
    <PublicLayout>
      <section className="bg-gradient-to-b from-emerald-50 to-white py-16 sm:py-24">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
            <Leaf className="h-3.5 w-3.5" />
            About EcoPulse
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Building Cleaner Cities Through Smart Waste Logistics
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
            EcoPulse bridges households, businesses, field collection operators,
            and regional recycling centers in one unified digital platform—making
            responsible waste disposal effortless and measurable.
          </p>
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Users className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-slate-900">
                For Customers
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Households and businesses can request multi-category pickups,
                view transparent per-kilogram estimates, pay securely after
                weighing, and review verified recycling breakdowns.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-slate-900">
                For Operators
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Field operators manage assigned routes, confirm pickup
                schedules, log accurate collected weights with proof photos, and
                record recyclable vs. non-recyclable sorting data.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
                <Recycle className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-slate-900">
                For Administrators
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Platform administrators configure waste categories, dynamic
                pricing, service zones, and operator teams while monitoring live
                aggregation analytics across the city.
              </p>
            </div>
          </div>

          <div className="mt-12 rounded-3xl border border-emerald-200 bg-emerald-50/60 p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-2xl font-extrabold text-slate-900">
                Want to explore our accepted materials?
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Browse active waste categories and transparent rates before
                booking your pickup.
              </p>
            </div>
            <Link
              href="/waste-categories"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 shrink-0"
            >
              View Categories
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
