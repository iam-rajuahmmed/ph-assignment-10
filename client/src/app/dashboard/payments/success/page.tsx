"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle, Loader2, ArrowRight } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import type { CollectionRequest, PaymentRecord } from "@/types";

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const requestId = searchParams.get("requestId");

  const [status, setStatus] = useState<"verifying" | "verified" | "failed">("verifying");
  const [message, setMessage] = useState("Verifying your payment with Stripe...");
  const [result, setResult] = useState<{
    payment: PaymentRecord;
    request: CollectionRequest;
  } | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setStatus("failed");
      setMessage("Missing Stripe checkout session ID.");
      return;
    }

    apiFetch<{ payment: PaymentRecord; request: CollectionRequest }>(
      "/payments/verify",
      {
        method: "POST",
        body: JSON.stringify({ sessionId }),
      }
    )
      .then((data) => {
        setResult(data);
        setStatus("verified");
        setMessage("Your payment has been verified on our server and recorded!");
      })
      .catch((err) => {
        setStatus("failed");
        setMessage(
          err instanceof Error
            ? err.message
            : "Payment verification failed. Please retry from your request."
        );
      });
  }, [sessionId]);

  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg">
      {status === "verifying" && (
        <>
          <Loader2 className="mx-auto h-14 w-14 animate-spin text-emerald-600" />
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900">
            Verifying Payment
          </h2>
          <p className="mt-2 text-sm text-slate-600">{message}</p>
        </>
      )}

      {status === "verified" && (
        <>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900">
            Payment Verified!
          </h2>
          <p className="mt-2 text-sm text-slate-600">{message}</p>
          {result && (
            <div className="mt-6 space-y-2 rounded-2xl bg-slate-50 p-4 text-left text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Request #</span>
                <span className="font-bold text-slate-900">
                  {result.request.requestNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount Paid</span>
                <span className="font-bold text-emerald-700">
                  {formatCurrency(result.payment.amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transaction ID</span>
                <span className="font-mono text-slate-700">
                  {result.payment.transactionId}
                </span>
              </div>
            </div>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={
                result?.request?._id
                  ? `/dashboard/requests/${result.request._id}`
                  : "/dashboard/payments"
              }
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
            >
              View Request Details <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </>
      )}

      {status === "failed" && (
        <>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <AlertCircle className="h-9 w-9" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900">
            Payment Not Verified
          </h2>
          <p className="mt-2 text-sm text-rose-700">{message}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={requestId ? `/dashboard/requests/${requestId}` : "/dashboard/requests"}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
            >
              Return & Retry Payment
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <div className="py-10">
      <Suspense fallback={<div className="p-10 text-center">Loading payment result...</div>}>
        <SuccessContent />
      </Suspense>
    </div>
  );
}
