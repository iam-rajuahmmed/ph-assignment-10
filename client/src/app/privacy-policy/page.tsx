import { PublicLayout } from "@/components/layout/PublicLayout";

export default function PrivacyPolicyPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-slate-900">Privacy Policy</h1>
        <p className="mt-2 text-xs text-slate-500">Last updated: December 2026</p>
        <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-600">
          <p>
            EcoPulse collects only the information needed to coordinate waste
            collection requests, verify weights, process payments, and track
            recycling outcomes. This includes your name, email address, phone
            number, pickup address, and collection history.
          </p>
          <p>
            Authentication credentials and session tokens are secured with
            Better Auth and signed JWT verification. Payment card details are
            processed directly by Stripe and are never stored on EcoPulse
            servers.
          </p>
          <p>
            For privacy inquiries or account data requests, contact{" "}
            <span className="font-semibold text-slate-800">
              support@ecopulse.com
            </span>
            .
          </p>
        </div>
      </section>
    </PublicLayout>
  );
}
