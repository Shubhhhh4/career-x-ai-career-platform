import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import {
  resumes,
  resumeVersions,
  resumeAnalysis,
  type ResumeStructuredData,
} from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export function createDefaultStructuredResume(name: string, email: string): ResumeStructuredData {
  return {
    personal: {
      fullName: name,
      email,
      phone: "",
      location: "",
      linkedin: "",
      github: "",
      portfolio: "",
    },
    summary:
      "Detail-oriented early-career software builder passionate about shipping accessible, reliable applications and solving meaningful user problems.",
    education: [
      {
        id: "edu-1",
        institution: "",
        degree: "B.S. in Computer Science",
        specialization: "",
        year: "2026",
        gpa: "",
      },
    ],
    experience: [],
    skills: ["TypeScript", "React", "SQL", "Git"],
    projects: [
      {
        id: "proj-1",
        name: "Full-Stack Web Application",
        techStack: "Next.js, TypeScript, PostgreSQL",
        link: "",
        bullets: [
          "Engineered end-to-end authentication, relational database schema, and responsive dashboard UI.",
        ],
      },
    ],
    certifications: [],
    achievements: [],
    languages: ["English"],
    settings: {
      template: "modern",
      font: "sans",
      spacing: "normal",
    },
  };
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const id = url.searchParams.get("id");

  if (id) {
    const [resume] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, Number(id)), eq(resumes.userId, user.id)));

    if (!resume) {
      return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    }

    const [versions, analyses] = await Promise.all([
      db
        .select()
        .from(resumeVersions)
        .where(eq(resumeVersions.resumeId, resume.id))
        .orderBy(desc(resumeVersions.versionNumber)),
      db
        .select()
        .from(resumeAnalysis)
        .where(eq(resumeAnalysis.resumeId, resume.id))
        .orderBy(desc(resumeAnalysis.createdAt)),
    ]);

    return NextResponse.json({
      resume,
      versions,
      latestAnalysis: analyses[0] || null,
      analyses,
    });
  }

  const list = await db
    .select()
    .from(resumes)
    .where(eq(resumes.userId, user.id))
    .orderBy(desc(resumes.updatedAt));

  return NextResponse.json({ resumes: list });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    // Duplicate / create new version from existing resume
    if (body.duplicateFromId) {
      const [source] = await db
        .select()
        .from(resumes)
        .where(
          and(eq(resumes.id, Number(body.duplicateFromId)), eq(resumes.userId, user.id))
        );
      if (!source) {
        return NextResponse.json({ error: "Source resume not found." }, { status: 404 });
      }

      const [copy] = await db
        .insert(resumes)
        .values({
          userId: user.id,
          title: `${source.title} (Copy)`,
          targetRole: source.targetRole,
          fileType: "builder",
          rawText: source.rawText,
          structuredData: source.structuredData,
          extractedSkills: source.extractedSkills,
          completenessScore: source.completenessScore,
          latestAnalysisScore: source.latestAnalysisScore,
          isPrimary: false,
        })
        .returning();

      return NextResponse.json({ ok: true, resume: copy });
    }

    const title = String(body.title || `${user.name} — Resume`).trim();
    const targetRole = String(
      body.targetRole || user.profile?.targetRole || "Full-Stack Software Engineer"
    );
    const structuredData: ResumeStructuredData =
      body.structuredData || createDefaultStructuredResume(user.name, user.email);

    const existing = await db.select().from(resumes).where(eq(resumes.userId, user.id));

    const [created] = await db
      .insert(resumes)
      .values({
        userId: user.id,
        title,
        targetRole,
        fileType: "builder",
        rawText: `${structuredData.personal.fullName}\n${structuredData.summary}\n${structuredData.skills.join(", ")}`,
        structuredData,
        extractedSkills: structuredData.skills,
        completenessScore: 72,
        latestAnalysisScore: 0,
        isPrimary: existing.length === 0,
      })
      .returning();

    await db.insert(resumeVersions).values({
      resumeId: created.id,
      userId: user.id,
      versionNumber: 1,
      label: "Initial Version",
      targetJobTitle: targetRole,
      structuredData,
      rawText: created.rawText,
      changeSummary: "Created in Resume Builder",
    });

    return NextResponse.json({ ok: true, resume: created });
  } catch (err) {
    console.error("Resume POST error:", err);
    return NextResponse.json({ error: "Failed to create resume." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = Number(body.id);
    const [existing] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, id), eq(resumes.userId, user.id)));

    if (!existing) {
      return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    }

    if (body.setPrimary === true) {
      await db
        .update(resumes)
        .set({ isPrimary: false })
        .where(eq(resumes.userId, user.id));
      const [updated] = await db
        .update(resumes)
        .set({ isPrimary: true, updatedAt: new Date() })
        .where(eq(resumes.id, id))
        .returning();
      return NextResponse.json({ ok: true, resume: updated });
    }

    const nextStructured: ResumeStructuredData = body.structuredData || existing.structuredData;
    const rawText = [
      nextStructured.personal.fullName,
      nextStructured.summary,
      nextStructured.skills.join(", "),
      ...nextStructured.experience.flatMap((e) => [e.role, e.company, ...e.bullets]),
      ...nextStructured.projects.flatMap((p) => [p.name, p.techStack, ...p.bullets]),
    ].join("\n");

    let completeness = 30;
    if (nextStructured.personal.email) completeness += 12;
    if (nextStructured.summary.length >= 40) completeness += 14;
    if (nextStructured.skills.length >= 4) completeness += 16;
    if (nextStructured.education.length > 0) completeness += 12;
    if (nextStructured.experience.length > 0 || nextStructured.projects.length > 0) completeness += 16;

    const [updated] = await db
      .update(resumes)
      .set({
        title: body.title ? String(body.title).trim() : existing.title,
        targetRole: body.targetRole ? String(body.targetRole).trim() : existing.targetRole,
        structuredData: nextStructured,
        extractedSkills: nextStructured.skills,
        rawText,
        completenessScore: Math.min(100, completeness),
        updatedAt: new Date(),
      })
      .where(eq(resumes.id, id))
      .returning();

    if (body.saveVersionSnapshot) {
      const prevVersions = await db
        .select()
        .from(resumeVersions)
        .where(eq(resumeVersions.resumeId, id));
      await db.insert(resumeVersions).values({
        resumeId: id,
        userId: user.id,
        versionNumber: prevVersions.length + 1,
        label: String(body.versionLabel || `Snapshot v${prevVersions.length + 1}`),
        targetJobTitle: updated.targetRole,
        structuredData: nextStructured,
        rawText,
        changeSummary: String(body.changeSummary || "Manual checkpoint saved in Builder"),
      });
    }

    return NextResponse.json({ ok: true, resume: updated });
  } catch {
    return NextResponse.json({ error: "Failed to save resume." }, { status: 500 });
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
    return NextResponse.json({ error: "Resume ID required." }, { status: 400 });
  }

  await db.delete(resumes).where(and(eq(resumes.id, id), eq(resumes.userId, user.id)));
  return NextResponse.json({ ok: true });
}
