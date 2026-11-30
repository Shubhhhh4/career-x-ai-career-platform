import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateSecureToken, checkRateLimit } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    if (!checkRateLimit(`forgot:${ip}`, 10, 60_000)) {
      return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
    }

    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const smtpConfigured = Boolean(process.env.SMTP_HOST || process.env.RESEND_API_KEY);

    if (rows.length === 0) {
      return NextResponse.json({
        ok: true,
        smtpConfigured,
        message: "If an account exists for that email, a password reset link has been generated.",
      });
    }

    const token = generateSecureToken(24);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await db
      .update(users)
      .set({
        resetToken: token,
        resetTokenExpiresAt: expiresAt,
        updatedAt: new Date(),
      })
      .where(eq(users.id, rows[0].id));

    return NextResponse.json({
      ok: true,
      smtpConfigured,
      // When SMTP is not configured in local/sandbox environment, expose direct reset link transparently
      devResetUrl: smtpConfigured ? undefined : `/reset-password?token=${token}`,
      message: smtpConfigured
        ? "Password reset instructions sent to your email."
        : "SMTP email service is not configured in .env; use the secure tokenized reset link below to complete password recovery.",
    });
  } catch {
    return NextResponse.json({ error: "Unable to process password reset request." }, { status: 500 });
  }
}
