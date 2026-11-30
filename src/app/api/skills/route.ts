import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureCatalogSeeded } from "@/lib/ensure-seed";
import { db } from "@/db";
import {
  userSkills,
  skills,
  careerRoles,
  careerSkills,
  profiles,
  roadmaps,
  roadmapItems,
  notifications,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { proficiencyToScore } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureCatalogSeeded();
  const url = new URL(req.url);
  const requestedRoleSlug =
    url.searchParams.get("roleSlug") ||
    user.profile?.targetRoleSlug ||
    "full-stack-software-engineer";

  const [uSkills, catalogSkills, roles] = await Promise.all([
    db.select().from(userSkills).where(eq(userSkills.userId, user.id)),
    db.select().from(skills),
    db.select().from(careerRoles),
  ]);

  const targetRole =
    roles.find((r) => r.slug === requestedRoleSlug) || roles[0];

  const roleReqs = targetRole
    ? await db
        .select()
        .from(careerSkills)
        .where(eq(careerSkills.careerRoleId, targetRole.id))
    : [];

  const userMap = new Map<string, (typeof uSkills)[number]>();
  for (const us of uSkills) {
    userMap.set(us.skillName.toLowerCase(), us);
  }

  const gapAnalysis = roleReqs.map((reqSkill) => {
    const found = userMap.get(reqSkill.skillName.toLowerCase());
    const userScore = found?.score ?? 0;
    const status =
      userScore >= reqSkill.targetLevel - 10
        ? "mastered"
        : userScore > 0
          ? "partial"
          : "missing";

    const priority =
      status === "missing" && reqSkill.importance === "required"
        ? "High"
        : status === "partial" && reqSkill.importance === "required"
          ? "Medium"
          : "Low";

    return {
      id: reqSkill.id,
      skillName: reqSkill.skillName,
      category: reqSkill.category,
      importance: reqSkill.importance,
      targetLevel: reqSkill.targetLevel,
      userScore,
      userProficiency: found?.proficiency || "none",
      status,
      priority,
      learningHours: reqSkill.learningHours,
      recommendedResource: reqSkill.recommendedResource,
    };
  });

  return NextResponse.json({
    userSkills: uSkills,
    catalogSkills,
    availableRoles: roles.map((r) => ({ id: r.id, slug: r.slug, title: r.title, category: r.category })),
    selectedRole: targetRole,
    gapAnalysis,
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    // Action: Add missing/partial skills directly to user's Roadmap
    if (body.action === "add_gaps_to_roadmap") {
      const roleSlug = String(body.roleSlug || user.profile?.targetRoleSlug || "full-stack-software-engineer");
      const missingSkills: { skillName: string; learningHours: number; recommendedResource: string }[] =
        Array.isArray(body.skills) ? body.skills : [];

      if (missingSkills.length === 0) {
        return NextResponse.json({ error: "No skill gaps selected to add." }, { status: 400 });
      }

      const [role] = await db.select().from(careerRoles).where(eq(careerRoles.slug, roleSlug)).limit(1);
      const existingRoadmaps = await db.select().from(roadmaps).where(eq(roadmaps.userId, user.id));

      let activeRoadmap = existingRoadmaps[0];
      if (!activeRoadmap) {
        const [created] = await db
          .insert(roadmaps)
          .values({
            userId: user.id,
            title: `${role?.title || "Career"} Skill-Gap Roadmap`,
            targetRole: role?.title || "Target Role",
            targetRoleSlug: roleSlug,
            status: "active",
            progressPercent: 0,
            estimatedWeeks: 10,
          })
          .returning();
        activeRoadmap = created;
      }

      const currentItems = await db
        .select()
        .from(roadmapItems)
        .where(eq(roadmapItems.roadmapId, activeRoadmap.id));

      const existingTitles = new Set(currentItems.map((i) => i.skillTag.toLowerCase()));
      let addedCount = 0;
      let order = currentItems.length + 1;

      for (const gap of missingSkills) {
        if (existingTitles.has(gap.skillName.toLowerCase())) continue;
        await db.insert(roadmapItems).values({
          roadmapId: activeRoadmap.id,
          userId: user.id,
          phase: "Core Skills",
          title: `Close Skill Gap: ${gap.skillName}`,
          description: `Build hands-on proficiency in ${gap.skillName} and integrate it into a portfolio mini-feature.`,
          skillTag: gap.skillName,
          resourceUrl: gap.recommendedResource || "",
          estimatedHours: Number(gap.learningHours || 16),
          sortOrder: order++,
          completed: false,
        });
        addedCount++;
      }

      // Recalculate progress
      const refreshed = await db
        .select()
        .from(roadmapItems)
        .where(eq(roadmapItems.roadmapId, activeRoadmap.id));
      const completedCount = refreshed.filter((r) => r.completed).length;
      const pct = refreshed.length > 0 ? Math.round((completedCount / refreshed.length) * 100) : 0;
      await db
        .update(roadmaps)
        .set({ progressPercent: pct, updatedAt: new Date() })
        .where(eq(roadmaps.id, activeRoadmap.id));

      if (addedCount > 0) {
        await db.insert(notifications).values({
          userId: user.id,
          type: "roadmap",
          title: `Added ${addedCount} Skill Gap(s) to Your Roadmap`,
          message: `Your roadmap now tracks ${missingSkills.map((m) => m.skillName).slice(0, 3).join(", ")}.`,
          link: "/dashboard/roadmap",
        });
      }

      return NextResponse.json({ ok: true, addedCount, roadmapId: activeRoadmap.id });
    }

    // Action: Update target career role
    if (body.action === "set_target_role") {
      const slug = String(body.roleSlug || "");
      const [role] = await db.select().from(careerRoles).where(eq(careerRoles.slug, slug)).limit(1);
      if (!role) {
        return NextResponse.json({ error: "Career role not found." }, { status: 404 });
      }
      await db
        .update(profiles)
        .set({
          targetRole: role.title,
          targetRoleSlug: role.slug,
          updatedAt: new Date(),
        })
        .where(eq(profiles.userId, user.id));
      return NextResponse.json({ ok: true, targetRole: role.title, targetRoleSlug: role.slug });
    }

    // Default Action: Add or update a user skill
    const skillName = String(body.skillName || "").trim();
    const category = String(body.category || "technical");
    const proficiency = String(body.proficiency || "intermediate");

    if (!skillName) {
      return NextResponse.json({ error: "Skill name is required." }, { status: 400 });
    }

    const existing = await db
      .select()
      .from(userSkills)
      .where(eq(userSkills.userId, user.id));
    const dup = existing.find((s) => s.skillName.toLowerCase() === skillName.toLowerCase());

    const score = body.score ? Number(body.score) : proficiencyToScore(proficiency);

    if (dup) {
      const [updated] = await db
        .update(userSkills)
        .set({ category, proficiency, score, updatedAt: new Date() })
        .where(eq(userSkills.id, dup.id))
        .returning();
      return NextResponse.json({ ok: true, skill: updated });
    }

    const [created] = await db
      .insert(userSkills)
      .values({
        userId: user.id,
        skillName,
        category,
        proficiency,
        score,
      })
      .returning();

    return NextResponse.json({ ok: true, skill: created });
  } catch (err) {
    console.error("Skills POST error:", err);
    return NextResponse.json({ error: "Failed to update skills." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const id = Number(url.searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "Skill ID required." }, { status: 400 });
  }

  await db
    .delete(userSkills)
    .where(and(eq(userSkills.id, id), eq(userSkills.userId, user.id)));

  return NextResponse.json({ ok: true });
}
