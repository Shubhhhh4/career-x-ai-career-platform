import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureCatalogSeeded } from "@/lib/ensure-seed";
import { db } from "@/db";
import {
  careerRoles,
  careerSkills,
  userSkills,
  jobs,
  projects,
  savedCareersResources,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { calculateSkillMatch } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  await ensureCatalogSeeded();
  const { slug } = await context.params;
  const user = await getCurrentUser();

  const [role] = await db
    .select()
    .from(careerRoles)
    .where(eq(careerRoles.slug, slug))
    .limit(1);

  if (!role) {
    return NextResponse.json({ error: "Career role not found." }, { status: 404 });
  }

  const [roleSkills, uSkills, allJobs, allProjects, savedRows] = await Promise.all([
    db.select().from(careerSkills).where(eq(careerSkills.careerRoleId, role.id)),
    user ? db.select().from(userSkills).where(eq(userSkills.userId, user.id)) : Promise.resolve([]),
    db.select().from(jobs),
    db.select().from(projects),
    user
      ? db
          .select()
          .from(savedCareersResources)
          .where(and(eq(savedCareersResources.userId, user.id)))
      : Promise.resolve([]),
  ]);

  const userSkillMap = new Map<string, number>();
  for (const s of uSkills) {
    userSkillMap.set(s.skillName.toLowerCase(), s.score);
  }

  const required = roleSkills.filter((s) => s.importance === "required");
  const niceToHave = roleSkills.filter((s) => s.importance !== "required");

  const match = calculateSkillMatch(
    userSkillMap,
    required.map((r) => r.skillName),
    niceToHave.map((n) => n.skillName)
  );

  const skillGapDetails = roleSkills.map((rs) => {
    const userScore = userSkillMap.get(rs.skillName.toLowerCase()) ?? 0;
    const status =
      userScore >= rs.targetLevel - 10
        ? "mastered"
        : userScore > 0
          ? "partial"
          : "missing";
    return {
      ...rs,
      userScore,
      status,
    };
  });

  const reqSet = new Set(required.map((r) => r.skillName.toLowerCase()));
  const alignedJobs = allJobs
    .filter((j) =>
      j.requiredSkills.some((sk) => reqSet.has(sk.toLowerCase())) ||
      j.title.toLowerCase().includes(role.title.split(" ")[0].toLowerCase())
    )
    .slice(0, 4);

  const alignedProjects = allProjects
    .filter(
      (p) =>
        p.targetRoles.includes(role.title) ||
        p.skillsCovered.some((sk) => reqSet.has(sk.toLowerCase()))
    )
    .slice(0, 3);

  const isSaved = savedRows.some(
    (s) => s.itemType === "career" && s.careerRoleId === role.id
  );
  const savedResourceUrls = savedRows
    .filter((s) => s.itemType === "resource")
    .map((s) => s.url);

  return NextResponse.json({
    career: role,
    requiredSkills: required,
    niceToHaveSkills: niceToHave,
    matchScore: user ? match.matchScore : null,
    skillGapDetails,
    alignedJobs,
    alignedProjects,
    isSaved,
    savedResourceUrls,
  });
}
