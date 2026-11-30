import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureCatalogSeeded } from "@/lib/ensure-seed";
import { db } from "@/db";
import { interviewSessions, careerRoles } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import {
  generateInterviewQuestions,
  evaluateInterviewAnswer,
} from "@/lib/ai-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureCatalogSeeded();
  const [sessionsList, roles] = await Promise.all([
    db
      .select()
      .from(interviewSessions)
      .where(eq(interviewSessions.userId, user.id))
      .orderBy(desc(interviewSessions.updatedAt)),
    db.select({ title: careerRoles.title, slug: careerRoles.slug }).from(careerRoles),
  ]);

  return NextResponse.json({
    sessions: sessionsList,
    availableRoles: roles,
    defaultRole: user.profile?.targetRole || "Full-Stack Software Engineer",
    disclaimer:
      "Mock interview feedback is automated practice guidance based on structured rubrics and is not a formal professional hiring assessment.",
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    if (body.action === "submit_answer") {
      const sessionId = Number(body.sessionId);
      const questionId = String(body.questionId || "");
      const answerText = String(body.answer || "").trim();

      if (!answerText) {
        return NextResponse.json({ error: "Please write an answer before submitting." }, { status: 400 });
      }

      const [session] = await db
        .select()
        .from(interviewSessions)
        .where(
          and(eq(interviewSessions.id, sessionId), eq(interviewSessions.userId, user.id))
        );

      if (!session) {
        return NextResponse.json({ error: "Interview session not found." }, { status: 404 });
      }

      const question = session.questions.find((q) => q.id === questionId);
      if (!question) {
        return NextResponse.json({ error: "Question not found." }, { status: 404 });
      }

      const evaluation = evaluateInterviewAnswer(question, answerText);
      const filteredAnswers = session.answers.filter((a) => a.questionId !== questionId);
      const nextAnswers = [...filteredAnswers, evaluation];

      const avgScore = Math.round(
        nextAnswers.reduce((acc, a) => acc + a.score, 0) / nextAnswers.length
      );
      const isComplete = nextAnswers.length >= session.questions.length;

      const allStrengths = Array.from(new Set(nextAnswers.flatMap((a) => a.strengths))).slice(0, 4);
      const allWeaknesses = Array.from(new Set(nextAnswers.flatMap((a) => a.weaknesses))).slice(0, 4);

      const [updated] = await db
        .update(interviewSessions)
        .set({
          answers: nextAnswers,
          overallScore: avgScore,
          strengths: allStrengths,
          weaknesses: allWeaknesses,
          status: isComplete ? "completed" : "in_progress",
          updatedAt: new Date(),
        })
        .where(eq(interviewSessions.id, session.id))
        .returning();

      return NextResponse.json({ ok: true, evaluation, session: updated });
    }

    // Start a new practice interview session
    const targetRole = String(
      body.targetRole || user.profile?.targetRole || "Full-Stack Software Engineer"
    );
    const difficulty = String(body.difficulty || "Entry");
    const category = String(body.category || "Mixed");

    const questions = generateInterviewQuestions(targetRole, difficulty, category);

    const [created] = await db
      .insert(interviewSessions)
      .values({
        userId: user.id,
        targetRole,
        difficulty,
        category,
        questions,
        answers: [],
        overallScore: 0,
        studyPlan: [
          `Review core architecture & data flow decisions on your top 2 ${targetRole} projects.`,
          "Structure behavioral examples in 90-second STAR format with quantified impact.",
          "Verbalize edge cases and complexity tradeoffs before writing code or SQL.",
        ],
        status: "in_progress",
      })
      .returning();

    return NextResponse.json({ ok: true, session: created });
  } catch (err) {
    console.error("Interview prep POST error:", err);
    return NextResponse.json({ error: "Failed to run interview session." }, { status: 500 });
  }
}
