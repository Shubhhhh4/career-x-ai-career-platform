import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import {
  resumes,
  resumeVersions,
  resumeAnalysis,
  userSkills,
  notifications,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  parseResumeTextToStructured,
  analyzeResumeAgainstTarget,
} from "@/lib/ai-engine";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const targetRole = String(
      formData.get("targetRole") || user.profile?.targetRole || "Full-Stack Software Engineer"
    );

    if (!file) {
      return NextResponse.json({ error: "Please select a PDF, DOCX, or TXT resume file." }, { status: 400 });
    }

    const maxBytes = 5 * 1024 * 1024; // 5 MB
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: "File exceeds the 5 MB upload limit. Please compress or export a lighter PDF/DOCX." },
        { status: 400 }
      );
    }

    const fileName = file.name || "resume";
    const ext = fileName.split(".").pop()?.toLowerCase() || "";
    if (!["pdf", "docx", "txt", "md"].includes(ext)) {
      return NextResponse.json(
        { error: "Unsupported file format. Please upload a PDF (.pdf), Word (.docx), or Plain Text (.txt) file." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    let extractedText = "";

    if (ext === "pdf") {
      try {
        const { extractText } = await import("unpdf");
        const result = await extractText(new Uint8Array(arrayBuffer), { mergePages: true });
        extractedText = typeof result.text === "string" ? result.text : String(result.text || "");
      } catch (pdfErr) {
        console.error("PDF parse error:", pdfErr);
        return NextResponse.json(
          {
            error:
              "We could not parse text from this PDF file (it may be encrypted, corrupted, or scanned as an image without selectable text). Please upload a text-based PDF or DOCX file.",
          },
          { status: 422 }
        );
      }
    } else if (ext === "docx") {
      try {
        const mammoth = await import("mammoth");
        const result = await mammoth.extractRawText({ buffer });
        extractedText = result.value || "";
      } catch (docxErr) {
        console.error("DOCX parse error:", docxErr);
        return NextResponse.json(
          { error: "Could not read this DOCX file. Please verify the document is a valid .docx archive." },
          { status: 422 }
        );
      }
    } else {
      extractedText = buffer.toString("utf-8");
    }

    if (extractedText.trim().length < 25) {
      return NextResponse.json(
        {
          error:
            "This file contained fewer than 25 characters of selectable text (common with scanned image PDFs). Please export your resume directly as a text-selectable PDF or DOCX.",
        },
        { status: 422 }
      );
    }

    const parsed = parseResumeTextToStructured(extractedText, user.name, user.email);
    const analysis = analyzeResumeAgainstTarget(
      parsed.structuredData,
      extractedText,
      targetRole,
      ""
    );

    const existing = await db.select().from(resumes).where(eq(resumes.userId, user.id));

    const [savedResume] = await db
      .insert(resumes)
      .values({
        userId: user.id,
        title: fileName.replace(/\.[^.]+$/, ""),
        targetRole,
        fileName,
        fileType: ext,
        fileSize: file.size,
        rawText: extractedText,
        structuredData: parsed.structuredData,
        extractedSkills: parsed.extractedSkills,
        completenessScore: parsed.completenessScore,
        latestAnalysisScore: analysis.overallScore,
        isPrimary: existing.length === 0,
      })
      .returning();

    await db.insert(resumeVersions).values({
      resumeId: savedResume.id,
      userId: user.id,
      versionNumber: 1,
      label: `Uploaded (${fileName})`,
      targetJobTitle: targetRole,
      structuredData: parsed.structuredData,
      rawText: extractedText,
      changeSummary: `Parsed ${parsed.extractedSkills.length} skills from uploaded ${ext.toUpperCase()}`,
    });

    const [savedAnalysis] = await db
      .insert(resumeAnalysis)
      .values({
        resumeId: savedResume.id,
        userId: user.id,
        targetJobTitle: targetRole,
        jobDescription: "",
        overallScore: analysis.overallScore,
        atsReadabilityScore: analysis.atsReadabilityScore,
        formattingScore: analysis.formattingScore,
        skillsScore: analysis.skillsScore,
        experienceScore: analysis.experienceScore,
        projectsScore: analysis.projectsScore,
        educationScore: analysis.educationScore,
        grammarScore: analysis.grammarScore,
        matchedKeywords: analysis.matchedKeywords,
        missingKeywords: analysis.missingKeywords,
        weakBullets: analysis.weakBullets,
        suggestions: analysis.suggestions,
        appliedSuggestionIds: [],
      })
      .returning();

    // Sync newly extracted skills to user_skills if not already present
    const currentSkills = await db
      .select()
      .from(userSkills)
      .where(eq(userSkills.userId, user.id));
    const currentSkillSet = new Set(currentSkills.map((s) => s.skillName.toLowerCase()));

    for (const sk of parsed.extractedSkills) {
      if (!currentSkillSet.has(sk.toLowerCase())) {
        await db.insert(userSkills).values({
          userId: user.id,
          skillName: sk,
          category: "technical",
          proficiency: "intermediate",
          score: 60,
        });
      }
    }

    await db.insert(notifications).values({
      userId: user.id,
      type: "resume",
      title: `Resume Parsed & Scored (${analysis.overallScore}/100)`,
      message: `Extracted ${parsed.extractedSkills.length} skill(s) from ${fileName}. Review suggestions in Resume Analyzer.`,
      link: `/dashboard/resume/analysis?id=${savedResume.id}`,
    });

    return NextResponse.json({
      ok: true,
      resume: savedResume,
      analysis: savedAnalysis,
    });
  } catch (err) {
    console.error("Resume upload error:", err);
    return NextResponse.json({ error: "Failed to process uploaded resume." }, { status: 500 });
  }
}
