import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import {
  chatSessions,
  chatMessages,
  userSkills,
  careerRoles,
  careerSkills,
  roadmaps,
  resumes,
  jobApplications,
  education,
} from "@/db/schema";
import { eq, and, desc, asc } from "drizzle-orm";
import {
  generateMentorResponse,
  getActiveAIProviderLabel,
  type UserCareerContext,
} from "@/lib/ai-engine";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const sessionId = url.searchParams.get("sessionId");

  const sessionsList = await db
    .select()
    .from(chatSessions)
    .where(eq(chatSessions.userId, user.id))
    .orderBy(desc(chatSessions.updatedAt));

  const activeSession = sessionId
    ? sessionsList.find((s) => String(s.id) === sessionId) || sessionsList[0]
    : sessionsList[0];

  let messages: (typeof chatMessages.$inferSelect)[] = [];
  if (activeSession) {
    messages = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.sessionId, activeSession.id))
      .orderBy(asc(chatMessages.createdAt));
  }

  return NextResponse.json({
    sessions: sessionsList,
    activeSession: activeSession || null,
    messages,
    aiProvider: getActiveAIProviderLabel(),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    if (body.action === "new_session") {
      const [created] = await db
        .insert(chatSessions)
        .values({
          userId: user.id,
          title: String(body.title || "New Career Strategy Chat"),
          contextTopic: String(body.topic || "general"),
        })
        .returning();
      return NextResponse.json({ ok: true, session: created });
    }

    const messageText = String(body.message || "").trim();
    if (!messageText) {
      return NextResponse.json({ error: "Message cannot be empty." }, { status: 400 });
    }

    let sessionId = body.sessionId ? Number(body.sessionId) : null;
    let activeSession = null;

    if (sessionId) {
      const [found] = await db
        .select()
        .from(chatSessions)
        .where(and(eq(chatSessions.id, sessionId), eq(chatSessions.userId, user.id)));
      activeSession = found || null;
    }

    if (!activeSession) {
      const titlePreview = messageText.slice(0, 48) + (messageText.length > 48 ? "..." : "");
      const [created] = await db
        .insert(chatSessions)
        .values({
          userId: user.id,
          title: titlePreview,
          contextTopic: "career",
        })
        .returning();
      activeSession = created;
      sessionId = created.id;
    }

    // Save user message
    const [savedUserMsg] = await db
      .insert(chatMessages)
      .values({
        sessionId: activeSession.id,
        userId: user.id,
        role: "user",
        content: messageText,
      })
      .returning();

    // Load user's actual Career X context (respecting privacy toggle aiContextEnabled)
    const contextEnabled = user.preferences?.aiContextEnabled !== false;
    let ctx: UserCareerContext = {
      userName: user.name,
      currentStatus: user.profile?.currentStatus || "student",
      targetRole: user.profile?.targetRole || "Full-Stack Software Engineer",
      skills: [],
      missingSkillsForTarget: [],
      roadmapProgress: 0,
      resumeScore: 0,
      applicationsCount: 0,
      educationSummary: "",
    };

    if (contextEnabled) {
      const [uSkills, rMaps, uResumes, uApps, uEdu, roles] = await Promise.all([
        db.select().from(userSkills).where(eq(userSkills.userId, user.id)),
        db.select().from(roadmaps).where(eq(roadmaps.userId, user.id)),
        db.select().from(resumes).where(eq(resumes.userId, user.id)),
        db.select().from(jobApplications).where(eq(jobApplications.userId, user.id)),
        db.select().from(education).where(eq(education.userId, user.id)),
        db.select().from(careerRoles),
      ]);

      const targetSlug = user.profile?.targetRoleSlug || "full-stack-software-engineer";
      const matchedRole = roles.find((r) => r.slug === targetSlug) || roles[0];
      let missing: string[] = [];
      if (matchedRole) {
        const reqs = await db
          .select()
          .from(careerSkills)
          .where(eq(careerSkills.careerRoleId, matchedRole.id));
        const userSet = new Set(uSkills.map((s) => s.skillName.toLowerCase()));
        missing = reqs
          .filter((r) => r.importance === "required" && !userSet.has(r.skillName.toLowerCase()))
          .map((r) => r.skillName);
      }

      ctx = {
        userName: user.name,
        currentStatus: user.profile?.currentStatus || "student",
        targetRole: user.profile?.targetRole || "Full-Stack Software Engineer",
        skills: uSkills.map((s) => ({
          name: s.skillName,
          proficiency: s.proficiency,
          score: s.score,
        })),
        missingSkillsForTarget: missing,
        roadmapProgress: rMaps[0]?.progressPercent ?? 0,
        resumeScore: uResumes[0]?.latestAnalysisScore ?? 0,
        applicationsCount: uApps.length,
        educationSummary: uEdu[0] ? `${uEdu[0].degree} at ${uEdu[0].institution}` : "",
      };
    }

    const priorMsgs = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.sessionId, activeSession.id))
      .orderBy(asc(chatMessages.createdAt));

    const generated = await generateMentorResponse(messageText, priorMsgs, ctx);

    const [savedAssistantMsg] = await db
      .insert(chatMessages)
      .values({
        sessionId: activeSession.id,
        userId: user.id,
        role: "assistant",
        content: generated.reply,
        provider: generated.provider,
      })
      .returning();

    await db
      .update(chatSessions)
      .set({ updatedAt: new Date() })
      .where(eq(chatSessions.id, activeSession.id));

    return NextResponse.json({
      ok: true,
      session: activeSession,
      userMessage: savedUserMsg,
      assistantMessage: savedAssistantMsg,
    });
  } catch (err) {
    console.error("Mentor POST error:", err);
    return NextResponse.json({ error: "Failed to generate mentor response." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const messageId = Number(body.messageId);
  const feedback = body.feedback === "up" || body.feedback === "down" ? body.feedback : null;

  await db
    .update(chatMessages)
    .set({ feedback })
    .where(and(eq(chatMessages.id, messageId), eq(chatMessages.userId, user.id)));

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const sessionId = Number(url.searchParams.get("sessionId"));

  if (sessionId) {
    await db
      .delete(chatSessions)
      .where(and(eq(chatSessions.id, sessionId), eq(chatSessions.userId, user.id)));
  } else {
    await db.delete(chatSessions).where(eq(chatSessions.userId, user.id));
  }

  return NextResponse.json({ ok: true });
}
