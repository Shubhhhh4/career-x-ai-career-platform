import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, sessions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "@/lib/auth";
import { getPasswordStrength } from "@/lib/utils";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const token = String(body.token || "").trim();
    const password = String(body.password || "");
    const confirmPassword = String(body.confirmPassword || "");

    if (!token) {
      return NextResponse.json({ error: "Missing password reset token." }, { status: 400 });
    }
    if (password !== confirmPassword) {
      return NextResponse.json({ error: "Passwords do not match." }, { status: 400 });
    }

    const strength = getPasswordStrength(password);
    if (strength.score < 2 || password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters and include stronger complexity." },
        { status: 400 }
      );
    }

    const rows = await db.select().from(users).where(eq(users.resetToken, token)).limit(1);
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Invalid or already used reset token.", code: "INVALID_TOKEN" },
        { status: 400 }
      );
    }

    const user = rows[0];
    if (!user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) {
      return NextResponse.json(
        { error: "This reset token has expired. Please request a new link.", code: "EXPIRED_TOKEN" },
        { status: 400 }
      );
    }

    const newHash = await hashPassword(password);
    await db
      .update(users)
      .set({
        passwordHash: newHash,
        resetToken: null,
        resetTokenExpiresAt: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    // Invalidate existing sessions for security
    await db.delete(sessions).where(eq(sessions.userId, user.id));

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });
  }
}
