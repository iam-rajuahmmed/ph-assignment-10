"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  Recycle,
  ShieldCheck,
  Truck,
  Scale,
  Leaf,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Sparkles,
  Building2,
  Home as HomeIcon,
  MapPin,
} from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { apiFetch } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatCurrency } from "@/lib/utils";
import type { ServiceArea, WasteCategory } from "@/types";

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Submit Collection Request",
    desc: "Choose active waste categories, enter estimated weights, and select your area and preferred pickup window.",
    icon: ClipboardCheck,
    color: "bg-emerald-100 text-emerald-700",
  },
  {
    step: "02",
    title: "Admin Approves & Assigns",
    desc: "Our platform admin reviews your request and assigns a certified collection operator to your route.",
    icon: ShieldCheck,
    color: "bg-sky-100 text-sky-700",
  },
  {
    step: "03",
    title: "Operator Collects Waste",
    desc: "The assigned operator confirms your pickup slot, arrives on time, and weighs actual waste at collection.",
    icon: Truck,
    color: "bg-indigo-100 text-indigo-700",
  },
  {
    step: "04",
    title: "Pay Verified Final Fee",
    desc: "Your final fee is transparently computed from actual weight and saved unit prices, payable securely via Stripe.",
    icon: CreditCard,
    color: "bg-amber-100 text-amber-700",
  },
  {
    step: "05",
    title: "Sorted & Recycled",
    desc: "Collected waste is sorted into recyclable and non-recyclable streams at certified recovery centers.",
    icon: Recycle,
    color: "bg-teal-100 text-teal-700",
  },
];

const WHY_CHOOSE_US = [
  {
    title: "Weight-Verified Pricing",
    desc: "Pay only for the actual weight collected at your doorstep, calculated using transparent admin-published rates.",
    icon: Scale,
  },
  {
    title: "Certified Eco-Operators",
    desc: "Every pickup is handled by vetted, trained operators equipped with digital weighing and proof tracking.",
    icon: ShieldCheck,
  },
  {
    title: "End-to-End Traceability",
    desc: "Follow your request from submission to sorting and see exactly how many kilograms were recycled.",
    icon: Recycle,
  },
  {
    title: "AI Recycling Assistant",
    desc: "Unsure how to sort an item? Ask EcoBot anytime for instant sorting guidance and waste reduction tips.",
    icon: Sparkles,
  },
];

export default function HomePage() {
  const { data: session } = useSession();
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<WasteCategory[]>("/categories", { requireAuth: false }),
      apiFetch<ServiceArea[]>("/areas", { requireAuth: false }),
    ])
      .then(([cats, areaList]) => {
        setCategories(cats);
        setAreas(areaList);
      })
      .catch(() => {})
      .finally(() => setLoadingCats(false));
  }, []);

  const userRole = (session?.user as { role?: string } | undefined)?.role;
  const pickupHref = session?.user
    ? userRole === "customer"
      ? "/dashboard/request-pickup"
      : "/services"
    : "/login";

  return (
    <PublicLayout>
      {/* SECTION 1: HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50/90 via-white to-white py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-100/70 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
              <Leaf className="h-3.5 w-3.5" />
              Smart Waste Collection & Recycling
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              Turn Everyday Waste Into{" "}
              <span className="text-emerald-600">Measurable Impact</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Schedule doorstep waste pickups for your home or business, track
              verified collection weights, pay transparently, and monitor real
              recycling outcomes across certified recovery centers.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href={pickupHref}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition-all hover:bg-emerald-700"
              >
                Request Waste Pickup
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
              >
                Explore Services
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-slate-200/80 pt-6">
              <div>
                <p className="text-2xl font-extrabold text-slate-900">
                  {categories.length || 6}+
                </p>
                <p className="text-xs font-medium text-slate-500">
                  Waste Categories
                </p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900">
                  {areas.length || 4}+
                </p>
                <p className="text-xs font-medium text-slate-500">
                  Active Zones
                </p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-emerald-600">100%</p>
                <p className="text-xs font-medium text-slate-500">
                  Tracked Sorting
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative"
          >
            <div className="overflow-hidden rounded-3xl border border-emerald-100 bg-white p-3 shadow-2xl shadow-emerald-900/10">
              <img
                src="/images/hero-waste.svg"
                alt="EcoPulse Smart Waste Collection Truck and Sorting Bins"
                className="w-full h-auto rounded-2xl object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: DYNAMIC WASTE CATEGORIES */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                What We Collect
              </span>
              <h2 className="mt-1.5 text-3xl font-extrabold tracking-tight text-slate-900">
                Active Waste Categories
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">
                Live collection streams managed by our platform administrators
                with transparent per-kilogram pricing.
              </p>
            </div>
            <Link
              href="/waste-categories"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-600 hover:text-emerald-700"
            >
              View All Categories
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingCats ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
                />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
              No active waste categories available yet. Check back soon!
            </div>
          ) : (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {categories.slice(0, 6).map((cat) => (
                <div
                  key={cat._id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute top-3 right-3 rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-emerald-700 shadow-xs">
                      {formatCurrency(cat.pricePerKg)} / kg
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-bold text-slate-900">
                      {cat.name}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 line-clamp-3">
                      {cat.description}
                    </p>
                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <Link
                        href={`/waste-categories?category=${cat._id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-600 hover:text-emerald-700"
                      >
                        Learn More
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

      {/* SECTION 3: WHY CHOOSE US */}
      <section className="bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              Platform Advantages
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              Why Choose EcoPulse?
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Built for households, offices, and sustainability teams that
              demand reliable pickups and verifiable recycling outcomes.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_US.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: HOW IT WORKS */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              Simple 5-Step Process
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              How EcoPulse Works
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              From scheduling a pickup to verified sorting at a recycling
              facility—every step is transparent.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative flex flex-col rounded-2xl border border-slate-200 bg-slate-50/60 p-5"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-2xl font-black text-slate-200">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: RECYCLING AWARENESS */}
      <section className="bg-emerald-950 py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="space-y-5">
              <span className="inline-block rounded-full bg-emerald-800/80 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
                Recycling Awareness
              </span>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Every Kilogram Sorted Keeps Landfills Lighter & Oceans Cleaner
              </h2>
              <p className="text-sm leading-relaxed text-emerald-100/85 sm:text-base">
                Improperly mixed waste contaminates valuable recyclables. By
                separating plastics, paper, glass, metals, and e-waste at the
                source, communities can recover up to 75% of everyday waste
                streams.
              </p>
              <ul className="space-y-3 pt-2 text-sm text-emerald-100">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  <span>
                    Rinse plastic bottles and jars before pickup to boost
                    recyclable yield.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  <span>
                    Keep cardboard dry and flattened so paper fibers stay
                    reusable.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  <span>
                    Never toss lithium batteries or electronics into general
                    trash bins.
                  </span>
                </li>
              </ul>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-800 bg-emerald-900/50 p-6">
                <p className="text-3xl font-black text-emerald-300">75%</p>
                <h3 className="mt-2 text-sm font-bold text-white">
                  Landfill Diversion Potential
                </h3>
                <p className="mt-1 text-xs text-emerald-100/75">
                  Of household and office waste is recyclable or compostable
                  when sorted correctly.
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-800 bg-emerald-900/50 p-6">
                <p className="text-3xl font-black text-emerald-300">95%</p>
                <h3 className="mt-2 text-sm font-bold text-white">
                  Energy Saved with Aluminum
                </h3>
                <p className="mt-1 text-xs text-emerald-100/75">
                  Recycling aluminum cans uses 95% less energy than producing
                  new metal from raw ore.
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-800 bg-emerald-900/50 p-6">
                <p className="text-3xl font-black text-emerald-300">100%</p>
                <h3 className="mt-2 text-sm font-bold text-white">
                  Infinite Glass Recovery
                </h3>
                <p className="mt-1 text-xs text-emerald-100/75">
                  Glass containers can be melted and recycled endlessly without
                  losing purity or quality.
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-800 bg-emerald-900/50 p-6">
                <p className="text-3xl font-black text-emerald-300">24/7</p>
                <h3 className="mt-2 text-sm font-bold text-white">
                  EcoBot Sorting Support
                </h3>
                <p className="mt-1 text-xs text-emerald-100/75">
                  Get instant answers on accepted materials and eco-friendly
                  habits from our AI assistant.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6A: HOUSEHOLDS & BUSINESSES + ACTIVE SERVICE AREAS */}
      <section className="bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <HomeIcon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-2xl font-extrabold text-slate-900">
                For Households & Apartments
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Schedule flexible one-off or recurring pickups for sorted
                plastics, paper, glass, organics, and old gadgets right from
                your dashboard.
              </p>
              <Link
                href={pickupHref}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-600 hover:text-emerald-700"
              >
                Schedule Home Pickup <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <Building2 className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-2xl font-extrabold text-slate-900">
                For Offices & Commercial Hubs
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Consolidate multi-category waste streams, receive itemized
                invoices, and download verified recycling summaries for ESG
                reporting.
              </p>
              <Link
                href="/services"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-sky-700 hover:text-sky-800"
              >
                Explore Business Services <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {areas.length > 0 && (
            <div className="mt-10 rounded-3xl border border-emerald-200 bg-white p-6 sm:p-8">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Active Collection Zones
                  </h3>
                  <p className="text-xs text-slate-500">
                    Service areas currently open for doorstep pickup scheduling.
                  </p>
                </div>
                <Link
                  href={pickupHref}
                  className="text-xs font-bold text-emerald-600 hover:underline"
                >
                  Book in your area →
                </Link>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {areas.map((area) => (
                  <div
                    key={area._id}
                    className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                  >
                    <MapPin className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-slate-800">
                        {area.name}
                      </p>
                      <p className="text-xs text-slate-500">{area.city}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 6B: FINAL CALL TO ACTION */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-12 text-center text-white shadow-xl sm:px-12">
            <h2 className="text-2xl font-extrabold sm:text-4xl">
              Ready to Schedule Your Next Eco-Friendly Pickup?
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-emerald-50 sm:text-base">
              Create your free Customer account in seconds, pick your waste
              categories, and let our certified operators handle the rest.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href={pickupHref}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-emerald-700 shadow-md hover:bg-emerald-50"
              >
                Request Waste Pickup
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-6 py-3 text-sm font-bold text-white hover:bg-white/20"
              >
                Create Free Account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
