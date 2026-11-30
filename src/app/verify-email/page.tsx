"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Mail, AlertCircle } from "lucide-react";
import { CareerXLogo, Card } from "@/components/ui/primitives";
import { ThemeToggleButton } from "@/components/providers/app-providers";

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"idle" | "verifying" | "verified" | "error">(
    token ? "verifying" : "idle"
  );
  const [message, setMessage] = useState("");
  const [resendUrl, setResendUrl] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (r) => {
        const d = await r.json();
        if (r.ok) {
          setStatus("verified");
          setMessage(`Email ${d.email || ""} has been verified.`);
        } else {
          setStatus("error");
          setMessage(d.error || "Invalid or expired verification token.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Network error verifying email.");
      });
  }, [token]);

  async function handleResend() {
    setResending(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resend: true }),
      });
      const data = await res.json();
      setMessage(data.message || data.error || "Verification status updated.");
      if (data.verificationUrl) {
        setResendUrl(data.verificationUrl);
      }
    } finally {
      setResending(false);
    }
  }

  return (
    <Card className="w-full max-w-md p-7 sm:p-8 text-center">
      {status === "verifying" && (
        <div className="py-6 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mx-auto" />
          <h1 className="text-base font-semibold">Verifying your email...</h1>
        </div>
      )}

      {status === "verified" && (
        <div className="py-4 space-y-3">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <h1 className="text-lg font-semibold">Email Verified</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{message}</p>
          <Link
            href="/dashboard"
            className="inline-flex rounded-xl bg-zinc-900 dark:bg-white px-5 py-2.5 text-xs font-medium text-white dark:text-zinc-900 mt-2"
          >
            Continue to Workspace
          </Link>
        </div>
      )}

      {(status === "idle" || status === "error") && (
        <div className="py-4 space-y-4">
          {status === "error" ? (
            <AlertCircle className="w-9 h-9 text-rose-500 mx-auto" />
          ) : (
            <Mail className="w-9 h-9 text-indigo-600 mx-auto" />
          )}
          <h1 className="text-lg font-semibold">Email Verification</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            {message ||
              "Verify your email address to keep account recovery enabled. Click below to generate a fresh verification token."}
          </p>

          {resendUrl && (
            <Link
              href={resendUrl}
              className="block rounded-xl border border-indigo-200 bg-indigo-50 dark:bg-indigo-500/10 py-2.5 px-4 text-xs font-medium text-indigo-700 dark:text-indigo-300"
            >
              Confirm Verification Token Now →
            </Link>
          )}

          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-xs font-medium text-white dark:text-zinc-900"
            >
              {resending ? "Generating..." : "Resend Verification"}
            </button>
            <Link
              href="/dashboard"
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-2 text-xs font-medium"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#09090B]">
      <header className="flex items-center justify-between px-6 py-4 max-w-7xl w-full mx-auto">
        <CareerXLogo href="/" />
        <ThemeToggleButton compact />
      </header>
      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <Suspense fallback={<div className="text-xs text-zinc-500">Loading...</div>}>
          <VerifyEmailInner />
        </Suspense>
      </div>
    </div>
  );
}
