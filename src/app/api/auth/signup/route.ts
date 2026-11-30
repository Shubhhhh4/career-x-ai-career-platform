import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, profiles, userPreferences, notifications } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  hashPassword,
  generateSecureToken,
  createUserSession,
  checkRateLimit,
} from "@/lib/auth";
import { ensureCatalogSeeded } from "@/lib/ensure-seed";
import { getPasswordStrength } from "@/lib/utils";

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    if (!checkRateLimit(`signup:${ip}`, 15, 60_000)) {
      return NextResponse.json(
        { error: "Too many signup attempts. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    await ensureCatalogSeeded();
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const confirmPassword = String(body.confirmPassword || "");
    const termsAccepted = Boolean(body.termsAccepted);

    if (name.length < 2) {
      return NextResponse.json({ error: "Please enter your full name (at least 2 characters)." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (password !== confirmPassword) {
      return NextResponse.json({ error: "Passwords do not match." }, { status: 400 });
    }
    const strength = getPasswordStrength(password);
    if (strength.score < 2 || password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters and include mixed case, numbers, or symbols." },
        { status: 400 }
      );
    }
    if (!termsAccepted) {
      return NextResponse.json({ error: "You must accept the Terms of Service and Privacy Policy." }, { status: 400 });
    }

    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ error: "An account with this email already exists. Please sign in." }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const verificationToken = generateSecureToken(24);
    const smtpConfigured = Boolean(process.env.SMTP_HOST || process.env.RESEND_API_KEY);

    const [createdUser] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash,
        emailVerified: !smtpConfigured,
        verificationToken,
        onboardingCompleted: false,
        onboardingStep: 1,
      })
      .returning();

    await db.insert(profiles).values({
      userId: createdUser.id,
      currentStatus: "student",
      targetRole: "Full-Stack Software Engineer",
      targetRoleSlug: "full-stack-software-engineer",
    });

    await db.insert(userPreferences).values({
      userId: createdUser.id,
      theme: "light",
    });

    await db.insert(notifications).values({
      userId: createdUser.id,
      type: "account",
      title: "Welcome to Career X",
      message: "Complete your quick career setup to unlock personalized skill-gap analysis and your AI career roadmap.",
      link: "/onboarding",
    });

    await createUserSession(createdUser.id, false);

    return NextResponse.json({
      ok: true,
      user: {
        id: createdUser.id,
        name: createdUser.name,
        email: createdUser.email,
        emailVerified: createdUser.emailVerified,
        onboardingCompleted: false,
      },
      smtpConfigured,
      verificationUrl: `/verify-email?token=${verificationToken}`,
    });
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json({ error: "Unable to create account right now." }, { status: 500 });
  }
}
