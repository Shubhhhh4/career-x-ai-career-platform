import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import {
  savedJobs,
  savedProjects,
  savedCareersResources,
  jobs,
  projects,
  careerRoles,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [sJobs, sProjs, sCarRes, allJobs, allProjs, allRoles] = await Promise.all([
    db.select().from(savedJobs).where(eq(savedJobs.userId, user.id)),
    db.select().from(savedProjects).where(eq(savedProjects.userId, user.id)),
    db.select().from(savedCareersResources).where(eq(savedCareersResources.userId, user.id)),
    db.select().from(jobs),
    db.select().from(projects),
    db.select().from(careerRoles),
  ]);

  const jobMap = new Map(allJobs.map((j) => [j.id, j]));
  const projMap = new Map(allProjs.map((p) => [p.id, p]));
  const roleMap = new Map(allRoles.map((r) => [r.id, r]));

  return NextResponse.json({
    careers: sCarRes
      .filter((i) => i.itemType === "career")
      .map((i) => ({
        savedId: i.id,
        createdAt: i.createdAt,
        career: i.careerRoleId ? roleMap.get(i.careerRoleId) || null : null,
        title: i.title,
        subtitle: i.subtitle,
        url: i.url,
      })),
    jobs: sJobs
      .map((s) => ({
        savedId: s.id,
        createdAt: s.createdAt,
        job: jobMap.get(s.jobId) || null,
      }))
      .filter((x) => x.job !== null),
    projects: sProjs
      .map((s) => ({
        savedId: s.id,
        status: s.status,
        completedMilestones: s.completedMilestones,
        createdAt: s.createdAt,
        project: projMap.get(s.projectId) || null,
      }))
      .filter((x) => x.project !== null),
    resources: sCarRes.filter((i) => i.itemType === "resource"),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const type = String(body.type || ""); // job | project | career | resource

    if (type === "job") {
      const jobId = Number(body.jobId);
      const existing = await db
        .select()
        .from(savedJobs)
        .where(and(eq(savedJobs.userId, user.id), eq(savedJobs.jobId, jobId)));

      if (existing.length > 0) {
        await db.delete(savedJobs).where(eq(savedJobs.id, existing[0].id));
        return NextResponse.json({ ok: true, saved: false });
      }
      await db.insert(savedJobs).values({ userId: user.id, jobId });
      return NextResponse.json({ ok: true, saved: true });
    }

    if (type === "project") {
      const projectId = Number(body.projectId);
      const existing = await db
        .select()
        .from(savedProjects)
        .where(and(eq(savedProjects.userId, user.id), eq(savedProjects.projectId, projectId)));

      if (body.status || body.completedMilestones !== undefined) {
        if (existing.length > 0) {
          await db
            .update(savedProjects)
            .set({
              status: body.status ? String(body.status) : existing[0].status,
              completedMilestones: Array.isArray(body.completedMilestones)
                ? body.completedMilestones
                : existing[0].completedMilestones,
              updatedAt: new Date(),
            })
            .where(eq(savedProjects.id, existing[0].id));
        } else {
          await db.insert(savedProjects).values({
            userId: user.id,
            projectId,
            status: String(body.status || "in_progress"),
            completedMilestones: Array.isArray(body.completedMilestones)
              ? body.completedMilestones
              : [],
          });
        }
        return NextResponse.json({ ok: true, saved: true });
      }

      if (existing.length > 0) {
        await db.delete(savedProjects).where(eq(savedProjects.id, existing[0].id));
        return NextResponse.json({ ok: true, saved: false });
      }
      await db.insert(savedProjects).values({ userId: user.id, projectId, status: "saved" });
      return NextResponse.json({ ok: true, saved: true });
    }

    if (type === "career") {
      const careerRoleId = Number(body.careerRoleId);
      const existing = await db
        .select()
        .from(savedCareersResources)
        .where(
          and(
            eq(savedCareersResources.userId, user.id),
            eq(savedCareersResources.itemType, "career"),
            eq(savedCareersResources.careerRoleId, careerRoleId)
          )
        );
      if (existing.length > 0) {
        await db
          .delete(savedCareersResources)
          .where(eq(savedCareersResources.id, existing[0].id));
        return NextResponse.json({ ok: true, saved: false });
      }
      await db.insert(savedCareersResources).values({
        userId: user.id,
        itemType: "career",
        careerRoleId,
        title: String(body.title || "Career Role"),
        subtitle: String(body.subtitle || ""),
        url: String(body.url || ""),
        category: String(body.category || ""),
      });
      return NextResponse.json({ ok: true, saved: true });
    }

    if (type === "resource") {
      const resUrl = String(body.url || "");
      const existing = await db
        .select()
        .from(savedCareersResources)
        .where(
          and(
            eq(savedCareersResources.userId, user.id),
            eq(savedCareersResources.itemType, "resource"),
            eq(savedCareersResources.url, resUrl)
          )
        );
      if (existing.length > 0) {
        await db
          .delete(savedCareersResources)
          .where(eq(savedCareersResources.id, existing[0].id));
        return NextResponse.json({ ok: true, saved: false });
      }
      await db.insert(savedCareersResources).values({
        userId: user.id,
        itemType: "resource",
        title: String(body.title || "Learning Resource"),
        subtitle: String(body.subtitle || ""),
        url: resUrl,
        category: String(body.category || "Guide"),
      });
      return NextResponse.json({ ok: true, saved: true });
    }

    return NextResponse.json({ error: "Unsupported saved item type." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Failed to toggle saved item." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);
  const type = url.searchParams.get("type");
  const savedId = Number(url.searchParams.get("savedId"));

  if (type === "job") {
    await db
      .delete(savedJobs)
      .where(and(eq(savedJobs.id, savedId), eq(savedJobs.userId, user.id)));
  } else if (type === "project") {
    await db
      .delete(savedProjects)
      .where(and(eq(savedProjects.id, savedId), eq(savedProjects.userId, user.id)));
  } else {
    await db
      .delete(savedCareersResources)
      .where(
        and(
          eq(savedCareersResources.id, savedId),
          eq(savedCareersResources.userId, user.id)
        )
      );
  }

  return NextResponse.json({ ok: true });
}
