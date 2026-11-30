"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, MailCheck, ExternalLink } from "lucide-react";
import { CareerXLogo, Card } from "@/components/ui/primitives";
import { ThemeToggleButton } from "@/components/providers/app-providers";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ message: string; devResetUrl?: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to request password reset.");
      } else {
        setResult({ message: data.message, devResetUrl: data.devResetUrl });
      }
    } catch {
      setError("Network error requesting reset token.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#09090B]">
      <header className="flex items-center justify-between px-6 py-4 max-w-7xl w-full mx-auto">
        <CareerXLogo href="/" />
        <ThemeToggleButton compact />
      </header>

      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md p-7 sm:p-8">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
          </Link>

          <h1 className="text-xl font-semibold tracking-tight">Reset your password</h1>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Enter your account email and we will generate a 1-hour cryptographic recovery token.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {result ? (
            <div className="mt-5 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 p-4 space-y-3">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                <MailCheck className="w-4 h-4" /> Recovery Token Generated
              </div>
              <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {result.message}
              </p>
              {result.devResetUrl && (
                <Link
                  href={result.devResetUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-white px-3.5 py-2 text-xs font-medium text-white dark:text-zinc-900"
                >
                  Open Password Reset Form <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Account email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 dark:bg-white py-2.5 text-sm font-medium text-white dark:text-zinc-900 hover:opacity-90 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send recovery link"}
              </button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
