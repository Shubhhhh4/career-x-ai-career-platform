import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureCatalogSeeded } from "@/lib/ensure-seed";
import { db } from "@/db";
import {
  careerRoles,
  careerSkills,
  userSkills,
  savedCareersResources,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { calculateSkillMatch } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  await ensureCatalogSeeded();
  const user = await getCurrentUser();
  const url = new URL(req.url);
  const category = url.searchParams.get("category") || "All";
  const search = (url.searchParams.get("q") || "").toLowerCase().trim();

  const [roles, cSkills, uSkills, savedItems] = await Promise.all([
    db.select().from(careerRoles),
    db.select().from(careerSkills),
    user ? db.select().from(userSkills).where(eq(userSkills.userId, user.id)) : Promise.resolve([]),
    user
      ? db
          .select()
          .from(savedCareersResources)
          .where(
            and(
              eq(savedCareersResources.userId, user.id),
              eq(savedCareersResources.itemType, "career")
            )
          )
      : Promise.resolve([]),
  ]);

  const userSkillMap = new Map<string, number>();
  for (const s of uSkills) {
    userSkillMap.set(s.skillName.toLowerCase(), s.score);
  }
  const savedRoleIds = new Set(savedItems.map((s) => s.careerRoleId));

  const skillsByRole = new Map<number, typeof cSkills>();
  for (const cs of cSkills) {
    const arr = skillsByRole.get(cs.careerRoleId) || [];
    arr.push(cs);
    skillsByRole.set(cs.careerRoleId, arr);
  }

  let result = roles.map((role) => {
    const rSkills = skillsByRole.get(role.id) || [];
    const requiredSkills = rSkills
      .filter((s) => s.importance === "required")
      .map((s) => s.skillName);
    const niceToHaveSkills = rSkills
      .filter((s) => s.importance !== "required")
      .map((s) => s.skillName);

    const match = calculateSkillMatch(userSkillMap, requiredSkills, niceToHaveSkills);

    return {
      ...role,
      requiredSkills,
      niceToHaveSkills,
      matchScore: user ? match.matchScore : null,
      matchedSkills: match.matchedSkills,
      missingSkills: match.missingSkills,
      isSaved: savedRoleIds.has(role.id),
    };
  });

  if (category !== "All") {
    result = result.filter((r) => r.category.toLowerCase() === category.toLowerCase());
  }

  if (search) {
    result = result.filter(
      (r) =>
        r.title.toLowerCase().includes(search) ||
        r.summary.toLowerCase().includes(search) ||
        r.industry.toLowerCase().includes(search) ||
        r.requiredSkills.some((s) => s.toLowerCase().includes(search))
    );
  }

  result.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));

  return NextResponse.json({
    careers: result,
    catalogNotice:
      "Salary ranges and 10-year outlook percentages reflect publicly cited U.S. BLS Occupational Outlook benchmarks and marked market estimates.",
  });
}
