import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureCatalogSeeded } from "@/lib/ensure-seed";
import { db } from "@/db";
import { jobs, userSkills, savedJobs, jobApplications, resumes } from "@/db/schema";
import { eq } from "drizzle-orm";
import { calculateSkillMatch } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  await ensureCatalogSeeded();
  const user = await getCurrentUser();
  const url = new URL(req.url);

  const singleId = url.searchParams.get("id");
  const q = (url.searchParams.get("q") || "").toLowerCase().trim();
  const jobType = url.searchParams.get("jobType") || "all";
  const workMode = url.searchParams.get("workMode") || "all";
  const minSalary = Number(url.searchParams.get("minSalary") || 0);
  const sort = url.searchParams.get("sort") || "match";
  const page = Math.max(1, Number(url.searchParams.get("page") || 1));
  const pageSize = Math.min(20, Math.max(1, Number(url.searchParams.get("pageSize") || 6)));

  const [allJobs, uSkills, savedRows, appRows, userResumes] = await Promise.all([
    db.select().from(jobs),
    user ? db.select().from(userSkills).where(eq(userSkills.userId, user.id)) : Promise.resolve([]),
    user ? db.select().from(savedJobs).where(eq(savedJobs.userId, user.id)) : Promise.resolve([]),
    user ? db.select().from(jobApplications).where(eq(jobApplications.userId, user.id)) : Promise.resolve([]),
    user ? db.select().from(resumes).where(eq(resumes.userId, user.id)) : Promise.resolve([]),
  ]);

  const userSkillMap = new Map<string, number>();
  for (const s of uSkills) {
    userSkillMap.set(s.skillName.toLowerCase(), s.score);
  }
  const savedSet = new Set(savedRows.map((s) => s.jobId));
  const appByJobId = new Map(appRows.filter((a) => a.jobId).map((a) => [a.jobId!, a]));

  const enrichJob = (j: (typeof allJobs)[number]) => {
    const match = calculateSkillMatch(userSkillMap, j.requiredSkills);
    const existingApp = appByJobId.get(j.id);
    return {
      ...j,
      matchScore: user ? match.matchScore : null,
      matchedSkills: match.matchedSkills,
      partialSkills: match.partialSkills,
      missingSkills: match.missingSkills,
      isSaved: savedSet.has(j.id),
      applicationStatus: existingApp?.status || null,
      applicationId: existingApp?.id || null,
    };
  };

  if (singleId) {
    const found = allJobs.find((j) => String(j.id) === singleId || j.slug === singleId);
    if (!found) {
      return NextResponse.json({ error: "Job listing not found." }, { status: 404 });
    }
    return NextResponse.json({
      job: enrichJob(found),
      userResumes: userResumes.map((r) => ({
        id: r.id,
        title: r.title,
        targetRole: r.targetRole,
        latestAnalysisScore: r.latestAnalysisScore,
        isPrimary: r.isPrimary,
      })),
      userProfile: user
        ? {
            name: user.name,
            email: user.email,
            phone: user.profile?.phone || "",
            linkedinUrl: user.profile?.linkedinUrl || "",
            portfolioUrl: user.profile?.portfolioUrl || "",
          }
        : null,
    });
  }

  let filtered = allJobs.map(enrichJob);

  if (q) {
    filtered = filtered.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.requiredSkills.some((s) => s.toLowerCase().includes(q))
    );
  }

  if (jobType !== "all") {
    filtered = filtered.filter((j) => j.jobType.toLowerCase() === jobType.toLowerCase());
  }

  if (workMode !== "all") {
    filtered = filtered.filter((j) => j.workMode.toLowerCase() === workMode.toLowerCase());
  }

  if (minSalary > 0) {
    filtered = filtered.filter((j) => j.salaryMax >= minSalary);
  }

  if (sort === "salary") {
    filtered.sort((a, b) => b.salaryMax - a.salaryMax);
  } else if (sort === "recent") {
    filtered.sort((a, b) => b.id - a.id);
  } else {
    filtered.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const liveFeedConfigured = Boolean(process.env.JSEARCH_API_KEY || process.env.ADZUNA_APP_KEY);

  return NextResponse.json({
    jobs: paginated,
    total,
    page,
    pageSize,
    totalPages,
    liveFeedConfigured,
    listingDisclaimer: liveFeedConfigured
      ? "Connected to configured job search provider."
      : "Showing clearly labeled Curated Sample Listings for skill-matching, resume tailoring, and application workflow practice. Configure JSEARCH_API_KEY in .env to ingest live external vacancies.",
  });
}
