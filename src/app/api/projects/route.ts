import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureCatalogSeeded } from "@/lib/ensure-seed";
import { db } from "@/db";
import {
  projects,
  savedProjects,
  roadmaps,
  roadmapItems,
  notifications,
} from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  await ensureCatalogSeeded();
  const user = await getCurrentUser();
  const url = new URL(req.url);
  const domain = url.searchParams.get("domain") || "All";
  const difficulty = url.searchParams.get("difficulty") || "All";

  const [allProjects, saved] = await Promise.all([
    db.select().from(projects),
    user
      ? db.select().from(savedProjects).where(eq(savedProjects.userId, user.id))
      : Promise.resolve([]),
  ]);

  const savedByProjId = new Map(saved.map((s) => [s.projectId, s]));

  let list = allProjects.map((p) => {
    const record = savedByProjId.get(p.id);
    return {
      ...p,
      isSaved: Boolean(record),
      trackingStatus: record?.status || null,
      completedMilestones: record?.completedMilestones || [],
    };
  });

  if (domain !== "All") {
    list = list.filter((p) => p.domain.toLowerCase() === domain.toLowerCase());
  }
  if (difficulty !== "All") {
    list = list.filter((p) => p.difficulty.toLowerCase() === difficulty.toLowerCase());
  }

  return NextResponse.json({
    projects: list,
    targetRole: user?.profile?.targetRole || "Full-Stack Software Engineer",
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    if (body.action === "add_to_roadmap") {
      const projectId = Number(body.projectId);
      const [proj] = await db.select().from(projects).where(eq(projects.id, projectId));
      if (!proj) {
        return NextResponse.json({ error: "Project not found." }, { status: 404 });
      }

      const existingRoadmaps = await db
        .select()
        .from(roadmaps)
        .where(eq(roadmaps.userId, user.id));
      let activeRoadmap = existingRoadmaps[0];

      if (!activeRoadmap) {
        const [created] = await db
          .insert(roadmaps)
          .values({
            userId: user.id,
            title: `${user.profile?.targetRole || "Career"} Roadmap`,
            targetRole: user.profile?.targetRole || "Full-Stack Software Engineer",
            targetRoleSlug: user.profile?.targetRoleSlug || "full-stack-software-engineer",
            status: "active",
            progressPercent: 0,
            estimatedWeeks: 8,
          })
          .returning();
        activeRoadmap = created;
      }

      const currentItems = await db
        .select()
        .from(roadmapItems)
        .where(eq(roadmapItems.roadmapId, activeRoadmap.id));

      await db.insert(roadmapItems).values({
        roadmapId: activeRoadmap.id,
        userId: user.id,
        phase: "Applied Projects",
        title: `Build Portfolio Project: ${proj.title}`,
        description: proj.summary,
        skillTag: proj.skillsCovered[0] || proj.domain,
        resourceUrl: "/dashboard/projects",
        estimatedHours: proj.estimatedHours,
        sortOrder: currentItems.length + 1,
        completed: false,
      });

      await db.insert(notifications).values({
        userId: user.id,
        type: "roadmap",
        title: `Project Added to Roadmap`,
        message: `"${proj.title}" is now scheduled under Applied Projects in My Roadmap.`,
        link: "/dashboard/roadmap",
      });

      return NextResponse.json({ ok: true, roadmapId: activeRoadmap.id });
    }

    return NextResponse.json({ error: "Invalid project action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Failed to add project to roadmap." }, { status: 500 });
  }
}
