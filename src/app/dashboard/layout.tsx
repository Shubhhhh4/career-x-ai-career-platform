import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { eq, and, count } from "drizzle-orm";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const [{ value: unread }] = await db
    .select({ value: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, user.id), eq(notifications.isRead, false)));

  return (
    <DashboardShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        targetRole: user.profile?.targetRole || "Full-Stack Software Engineer",
        avatarUrl: user.profile?.avatarUrl || "",
        preferredTheme: user.preferences?.theme || "light",
      }}
      initialUnread={Number(unread)}
    >
      {children}
    </DashboardShell>
  );
}
