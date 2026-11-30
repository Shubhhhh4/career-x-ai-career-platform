import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { verifyPassword, createUserSession, checkRateLimit } from "@/lib/auth";
import { ensureCatalogSeeded, ensureDemoStudentAccount } from "@/lib/ensure-seed";

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    if (!checkRateLimit(`login:${ip}`, 20, 60_000)) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    await ensureCatalogSeeded();
    const body = await req.json();

    if (body.demo === true) {
      const demoUser = await ensureDemoStudentAccount();
      await createUserSession(demoUser.id, true);
      return NextResponse.json({
        ok: true,
        user: {
          id: demoUser.id,
          name: demoUser.name,
          email: demoUser.email,
          onboardingCompleted: demoUser.onboardingCompleted,
        },
        redirectTo: "/dashboard",
      });
    }

    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const rememberMe = Boolean(body.rememberMe);

    if (!email || !password) {
      return NextResponse.json({ error: "Please enter both your email and password." }, { status: 400 });
    }

    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (rows.length === 0) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const user = rows[0];
    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await createUserSession(user.id, rememberMe);

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        onboardingCompleted: user.onboardingCompleted,
      },
      redirectTo: user.onboardingCompleted ? "/dashboard" : "/onboarding",
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
