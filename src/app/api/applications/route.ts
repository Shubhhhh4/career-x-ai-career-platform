import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { jobApplications, notifications } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apps = await db
    .select()
    .from(jobApplications)
    .where(eq(jobApplications.userId, user.id))
    .orderBy(desc(jobApplications.updatedAt));

  return NextResponse.json({ applications: apps });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const jobId = body.jobId ? Number(body.jobId) : null;
    const jobTitle = String(body.jobTitle || "").trim();
    const company = String(body.company || "").trim();

    if (!jobTitle || !company) {
      return NextResponse.json({ error: "Job title and company name are required." }, { status: 400 });
    }

    // Prevent duplicate internal/tracked submissions for the same jobId or title+company
    const existing = await db
      .select()
      .from(jobApplications)
      .where(eq(jobApplications.userId, user.id));

    const duplicate = existing.find(
      (a) =>
        (jobId && a.jobId === jobId && a.status !== "Withdrawn") ||
        (a.jobTitle.toLowerCase() === jobTitle.toLowerCase() &&
          a.company.toLowerCase() === company.toLowerCase() &&
          a.status !== "Withdrawn")
    );

    if (duplicate) {
      return NextResponse.json(
        {
          error: `You already have an active tracker record (${duplicate.status}) for ${jobTitle} at ${company}.`,
          existingId: duplicate.id,
        },
        { status: 409 }
      );
    }

    const status = String(body.status || "Applied");
    const mode = String(body.applicationMode || "internal");
    const nowIso = new Date().toISOString();

    const [created] = await db
      .insert(jobApplications)
      .values({
        userId: user.id,
        jobId,
        jobTitle,
        company,
        location: String(body.location || "Remote"),
        jobType: String(body.jobType || "full-time"),
        status,
        applicationMode: mode,
        resumeId: body.resumeId ? Number(body.resumeId) : null,
        applicantName: String(body.applicantName || user.name),
        applicantEmail: String(body.applicantEmail || user.email),
        applicantPhone: String(body.applicantPhone || ""),
        linkedinUrl: String(body.linkedinUrl || ""),
        portfolioUrl: String(body.portfolioUrl || ""),
        coverLetter: String(body.coverLetter || ""),
        notes: String(body.notes || ""),
        interviewDate: String(body.interviewDate || ""),
        history: [
          {
            status,
            note:
              mode === "external"
                ? "Opened external company portal & added to tracker"
                : mode === "manual"
                  ? "Added manually to Application Tracker"
                  : "Submitted via Career X Apply Workflow",
            timestamp: nowIso,
          },
        ],
      })
      .returning();

    await db.insert(notifications).values({
      userId: user.id,
      type: "application",
      title: `Application Logged: ${jobTitle}`,
      message: `${company} recorded as "${status}" (${mode === "external" ? "External Company Site" : "Career X Tracker"}).`,
      link: "/dashboard/applications",
    });

    return NextResponse.json({ ok: true, application: created });
  } catch (err) {
    console.error("Applications POST error:", err);
    return NextResponse.json({ error: "Failed to save application." }, { status: 500 });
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
      .from(jobApplications)
      .where(and(eq(jobApplications.id, id), eq(jobApplications.userId, user.id)));

    if (!existing) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }

    const nextStatus = body.status ? String(body.status) : existing.status;
    const history = [...(existing.history || [])];
    if (nextStatus !== existing.status) {
      history.push({
        status: nextStatus,
        note: body.statusNote ? String(body.statusNote) : `Status updated to ${nextStatus}`,
        timestamp: new Date().toISOString(),
      });
    }

    const [updated] = await db
      .update(jobApplications)
      .set({
        status: nextStatus,
        notes: body.notes !== undefined ? String(body.notes) : existing.notes,
        interviewDate:
          body.interviewDate !== undefined ? String(body.interviewDate) : existing.interviewDate,
        jobTitle: body.jobTitle ? String(body.jobTitle) : existing.jobTitle,
        company: body.company ? String(body.company) : existing.company,
        location: body.location ? String(body.location) : existing.location,
        history,
        updatedAt: new Date(),
      })
      .where(eq(jobApplications.id, id))
      .returning();

    if (nextStatus === "Interview" && existing.status !== "Interview") {
      await db.insert(notifications).values({
        userId: user.id,
        type: "interview",
        title: `Interview Stage: ${updated.company}`,
        message: `Congrats! Prepare for your ${updated.jobTitle} interview in Interview Prep.`,
        link: "/dashboard/interview-prep",
      });
    }

    return NextResponse.json({ ok: true, application: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update application." }, { status: 500 });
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
    return NextResponse.json({ error: "Application ID required." }, { status: 400 });
  }

  await db
    .delete(jobApplications)
    .where(and(eq(jobApplications.id, id), eq(jobApplications.userId, user.id)));

  return NextResponse.json({ ok: true });
}
