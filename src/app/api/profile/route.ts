import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import {
  users,
  profiles,
  education,
  userSkills,
  resumes,
  careerRoles,
} from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [eduList, skillsList, resumeList, roles] = await Promise.all([
    db.select().from(education).where(eq(education.userId, user.id)),
    db.select().from(userSkills).where(eq(userSkills.userId, user.id)),
    db.select().from(resumes).where(eq(resumes.userId, user.id)).orderBy(desc(resumes.updatedAt)),
    db.select({ title: careerRoles.title, slug: careerRoles.slug }).from(careerRoles),
  ]);

  return NextResponse.json({
    user,
    education: eduList,
    skills: skillsList,
    resumes: resumeList,
    availableRoles: roles,
  });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    if (body.name) {
      await db
        .update(users)
        .set({ name: String(body.name).trim(), updatedAt: new Date() })
        .where(eq(users.id, user.id));
    }

    const patch: Record<string, unknown> = { updatedAt: new Date() };
    const textFields = [
      "location",
      "avatarUrl",
      "bio",
      "currentStatus",
      "targetRole",
      "careerGoals",
      "experienceSummary",
      "linkedinUrl",
      "githubUrl",
      "portfolioUrl",
      "phone",
    ] as const;

    for (const f of textFields) {
      if (body[f] !== undefined) {
        patch[f] = String(body[f]);
      }
    }

    if (body.targetRole) {
      patch.targetRoleSlug = body.targetRoleSlug
        ? String(body.targetRoleSlug)
        : slugify(String(body.targetRole));
    }

    if (Array.isArray(body.interests)) {
      patch.interests = body.interests;
    }

    if (body.graduationYear !== undefined) {
      patch.graduationYear = body.graduationYear ? Number(body.graduationYear) : null;
    }

    await db.update(profiles).set(patch).where(eq(profiles.userId, user.id));

    if (body.education) {
      const existingEdu = await db.select().from(education).where(eq(education.userId, user.id));
      if (existingEdu.length > 0) {
        await db
          .update(education)
          .set({
            institution: String(body.education.institution || ""),
            degree: String(body.education.degree || ""),
            specialization: String(body.education.specialization || ""),
            graduationYear: body.education.graduationYear
              ? Number(body.education.graduationYear)
              : null,
            gpa: String(body.education.gpa || ""),
          })
          .where(eq(education.id, existingEdu[0].id));
      } else if (body.education.institution) {
        await db.insert(education).values({
          userId: user.id,
          institution: String(body.education.institution),
          degree: String(body.education.degree || "Degree"),
          specialization: String(body.education.specialization || ""),
          graduationYear: body.education.graduationYear
            ? Number(body.education.graduationYear)
            : null,
          gpa: String(body.education.gpa || ""),
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Profile PATCH error:", err);
    return NextResponse.json({ error: "Failed to save profile." }, { status: 500 });
  }
}
