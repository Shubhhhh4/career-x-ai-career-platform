import { NextResponse } from "next/server";
import { getCurrentUser, isGoogleAuthConfigured } from "@/lib/auth";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { eq, and, count } from "drizzle-orm";
import { getActiveAIProviderLabel } from "@/lib/ai-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  const aiProvider = getActiveAIProviderLabel();
  const googleConfigured = isGoogleAuthConfigured();

  if (!user) {
    return NextResponse.json({
      authenticated: false,
      user: null,
      googleConfigured,
      aiProvider,
    });
  }

  const [{ value: unreadCount }] = await db
    .select({ value: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, user.id), eq(notifications.isRead, false)));

  return NextResponse.json({
    authenticated: true,
    user,
    unreadCount: Number(unreadCount),
    googleConfigured,
    aiProvider,
  });
}
