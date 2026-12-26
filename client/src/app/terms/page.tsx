import { PublicLayout } from "@/components/layout/PublicLayout";

export default function TermsPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-slate-900">
          Terms & Conditions
        </h1>
        <p className="mt-2 text-xs text-slate-500">Last updated: December 2026</p>
        <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-600">
          <p>
            By creating an EcoPulse Customer account or requesting a waste
            pickup, you agree to provide accurate pickup addresses and sort
            accepted materials according to active category guidelines.
          </p>
          <p>
            Estimated fees shown at request submission are based on your
            estimated weights and current category pricing. Final fees are
            calculated strictly from actual collected weights recorded by the
            assigned Operator and verified unit prices saved on your request.
          </p>
          <p>
            Requests may be cancelled by Customers only prior to collection
            (while in REQUESTED, APPROVED, or SCHEDULED status).
          </p>
        </div>
      </section>
    </PublicLayout>
  );
}
