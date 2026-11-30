"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Sparkles,
  Compass,
  BarChart3,
  Upload,
  Briefcase,
  CheckCircle2,
  Circle,
  FileText,
  Mic,
  Target,
  Activity,
} from "lucide-react";
import { Card, Badge, ProgressBar, Skeleton } from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/utils";

interface DashboardPayload {
  user: {
    name: string;
    onboardingCompleted: boolean;
    profile: {
      targetRole: string;
      targetRoleSlug: string;
      currentStatus: string;
    } | null;
  };
  careerReadinessScore: number;
  profileCompletion: number;
  targetRoleData: {
    slug: string;
    title: string;
    matchScore: number;
    missingSkills: string[];
    matchedSkills: string[];
  } | null;
  recommendedCareers: {
    id: number;
    slug: string;
    title: string;
    category: string;
    salaryMin: number;
    salaryMax: number;
    matchScore: number;
    missingSkills: string[];
  }[];
  skills: { id: number; skillName: string; proficiency: string; score: number }[];
  activeRoadmap: {
    id: number;
    title: string;
    progressPercent: number;
    estimatedWeeks: number;
  } | null;
  roadmapItems: {
    id: number;
    title: string;
    phase: string;
    completed: boolean;
  }[];
  matchedJobs: {
    id: number;
    title: string;
    company: string;
    location: string;
    jobType: string;
    salaryLabel: string;
    matchScore: number;
    sourceLabel: string;
  }[];
  primaryResume: {
    id: number;
    title: string;
    completenessScore: number;
    latestAnalysisScore: number;
  } | null;
  totalApplications: number;
  applicationStats: Record<string, number>;
  interviewSessions: {
    id: number;
    targetRole: string;
    overallScore: number;
    status: string;
    createdAt: string;
  }[];
  notifications: {
    id: number;
    title: string;
    message: string;
    link: string;
    createdAt: string;
  }[];
}

export default function DashboardOverviewPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  const firstName = data.user.name.split(" ")[0];
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-7">
      {/* Greeting & Quick Actions Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="indigo">
              <Target className="w-3 h-3" /> Goal:{" "}
              {data.user.profile?.targetRole || "Full-Stack Software Engineer"}
            </Badge>
            {!data.user.onboardingCompleted && (
              <Link href="/onboarding">
                <Badge variant="amber">Finish onboarding setup →</Badge>
              </Link>
            )}
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
            {greeting}, {firstName}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Here is your real-time readiness score, priority skill gaps, and career execution
            pipeline.
          </p>
        </div>

        {/* 5 Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/skills"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <BarChart3 className="w-3.5 h-3.5 text-indigo-600" /> Analyze skills
          </Link>
          <Link
            href="/dashboard/career-explorer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <Compass className="w-3.5 h-3.5 text-emerald-600" /> Explore careers
          </Link>
          <Link
            href="/dashboard/resume/upload"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <Upload className="w-3.5 h-3.5 text-amber-600" /> Upload resume
          </Link>
          <Link
            href="/dashboard/jobs"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <Briefcase className="w-3.5 h-3.5 text-sky-600" /> Find jobs
          </Link>
          <Link
            href="/dashboard/mentor"
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white px-3.5 py-2 text-xs font-medium text-white dark:text-zinc-900 hover:opacity-90"
          >
            <Sparkles className="w-3.5 h-3.5" /> Ask AI mentor
          </Link>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Career Readiness Score</span>
            <Badge variant={data.careerReadinessScore >= 70 ? "emerald" : "indigo"}>
              {data.careerReadinessScore >= 70 ? "Strong" : "Building"}
            </Badge>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-semibold">{data.careerReadinessScore}</span>
            <span className="text-xs text-zinc-400">/ 100</span>
          </div>
          <ProgressBar
            value={data.careerReadinessScore}
            color={data.careerReadinessScore >= 70 ? "emerald" : "indigo"}
            className="mt-3"
          />
          <Link
            href="/dashboard/skills"
            className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Improve readiness <ArrowRight className="w-3 h-3" />
          </Link>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Profile Completion</span>
            <span className="text-xs font-semibold">{data.profileCompletion}%</span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-semibold">{data.skills.length}</span>
            <span className="text-xs text-zinc-400">verified skills logged</span>
          </div>
          <ProgressBar value={data.profileCompletion} className="mt-3" />
          <Link
            href="/dashboard/profile"
            className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Update profile <ArrowRight className="w-3 h-3" />
          </Link>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Roadmap Progress</span>
            <span className="text-xs font-semibold">
              {data.activeRoadmap ? `${data.activeRoadmap.progressPercent}%` : "Not started"}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-semibold">
              {data.roadmapItems.filter((i) => i.completed).length}
            </span>
            <span className="text-xs text-zinc-400">
              / {data.roadmapItems.length || 0} milestones done
            </span>
          </div>
          <ProgressBar
            value={data.activeRoadmap?.progressPercent || 0}
            color="emerald"
            className="mt-3"
          />
          <Link
            href="/dashboard/roadmap"
            className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Open My Roadmap <ArrowRight className="w-3 h-3" />
          </Link>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Resume Intelligence</span>
            <FileText className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-semibold">
              {data.primaryResume
                ? data.primaryResume.latestAnalysisScore || data.primaryResume.completenessScore
                : "—"}
            </span>
            {data.primaryResume && <span className="text-xs text-zinc-400">/ 100 score</span>}
          </div>
          <ProgressBar
            value={
              data.primaryResume
                ? data.primaryResume.latestAnalysisScore || data.primaryResume.completenessScore
                : 0
            }
            color="amber"
            className="mt-3"
          />
          <Link
            href="/dashboard/resume"
            className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            {data.primaryResume ? "Open Resume Studio" : "Upload or build resume"}{" "}
            <ArrowRight className="w-3 h-3" />
          </Link>
        </Card>
      </div>

      {/* Middle Grid: Recommended Careers + Skill Gap Summary & Active Roadmap */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recommended Careers */}
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold">Recommended Careers for Your Profile</h2>
              <p className="text-xs text-zinc-500">
                Ranked dynamically against your {data.skills.length} logged skills
              </p>
            </div>
            <Link
              href="/dashboard/career-explorer"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View all →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {data.recommendedCareers.map((role) => (
              <Link
                key={role.id}
                href={`/dashboard/careers/${role.slug}`}
                className="group rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-4 hover:border-indigo-400 dark:hover:border-indigo-500/50 transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="neutral">{role.category}</Badge>
                  <Badge variant={role.matchScore >= 70 ? "emerald" : "indigo"}>
                    {role.matchScore}% Match
                  </Badge>
                </div>
                <h3 className="mt-2.5 text-sm font-semibold group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                  {role.title}
                </h3>
                <p className="mt-1 text-xs text-zinc-500">
                  {formatCurrency(role.salaryMin)} – {formatCurrency(role.salaryMax)} (Est.)
                </p>
                {role.missingSkills.length > 0 && (
                  <p className="mt-2 text-[11px] text-zinc-500 truncate">
                    Gaps to close: {role.missingSkills.slice(0, 2).join(", ")}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </Card>

        {/* Skill Gap Summary */}
        <Card className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Target Skill-Gap Snapshot</h2>
              <Link
                href="/dashboard/skills"
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Full analysis
              </Link>
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              For {data.targetRoleData?.title || "Target Career"}
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1.5">
                  Verified Strengths
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {data.targetRoleData?.matchedSkills.length ? (
                    data.targetRoleData.matchedSkills.map((s) => (
                      <Badge key={s} variant="emerald">
                        {s}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-zinc-400">
                      Add your skills to see verified matches
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1.5">
                  Priority Gaps to Close
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {data.targetRoleData?.missingSkills.length ? (
                    data.targetRoleData.missingSkills.map((s) => (
                      <Badge key={s} variant="amber">
                        {s}
                      </Badge>
                    ))
                  ) : (
                    <Badge variant="emerald">All core requirements covered!</Badge>
                  )}
                </div>
              </div>
            </div>
          </div>

          <Link
            href="/dashboard/skills"
            className="mt-6 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white py-2.5 text-xs font-medium text-white dark:text-zinc-900"
          >
            Sync Missing Skills to Roadmap <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </Card>
      </div>

      {/* Next Row: Roadmap Checklist + Matched Jobs/Internships */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold">
                {data.activeRoadmap?.title || "Active Learning Roadmap"}
              </h2>
              <p className="text-xs text-zinc-500">
                {data.activeRoadmap
                  ? `Estimated ${data.activeRoadmap.estimatedWeeks} weeks remaining`
                  : "Generate a personalized roadmap in 1 click"}
              </p>
            </div>
            <Link
              href="/dashboard/roadmap"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Manage roadmap →
            </Link>
          </div>

          {data.roadmapItems.length > 0 ? (
            <div className="space-y-2.5">
              {data.roadmapItems.slice(0, 4).map((item) => (
                <Link
                  key={item.id}
                  href="/dashboard/roadmap"
                  className="flex items-center justify-between rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3.5 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-zinc-300 dark:text-zinc-600 shrink-0" />
                    )}
                    <span
                      className={`text-xs font-medium truncate ${
                        item.completed ? "line-through text-zinc-400" : ""
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>
                  <Badge variant="neutral">{item.phase}</Badge>
                </Link>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-xs text-zinc-500 mb-3">No roadmap generated yet.</p>
              <Link
                href="/dashboard/roadmap"
                className="inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white"
              >
                Generate Roadmap
              </Link>
            </div>
          )}
        </Card>

        {/* Matched Jobs & Internships */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold">Matched Jobs & Internships</h2>
              <p className="text-xs text-zinc-500">Sorted by skill alignment (Sample Listings)</p>
            </div>
            <Link
              href="/dashboard/jobs"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Browse all →
            </Link>
          </div>

          <div className="space-y-2.5">
            {data.matchedJobs.map((j) => (
              <Link
                key={j.id}
                href={`/dashboard/jobs/${j.id}`}
                className="flex items-center justify-between rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3.5 py-2.5 hover:border-indigo-400 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{j.title}</p>
                  <p className="text-[11px] text-zinc-500 truncate">
                    {j.company} • {j.location} • {j.salaryLabel}
                  </p>
                </div>
                <Badge variant={j.matchScore >= 70 ? "emerald" : "indigo"}>
                  {j.matchScore}% Match
                </Badge>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom Row: Application Tracker + Interview Prep + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Application Tracker</h2>
            <Link
              href="/dashboard/applications"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Kanban board →
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-2.5 mt-3">
            {[
              { label: "Applied", count: data.applicationStats.Applied || 0 },
              { label: "Interview", count: data.applicationStats.Interview || 0 },
              { label: "Offers", count: data.applicationStats.Offer || 0 },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 text-center"
              >
                <p className="text-xl font-semibold">{s.count}</p>
                <p className="text-[11px] text-zinc-500">{s.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-zinc-500">
            Total tracked applications: <strong>{data.totalApplications}</strong>
          </p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Interview Readiness</h2>
            <Mic className="w-4 h-4 text-indigo-500" />
          </div>
          {data.interviewSessions.length > 0 ? (
            <div className="space-y-2">
              {data.interviewSessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs"
                >
                  <span className="truncate font-medium">{s.targetRole}</span>
                  <Badge variant="indigo">{s.overallScore || "In progress"}/100</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-zinc-500 leading-relaxed">
              Practice Technical, Behavioral, HR, and Coding rounds with structured rubric
              feedback.
            </p>
          )}
          <Link
            href="/dashboard/interview-prep"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Start mock interview <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-zinc-400" /> Recent Activity
            </h2>
            <Link
              href="/dashboard/notifications"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              All alerts
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.notifications.slice(0, 3).map((n) => (
              <Link
                key={n.id}
                href={n.link || "/dashboard"}
                className="block rounded-xl border border-zinc-200/70 dark:border-zinc-800 px-3 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
              >
                <p className="text-xs font-medium truncate">{n.title}</p>
                <p className="text-[11px] text-zinc-500 line-clamp-1">{n.message}</p>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
