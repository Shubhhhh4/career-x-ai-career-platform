import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import {
  resumes,
  resumeAnalysis,
  resumeVersions,
  userSkills,
  type ResumeStructuredData,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";
import {
  analyzeResumeAgainstTarget,
  buildTailoredResumeDraft,
} from "@/lib/ai-engine";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const resumeId = Number(body.resumeId);
    const [resume] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, resumeId), eq(resumes.userId, user.id)));

    if (!resume) {
      return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    }

    const action = String(body.action || "analyze");

    // 1. Apply an individual suggestion to the resume
    if (action === "apply_suggestion") {
      const suggestionId = String(body.suggestionId || "");
      const section = String(body.section || "");
      const afterText = String(body.after || "");
      const beforeText = String(body.before || "");

      const nextData: ResumeStructuredData = structuredClone(resume.structuredData);

      if (section === "summary" && afterText) {
        nextData.summary = afterText;
      } else if (section === "bullets" && afterText) {
        let replaced = false;
        for (const exp of nextData.experience) {
          exp.bullets = exp.bullets.map((b) => {
            if (!replaced && b.trim() === beforeText.trim()) {
              replaced = true;
              return afterText;
            }
            return b;
          });
        }
        if (!replaced) {
          for (const proj of nextData.projects) {
            proj.bullets = proj.bullets.map((b) => {
              if (!replaced && b.trim() === beforeText.trim()) {
                replaced = true;
                return afterText;
              }
              return b;
            });
          }
        }
      } else if (section === "skills" && afterText) {
        const additions = afterText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const set = new Set(nextData.skills);
        additions.forEach((a) => set.add(a));
        nextData.skills = Array.from(set);
      }

      const recheck = analyzeResumeAgainstTarget(
        nextData,
        resume.rawText,
        resume.targetRole,
        String(body.jobDescription || "")
      );

      const [updatedResume] = await db
        .update(resumes)
        .set({
          structuredData: nextData,
          extractedSkills: nextData.skills,
          latestAnalysisScore: recheck.overallScore,
          updatedAt: new Date(),
        })
        .where(eq(resumes.id, resume.id))
        .returning();

      if (body.analysisId) {
        const [existingAnalysis] = await db
          .select()
          .from(resumeAnalysis)
          .where(
            and(
              eq(resumeAnalysis.id, Number(body.analysisId)),
              eq(resumeAnalysis.userId, user.id)
            )
          );
        if (existingAnalysis) {
          const applied = Array.from(
            new Set([...existingAnalysis.appliedSuggestionIds, suggestionId])
          );
          await db
            .update(resumeAnalysis)
            .set({
              overallScore: recheck.overallScore,
              appliedSuggestionIds: applied,
            })
            .where(eq(resumeAnalysis.id, existingAnalysis.id));
        }
      }

      return NextResponse.json({
        ok: true,
        resume: updatedResume,
        newScore: recheck.overallScore,
      });
    }

    // 2. Preview honest, non-fabricating Resume Tailoring
    if (action === "tailor_preview") {
      const targetJobTitle = String(body.targetJobTitle || resume.targetRole);
      const jobDescription = String(body.jobDescription || "");

      const uSkills = await db
        .select()
        .from(userSkills)
        .where(eq(userSkills.userId, user.id));

      const draft = buildTailoredResumeDraft(
        resume.structuredData,
        uSkills.map((s) => s.skillName),
        targetJobTitle,
        jobDescription
      );

      return NextResponse.json({
        ok: true,
        before: resume.structuredData,
        ...draft,
      });
    }

    // 3. Approve & Save Tailored Version
    if (action === "save_tailored") {
      const targetJobTitle = String(body.targetJobTitle || resume.targetRole);
      const tailoredData: ResumeStructuredData = body.tailoredData || resume.structuredData;
      const recheck = analyzeResumeAgainstTarget(
        tailoredData,
        "",
        targetJobTitle,
        String(body.jobDescription || "")
      );

      const [createdTailored] = await db
        .insert(resumes)
        .values({
          userId: user.id,
          title: `${resume.title} — Tailored for ${targetJobTitle}`,
          targetRole: targetJobTitle,
          fileType: "tailored",
          rawText: `${tailoredData.personal.fullName}\n${tailoredData.summary}\n${tailoredData.skills.join(", ")}`,
          structuredData: tailoredData,
          extractedSkills: tailoredData.skills,
          completenessScore: resume.completenessScore,
          latestAnalysisScore: recheck.overallScore,
          isPrimary: false,
        })
        .returning();

      await db.insert(resumeVersions).values({
        resumeId: createdTailored.id,
        userId: user.id,
        versionNumber: 1,
        label: `Tailored for ${targetJobTitle}`,
        targetJobTitle,
        structuredData: tailoredData,
        rawText: createdTailored.rawText,
        changeSummary: "Approved non-fabricating tailored version",
      });

      return NextResponse.json({ ok: true, resume: createdTailored });
    }

    // Default: Run Resume Analyzer
    const targetJobTitle = String(body.targetJobTitle || resume.targetRole);
    const jobDescription = String(body.jobDescription || "");

    const result = analyzeResumeAgainstTarget(
      resume.structuredData,
      resume.rawText,
      targetJobTitle,
      jobDescription
    );

    const [savedAnalysis] = await db
      .insert(resumeAnalysis)
      .values({
        resumeId: resume.id,
        userId: user.id,
        targetJobTitle,
        jobDescription,
        overallScore: result.overallScore,
        atsReadabilityScore: result.atsReadabilityScore,
        formattingScore: result.formattingScore,
        skillsScore: result.skillsScore,
        experienceScore: result.experienceScore,
        projectsScore: result.projectsScore,
        educationScore: result.educationScore,
        grammarScore: result.grammarScore,
        matchedKeywords: result.matchedKeywords,
        missingKeywords: result.missingKeywords,
        weakBullets: result.weakBullets,
        suggestions: result.suggestions,
        appliedSuggestionIds: [],
      })
      .returning();

    await db
      .update(resumes)
      .set({
        targetRole: targetJobTitle,
        latestAnalysisScore: result.overallScore,
        updatedAt: new Date(),
      })
      .where(eq(resumes.id, resume.id));

    return NextResponse.json({
      ok: true,
      analysis: savedAnalysis,
      disclaimer:
        "Heuristic readability and keyword alignment guidance only. Scores never guarantee ATS filtering outcomes or hiring selection.",
    });
  } catch (err) {
    console.error("Resume analyze error:", err);
    return NextResponse.json({ error: "Failed to analyze resume." }, { status: 500 });
  }
}
