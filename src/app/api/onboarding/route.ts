import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import {
  users,
  profiles,
  education,
  userSkills,
  careerRoles,
  roadmaps,
  roadmapItems,
  notifications,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { proficiencyToScore, slugify } from "@/lib/utils";
import { ensureCatalogSeeded } from "@/lib/ensure-seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureCatalogSeeded();
  const eduRows = await db.select().from(education).where(eq(education.userId, user.id));
  const skillRows = await db.select().from(userSkills).where(eq(userSkills.userId, user.id));
  const roles = await db
    .select({
      slug: careerRoles.slug,
      title: careerRoles.title,
      category: careerRoles.category,
    })
    .from(careerRoles);

  return NextResponse.json({
    user,
    education: eduRows[0] || null,
    skills: skillRows,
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
    const step = Number(body.step || 1);
    const complete = Boolean(body.complete);

    // Update user name & onboardingStep
    const updatedName = body.name ? String(body.name).trim() : user.name;
    await db
      .update(users)
      .set({
        name: updatedName || user.name,
        onboardingStep: Math.max(user.onboardingStep, step),
        onboardingCompleted: complete ? true : user.onboardingCompleted,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    // Upsert profile fields passed in payload
    const profilePatch: Record<string, unknown> = { updatedAt: new Date() };
    if (body.location !== undefined) profilePatch.location = String(body.location);
    if (body.avatarUrl !== undefined) profilePatch.avatarUrl = String(body.avatarUrl);
    if (body.bio !== undefined) profilePatch.bio = String(body.bio);
    if (body.currentStatus !== undefined) profilePatch.currentStatus = String(body.currentStatus);
    if (body.targetRole !== undefined) {
      profilePatch.targetRole = String(body.targetRole);
      profilePatch.targetRoleSlug = body.targetRoleSlug
        ? String(body.targetRoleSlug)
        : slugify(String(body.targetRole));
    }
    if (Array.isArray(body.preferredRoles)) profilePatch.preferredRoles = body.preferredRoles;
    if (Array.isArray(body.preferredIndustries)) profilePatch.preferredIndustries = body.preferredIndustries;
    if (Array.isArray(body.interests)) profilePatch.interests = body.interests;
    if (body.careerGoals !== undefined) profilePatch.careerGoals = String(body.careerGoals);
    if (body.learningStyle !== undefined) profilePatch.learningStyle = String(body.learningStyle);
    if (body.graduationYear !== undefined && body.graduationYear !== "") {
      profilePatch.graduationYear = Number(body.graduationYear) || null;
    }

    await db.update(profiles).set(profilePatch).where(eq(profiles.userId, user.id));

    // Upsert education if provided
    if (body.education && body.education.institution) {
      const existingEdu = await db.select().from(education).where(eq(education.userId, user.id));
      if (existingEdu.length > 0) {
        await db
          .update(education)
          .set({
            institution: String(body.education.institution),
            degree: String(body.education.degree || "Bachelor's Degree"),
            specialization: String(body.education.specialization || ""),
            graduationYear: Number(body.education.graduationYear) || null,
            gpa: String(body.education.gpa || ""),
          })
          .where(eq(education.id, existingEdu[0].id));
      } else {
        await db.insert(education).values({
          userId: user.id,
          institution: String(body.education.institution),
          degree: String(body.education.degree || "Bachelor's Degree"),
          specialization: String(body.education.specialization || ""),
          graduationYear: Number(body.education.graduationYear) || null,
          gpa: String(body.education.gpa || ""),
        });
      }
    }

    // Sync skills if provided
    if (Array.isArray(body.skills)) {
      await db.delete(userSkills).where(eq(userSkills.userId, user.id));
      for (const s of body.skills) {
        if (!s.skillName) continue;
        await db.insert(userSkills).values({
          userId: user.id,
          skillName: String(s.skillName),
          category: String(s.category || "technical"),
          proficiency: String(s.proficiency || "intermediate"),
          score: proficiencyToScore(String(s.proficiency || "intermediate")),
        });
      }
    }

    // On final completion, auto-generate initial personalized roadmap if user doesn't have one yet
    if (complete) {
      const existingRoadmap = await db.select().from(roadmaps).where(eq(roadmaps.userId, user.id));
      if (existingRoadmap.length === 0) {
        const [latestProfile] = await db.select().from(profiles).where(eq(profiles.userId, user.id));
        const roleSlug = latestProfile?.targetRoleSlug || "full-stack-software-engineer";
        const [matchedRole] = await db
          .select()
          .from(careerRoles)
          .where(eq(careerRoles.slug, roleSlug))
          .limit(1);

        const roleToUse =
          matchedRole || (await db.select().from(careerRoles).limit(1))[0];

        if (roleToUse) {
          const [createdRoadmap] = await db
            .insert(roadmaps)
            .values({
              userId: user.id,
              title: `${roleToUse.title} Personalized Roadmap`,
              targetRole: roleToUse.title,
              targetRoleSlug: roleToUse.slug,
              status: "active",
              progressPercent: 0,
              estimatedWeeks: roleToUse.timelineMonths * 4,
            })
            .returning();

          let idx = 1;
          for (const tpl of roleToUse.roadmapTemplate) {
            await db.insert(roadmapItems).values({
              roadmapId: createdRoadmap.id,
              userId: user.id,
              phase: tpl.phase,
              title: tpl.title,
              description: tpl.description,
              skillTag: tpl.skillTag,
              resourceUrl: tpl.resourceUrl,
              estimatedHours: tpl.estimatedHours,
              sortOrder: idx++,
              completed: false,
            });
          }
        }

        await db.insert(notifications).values({
          userId: user.id,
          type: "career",
          title: "Personalized Career Roadmap Ready",
          message: `Your ${latestProfile?.targetRole || "Career"} roadmap and skill-gap analysis have been generated.`,
          link: "/dashboard/roadmap",
        });
      }
    }

    return NextResponse.json({ ok: true, step, completed: complete });
  } catch (err) {
    console.error("Onboarding save error:", err);
    return NextResponse.json({ error: "Failed to save onboarding step." }, { status: 500 });
  }
}
