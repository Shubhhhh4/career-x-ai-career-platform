import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureCatalogSeeded } from "@/lib/ensure-seed";
import { db } from "@/db";
import {
  roadmaps,
  roadmapItems,
  careerRoles,
  careerSkills,
  userSkills,
  profiles,
  notifications,
} from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

async function recalculateRoadmapProgress(roadmapId: number) {
  const items = await db
    .select()
    .from(roadmapItems)
    .where(eq(roadmapItems.roadmapId, roadmapId));
  const completedCount = items.filter((i) => i.completed).length;
  const pct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;
  const totalHours = items.filter((i) => !i.completed).reduce((acc, i) => acc + i.estimatedHours, 0);
  const estimatedWeeks = Math.max(1, Math.ceil(totalHours / 8));

  const [updated] = await db
    .update(roadmaps)
    .set({
      progressPercent: pct,
      estimatedWeeks,
      status: pct === 100 && items.length > 0 ? "completed" : undefined,
      updatedAt: new Date(),
    })
    .where(eq(roadmaps.id, roadmapId))
    .returning();

  return { roadmap: updated, items: items.sort((a, b) => a.sortOrder - b.sortOrder) };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureCatalogSeeded();
  const [userRoadmaps, roles] = await Promise.all([
    db.select().from(roadmaps).where(eq(roadmaps.userId, user.id)).orderBy(desc(roadmaps.updatedAt)),
    db.select({ slug: careerRoles.slug, title: careerRoles.title, timelineMonths: careerRoles.timelineMonths }).from(careerRoles),
  ]);

  const active = userRoadmaps[0] || null;
  let items: (typeof roadmapItems.$inferSelect)[] = [];
  if (active) {
    items = await db
      .select()
      .from(roadmapItems)
      .where(eq(roadmapItems.roadmapId, active.id));
    items.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  return NextResponse.json({
    roadmap: active,
    allRoadmaps: userRoadmaps,
    items,
    availableRoles: roles,
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureCatalogSeeded();
    const body = await req.json();

    // Generate or switch target role roadmap personalized by user's skill gaps
    if (body.action === "generate") {
      const roleSlug = String(
        body.roleSlug || user.profile?.targetRoleSlug || "full-stack-software-engineer"
      );
      const [role] = await db
        .select()
        .from(careerRoles)
        .where(eq(careerRoles.slug, roleSlug))
        .limit(1);

      if (!role) {
        return NextResponse.json({ error: "Career role not found." }, { status: 404 });
      }

      const [rSkills, uSkills] = await Promise.all([
        db.select().from(careerSkills).where(eq(careerSkills.careerRoleId, role.id)),
        db.select().from(userSkills).where(eq(userSkills.userId, user.id)),
      ]);

      const userMap = new Map(uSkills.map((s) => [s.skillName.toLowerCase(), s.score]));

      // Remove previous roadmap if body.replace === true
      if (body.replace) {
        await db.delete(roadmaps).where(eq(roadmaps.userId, user.id));
      }

      const [created] = await db
        .insert(roadmaps)
        .values({
          userId: user.id,
          title: `${role.title} Personalized Roadmap`,
          targetRole: role.title,
          targetRoleSlug: role.slug,
          status: "active",
          progressPercent: 0,
          estimatedWeeks: role.timelineMonths * 4,
        })
        .returning();

      let sortOrder = 1;
      for (const tpl of role.roadmapTemplate) {
        const alreadyStrong = (userMap.get(tpl.skillTag.toLowerCase()) ?? 0) >= 85;
        await db.insert(roadmapItems).values({
          roadmapId: created.id,
          userId: user.id,
          phase: tpl.phase,
          title: tpl.title,
          description: tpl.description,
          skillTag: tpl.skillTag,
          resourceUrl: tpl.resourceUrl,
          estimatedHours: tpl.estimatedHours,
          sortOrder: sortOrder++,
          completed: alreadyStrong,
          completedAt: alreadyStrong ? new Date() : null,
        });
      }

      // Add explicit missing required skills not already in template
      const templateTags = new Set(role.roadmapTemplate.map((t) => t.skillTag.toLowerCase()));
      for (const reqSkill of rSkills.filter((r) => r.importance === "required")) {
        const uScore = userMap.get(reqSkill.skillName.toLowerCase()) ?? 0;
        if (uScore < 65 && !templateTags.has(reqSkill.skillName.toLowerCase())) {
          await db.insert(roadmapItems).values({
            roadmapId: created.id,
            userId: user.id,
            phase: "Core Skills",
            title: `Build Proficiency in ${reqSkill.skillName}`,
            description: `Target gap identified from your skill profile for ${role.title}.`,
            skillTag: reqSkill.skillName,
            resourceUrl: reqSkill.recommendedResource || "",
            estimatedHours: reqSkill.learningHours,
            sortOrder: sortOrder++,
            completed: false,
          });
        }
      }

      await db
        .update(profiles)
        .set({ targetRole: role.title, targetRoleSlug: role.slug, updatedAt: new Date() })
        .where(eq(profiles.userId, user.id));

      const synced = await recalculateRoadmapProgress(created.id);
      return NextResponse.json({ ok: true, ...synced });
    }

    // Add custom task to active roadmap
    const roadmapId = Number(body.roadmapId);
    const title = String(body.title || "").trim();
    if (!roadmapId || !title) {
      return NextResponse.json({ error: "Roadmap ID and task title are required." }, { status: 400 });
    }

    const [owned] = await db
      .select()
      .from(roadmaps)
      .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, user.id)));
    if (!owned) {
      return NextResponse.json({ error: "Roadmap not found." }, { status: 404 });
    }

    const existingItems = await db
      .select()
      .from(roadmapItems)
      .where(eq(roadmapItems.roadmapId, roadmapId));

    await db.insert(roadmapItems).values({
      roadmapId,
      userId: user.id,
      phase: String(body.phase || "Core Skills"),
      title,
      description: String(body.description || ""),
      skillTag: String(body.skillTag || "General"),
      resourceUrl: String(body.resourceUrl || ""),
      estimatedHours: Number(body.estimatedHours || 10),
      sortOrder: existingItems.length + 1,
      completed: false,
    });

    const synced = await recalculateRoadmapProgress(roadmapId);
    return NextResponse.json({ ok: true, ...synced });
  } catch (err) {
    console.error("Roadmap POST error:", err);
    return NextResponse.json({ error: "Failed to update roadmap." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    // Pause / resume / restart roadmap status
    if (body.roadmapStatus && body.roadmapId) {
      const rId = Number(body.roadmapId);
      if (body.roadmapStatus === "restart") {
        await db
          .update(roadmapItems)
          .set({ completed: false, completedAt: null })
          .where(and(eq(roadmapItems.roadmapId, rId), eq(roadmapItems.userId, user.id)));
        await db
          .update(roadmaps)
          .set({ status: "active", progressPercent: 0, updatedAt: new Date() })
          .where(and(eq(roadmaps.id, rId), eq(roadmaps.userId, user.id)));
      } else {
        await db
          .update(roadmaps)
          .set({ status: String(body.roadmapStatus), updatedAt: new Date() })
          .where(and(eq(roadmaps.id, rId), eq(roadmaps.userId, user.id)));
      }
      const synced = await recalculateRoadmapProgress(rId);
      return NextResponse.json({ ok: true, ...synced });
    }

    // Update or toggle individual roadmap item
    const itemId = Number(body.itemId);
    const [item] = await db
      .select()
      .from(roadmapItems)
      .where(and(eq(roadmapItems.id, itemId), eq(roadmapItems.userId, user.id)));

    if (!item) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    const patch: Record<string, unknown> = {};
    if (body.completed !== undefined) {
      patch.completed = Boolean(body.completed);
      patch.completedAt = body.completed ? new Date() : null;
    }
    if (body.title !== undefined) patch.title = String(body.title);
    if (body.description !== undefined) patch.description = String(body.description);
    if (body.phase !== undefined) patch.phase = String(body.phase);
    if (body.estimatedHours !== undefined) patch.estimatedHours = Number(body.estimatedHours);
    if (body.skillTag !== undefined) patch.skillTag = String(body.skillTag);

    await db.update(roadmapItems).set(patch).where(eq(roadmapItems.id, item.id));

    if (body.completed === true && !item.completed) {
      await db.insert(notifications).values({
        userId: user.id,
        type: "roadmap",
        title: "Roadmap Milestone Completed",
        message: `You completed "${item.title}". Keep building momentum!`,
        link: "/dashboard/roadmap",
      });
    }

    const synced = await recalculateRoadmapProgress(item.roadmapId);
    return NextResponse.json({ ok: true, ...synced });
  } catch {
    return NextResponse.json({ error: "Failed to update roadmap task." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const itemId = Number(url.searchParams.get("itemId"));
  if (!itemId) {
    return NextResponse.json({ error: "Item ID required." }, { status: 400 });
  }

  const [item] = await db
    .select()
    .from(roadmapItems)
    .where(and(eq(roadmapItems.id, itemId), eq(roadmapItems.userId, user.id)));

  if (!item) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  await db.delete(roadmapItems).where(eq(roadmapItems.id, itemId));
  const synced = await recalculateRoadmapProgress(item.roadmapId);
  return NextResponse.json({ ok: true, ...synced });
}
