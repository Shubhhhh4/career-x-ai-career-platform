import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureCatalogSeeded } from "@/lib/ensure-seed";
import { db } from "@/db";
import {
  education,
  userSkills,
  careerRoles,
  careerSkills,
  roadmaps,
  roadmapItems,
  jobs,
  resumes,
  jobApplications,
  interviewSessions,
  notifications,
} from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { calculateSkillMatch } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureCatalogSeeded();

  const [
    eduList,
    uSkills,
    allRoles,
    allRoleSkills,
    userRoadmaps,
    allJobsList,
    userResumes,
    userApps,
    userInterviews,
    userNotifs,
  ] = await Promise.all([
    db.select().from(education).where(eq(education.userId, user.id)),
    db.select().from(userSkills).where(eq(userSkills.userId, user.id)),
    db.select().from(careerRoles),
    db.select().from(careerSkills),
    db.select().from(roadmaps).where(eq(roadmaps.userId, user.id)).orderBy(desc(roadmaps.updatedAt)),
    db.select().from(jobs).limit(8),
    db.select().from(resumes).where(eq(resumes.userId, user.id)).orderBy(desc(resumes.updatedAt)),
    db.select().from(jobApplications).where(eq(jobApplications.userId, user.id)).orderBy(desc(jobApplications.updatedAt)),
    db.select().from(interviewSessions).where(eq(interviewSessions.userId, user.id)).orderBy(desc(interviewSessions.updatedAt)),
    db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(8),
  ]);

  const userSkillMap = new Map<string, number>();
  for (const s of uSkills) {
    userSkillMap.set(s.skillName.toLowerCase(), s.score);
  }

  // Compute profile completion
  let profilePoints = 20; // name + email
  if (user.profile?.location) profilePoints += 10;
  if (user.profile?.targetRole) profilePoints += 15;
  if (eduList.length > 0) profilePoints += 15;
  if (uSkills.length >= 3) profilePoints += 20;
  if (userResumes.length > 0) profilePoints += 15;
  if (user.profile?.linkedinUrl || user.profile?.githubUrl) profilePoints += 5;
  const profileCompletion = Math.min(100, profilePoints);

  // Career recommendations with calculated match score
  const roleSkillsByRole = new Map<number, typeof allRoleSkills>();
  for (const cs of allRoleSkills) {
    const arr = roleSkillsByRole.get(cs.careerRoleId) || [];
    arr.push(cs);
    roleSkillsByRole.set(cs.careerRoleId, arr);
  }

  const enrichedRoles = allRoles.map((role) => {
    const rSkills = roleSkillsByRole.get(role.id) || [];
    const req = rSkills.filter((r) => r.importance === "required").map((r) => r.skillName);
    const nice = rSkills.filter((r) => r.importance !== "required").map((r) => r.skillName);
    const match = calculateSkillMatch(userSkillMap, req, nice);
    return {
      id: role.id,
      slug: role.slug,
      title: role.title,
      category: role.category,
      summary: role.summary,
      salaryMin: role.salaryMin,
      salaryMax: role.salaryMax,
      salarySource: role.salarySource,
      demandLevel: role.demandLevel,
      matchScore: match.matchScore,
      missingSkills: match.missingSkills,
      matchedSkills: match.matchedSkills,
    };
  });

  enrichedRoles.sort((a, b) => b.matchScore - a.matchScore);

  const targetSlug = user.profile?.targetRoleSlug || "full-stack-software-engineer";
  const targetRoleData =
    enrichedRoles.find((r) => r.slug === targetSlug) || enrichedRoles[0];

  const activeRoadmap = userRoadmaps[0] || null;
  let activeRoadmapItems: (typeof roadmapItems.$inferSelect)[] = [];
  if (activeRoadmap) {
    activeRoadmapItems = await db
      .select()
      .from(roadmapItems)
      .where(eq(roadmapItems.roadmapId, activeRoadmap.id));
    activeRoadmapItems.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  const primaryResume = userResumes.find((r) => r.isPrimary) || userResumes[0] || null;

  // Compute overall Career Readiness Score (weighted real metrics)
  const skillReadiness = targetRoleData?.matchScore ?? 40;
  const roadmapScore = activeRoadmap?.progressPercent ?? 0;
  const resumeScore = primaryResume?.latestAnalysisScore || primaryResume?.completenessScore || 0;
  const interviewScore =
    userInterviews.length > 0
      ? Math.round(
          userInterviews.reduce((acc, s) => acc + (s.overallScore || 60), 0) /
            userInterviews.length
        )
      : 0;

  const careerReadinessScore = Math.min(
    99,
    Math.round(
      profileCompletion * 0.2 +
        skillReadiness * 0.35 +
        roadmapScore * 0.2 +
        resumeScore * 0.15 +
        (interviewScore > 0 ? interviewScore * 0.1 : 5)
    )
  );

  // Enrich jobs with match score
  const matchedJobs = allJobsList
    .map((j) => {
      const m = calculateSkillMatch(userSkillMap, j.requiredSkills);
      return {
        ...j,
        matchScore: m.matchScore,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 4);

  // Application counts by status
  const appStats: Record<string, number> = {
    Saved: 0,
    Applied: 0,
    Assessment: 0,
    Interview: 0,
    Offer: 0,
    Rejected: 0,
  };
  for (const app of userApps) {
    appStats[app.status] = (appStats[app.status] || 0) + 1;
  }

  return NextResponse.json({
    user,
    careerReadinessScore,
    profileCompletion,
    targetRoleData,
    recommendedCareers: enrichedRoles.slice(0, 4),
    skills: uSkills,
    activeRoadmap,
    roadmapItems: activeRoadmapItems,
    matchedJobs,
    primaryResume,
    resumesCount: userResumes.length,
    applications: userApps.slice(0, 5),
    totalApplications: userApps.length,
    applicationStats: appStats,
    interviewSessions: userInterviews.slice(0, 3),
    notifications: userNotifs,
  });
}
