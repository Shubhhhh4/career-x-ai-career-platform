"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, AlertTriangle } from "lucide-react";
import { CareerXLogo, Card } from "@/components/ui/primitives";
import { ThemeToggleButton } from "@/components/providers/app-providers";
import { getPasswordStrength } from "@/lib/utils";

function ResetPasswordInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);
  const [done, setDone] = useState(false);

  const strength = getPasswordStrength(password);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "EXPIRED_TOKEN" || data.code === "INVALID_TOKEN") {
          setExpired(true);
        }
        setError(data.error || "Could not reset password.");
      } else {
        setDone(true);
      }
    } catch {
      setError("Network error resetting password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md p-7 sm:p-8">
      <h1 className="text-xl font-semibold tracking-tight">Choose a new password</h1>
      <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
        Your new password will replace your old credentials and sign out stale sessions.
      </p>

      {!token && !done && (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-300 space-y-2">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4" /> Missing Reset Token
          </div>
          <p>This link does not include a recovery token. Request a fresh one below.</p>
          <Link href="/forgot-password" className="inline-block font-semibold underline">
            Request new recovery link →
          </Link>
        </div>
      )}

      {done ? (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-500/10 p-5 text-center space-y-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
            Password Updated Successfully
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            You can now sign in with your new password.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl bg-zinc-900 dark:bg-white px-5 py-2.5 text-xs font-medium text-white dark:text-zinc-900"
          >
            Proceed to Sign In
          </Link>
        </div>
      ) : (
        token && (
          <form onSubmit={handleReset} className="mt-5 space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 space-y-1.5">
                <p>{error}</p>
                {expired && (
                  <Link href="/forgot-password" className="font-semibold underline block">
                    Generate a fresh recovery token →
                  </Link>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium mb-1.5">New password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
              {password && (
                <p className="mt-1 text-[11px] text-zinc-500">
                  Password strength: <strong>{strength.label}</strong>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">Confirm new password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 dark:bg-white py-2.5 text-sm font-medium text-white dark:text-zinc-900"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Update password"}
            </button>
          </form>
        )
      )}
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#09090B]">
      <header className="flex items-center justify-between px-6 py-4 max-w-7xl w-full mx-auto">
        <CareerXLogo href="/" />
        <ThemeToggleButton compact />
      </header>
      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <Suspense fallback={<div className="text-xs text-zinc-500">Loading...</div>}>
          <ResetPasswordInner />
        </Suspense>
      </div>
    </div>
  );
}
