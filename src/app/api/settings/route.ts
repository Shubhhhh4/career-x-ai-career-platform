import { NextResponse } from "next/server";
import {
  getCurrentUser,
  hashPassword,
  verifyPassword,
  destroyCurrentSession,
} from "@/lib/auth";
import { db } from "@/db";
import { users, userPreferences, sessions } from "@/db/schema";
import { eq, and, ne, gt } from "drizzle-orm";
import { getPasswordStrength } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const activeSessions = await db
    .select({
      id: sessions.id,
      userAgent: sessions.userAgent,
      rememberMe: sessions.rememberMe,
      createdAt: sessions.createdAt,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .where(and(eq(sessions.userId, user.id), gt(sessions.expiresAt, new Date())));

  return NextResponse.json({
    user,
    preferences: user.preferences,
    sessions: activeSessions.map((s) => ({
      ...s,
      isCurrent: s.id === user.sessionId,
    })),
  });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    // Update account name / email
    if (body.section === "account") {
      const name = String(body.name || user.name).trim();
      const email = String(body.email || user.email).trim().toLowerCase();
      if (email !== user.email) {
        const dup = await db.select().from(users).where(eq(users.email, email)).limit(1);
        if (dup.length > 0) {
          return NextResponse.json({ error: "That email is already in use." }, { status: 409 });
        }
      }
      await db
        .update(users)
        .set({ name, email, updatedAt: new Date() })
        .where(eq(users.id, user.id));
      return NextResponse.json({ ok: true });
    }

    // Change password
    if (body.section === "password") {
      const currentPassword = String(body.currentPassword || "");
      const newPassword = String(body.newPassword || "");

      const [dbUser] = await db.select().from(users).where(eq(users.id, user.id));
      const valid = await verifyPassword(currentPassword, dbUser.passwordHash);
      if (!valid) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
      }

      const strength = getPasswordStrength(newPassword);
      if (strength.score < 2 || newPassword.length < 8) {
        return NextResponse.json(
          { error: "New password must be at least 8 characters with stronger complexity." },
          { status: 400 }
        );
      }

      const nextHash = await hashPassword(newPassword);
      await db
        .update(users)
        .set({ passwordHash: nextHash, updatedAt: new Date() })
        .where(eq(users.id, user.id));
      return NextResponse.json({ ok: true });
    }

    // Revoke other sessions
    if (body.section === "revoke_sessions") {
      await db
        .delete(sessions)
        .where(and(eq(sessions.userId, user.id), ne(sessions.id, user.sessionId)));
      return NextResponse.json({ ok: true });
    }

    // Preferences (theme, privacy, notifications)
    const prefPatch: Record<string, unknown> = { updatedAt: new Date() };
    const keys = [
      "theme",
      "profileVisibility",
      "resumePrivacy",
      "aiContextEnabled",
      "emailNotifications",
      "careerUpdates",
      "applicationReminders",
      "roadmapReminders",
    ] as const;

    for (const k of keys) {
      if (body[k] !== undefined) {
        prefPatch[k] = body[k];
      }
    }

    await db
      .update(userPreferences)
      .set(prefPatch)
      .where(eq(userPreferences.userId, user.id));

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to update settings." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const confirmText = url.searchParams.get("confirm");
  if (confirmText !== "DELETE") {
    return NextResponse.json(
      { error: "Please type DELETE to confirm permanent account removal." },
      { status: 400 }
    );
  }

  await destroyCurrentSession();
  await db.delete(users).where(eq(users.id, user.id));
  return NextResponse.json({ ok: true });
}
