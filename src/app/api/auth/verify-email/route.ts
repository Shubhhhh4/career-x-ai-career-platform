import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser, generateSecureToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (body.resend === true) {
      const currentUser = await getCurrentUser();
      if (!currentUser) {
        return NextResponse.json({ error: "Sign in required to resend verification." }, { status: 401 });
      }
      const token = generateSecureToken(24);
      await db
        .update(users)
        .set({ verificationToken: token, updatedAt: new Date() })
        .where(eq(users.id, currentUser.id));

      const smtpConfigured = Boolean(process.env.SMTP_HOST || process.env.RESEND_API_KEY);
      return NextResponse.json({
        ok: true,
        smtpConfigured,
        verificationUrl: smtpConfigured ? undefined : `/verify-email?token=${token}`,
        message: smtpConfigured
          ? "Verification email sent."
          : "SMTP is not configured in .env; click the direct verification token link below to verify your email.",
      });
    }

    const token = String(body.token || "").trim();
    if (!token) {
      return NextResponse.json({ error: "Verification token is required." }, { status: 400 });
    }

    const rows = await db.select().from(users).where(eq(users.verificationToken, token)).limit(1);
    if (rows.length === 0) {
      return NextResponse.json({ error: "Invalid or already verified token." }, { status: 400 });
    }

    await db
      .update(users)
      .set({
        emailVerified: true,
        verificationToken: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, rows[0].id));

    return NextResponse.json({ ok: true, email: rows[0].email });
  } catch {
    return NextResponse.json({ error: "Unable to verify email." }, { status: 500 });
  }
}
