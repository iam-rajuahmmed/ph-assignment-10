"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Leaf, Mail, Phone, MapPin } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { WasteCategory } from "@/types";

export function Footer() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);

  useEffect(() => {
    apiFetch<WasteCategory[]>("/categories", { requireAuth: false })
      .then((data) => setCategories(data.slice(0, 5)))
      .catch(() => {});
  }, []);

  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand & Description */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Leaf className="h-5 w-5" />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Eco<span className="text-emerald-400">Pulse</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              Smart Waste Collection & Recycling Platform connecting households
              and businesses with certified collection operators and local
              recycling facilities for a cleaner, circular future.
            </p>
            {/* Social Links (using latest X logo) */}
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Follow EcoPulse on X"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 transition-colors hover:border-emerald-500 hover:text-white"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="EcoPulse on LinkedIn"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-xs font-bold text-slate-300 transition-colors hover:border-emerald-500 hover:text-white"
              >
                in
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="EcoPulse on Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-xs font-bold text-slate-300 transition-colors hover:border-emerald-500 hover:text-white"
              >
                fb
              </a>
            </div>
          </div>

          {/* Quick Navigation */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/services" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  Our Services
                </Link>
              </li>
              <li>
                <Link href="/waste-categories" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  Waste Categories
                </Link>
              </li>
              <li>
                <Link href="/dashboard/request-pickup" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  Request Waste Pickup
                </Link>
              </li>
            </ul>
          </div>

          {/* Waste Category Links */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Waste Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.length > 0 ? (
                categories.map((cat) => (
                  <li key={cat._id}>
                    <Link
                      href={`/waste-categories?category=${cat._id}`}
                      className="text-slate-400 hover:text-emerald-400 transition-colors"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))
              ) : (
                <>
                  <li>
                    <Link href="/waste-categories" className="text-slate-400 hover:text-emerald-400">
                      Plastic & PET
                    </Link>
                  </li>
                  <li>
                    <Link href="/waste-categories" className="text-slate-400 hover:text-emerald-400">
                      Paper & Cardboard
                    </Link>
                  </li>
                  <li>
                    <Link href="/waste-categories" className="text-slate-400 hover:text-emerald-400">
                      Glass & Metal
                    </Link>
                  </li>
                  <li>
                    <Link href="/waste-categories" className="text-slate-400 hover:text-emerald-400">
                      E-Waste & Organics
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Contact Us
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <Mail className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                <span>support@ecopulse.com</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                <span>+1 (555) 019-2834</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                <span>420 Greenway Industrial Pkwy, Metro City</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} EcoPulse Waste Management. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy-policy" className="hover:text-emerald-400 transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-emerald-400 transition-colors">
              Terms & Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
