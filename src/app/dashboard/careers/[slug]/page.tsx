"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Bookmark,
  BookmarkCheck,
  Scale,
  Route,
  Briefcase,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  Card,
  Badge,
  Breadcrumbs,
  ProgressBar,
  Skeleton,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";
import { formatCurrency } from "@/lib/utils";

interface CareerDetailResponse {
  career: {
    id: number;
    slug: string;
    title: string;
    category: string;
    industry: string;
    experienceLevel: string;
    summary: string;
    overview: string;
    responsibilities: string[];
    tools: string[];
    educationPath: string;
    entryOpportunities: string[];
    progression: string[];
    salaryMin: number;
    salaryMax: number;
    salarySource: string;
    growthOutlook: string;
    growthSource: string;
    demandLevel: string;
    difficulty: string;
    timelineMonths: number;
    resources: { title: string; provider: string; type: string; url: string; duration: string }[];
    roadmapTemplate: { phase: string; title: string; description: string; estimatedHours: number }[];
  };
  matchScore: number | null;
  skillGapDetails: {
    id: number;
    skillName: string;
    importance: string;
    targetLevel: number;
    userScore: number;
    status: "mastered" | "partial" | "missing";
    learningHours: number;
  }[];
  alignedJobs: {
    id: number;
    title: string;
    company: string;
    location: string;
    salaryLabel: string;
  }[];
  alignedProjects: {
    id: number;
    title: string;
    domain: string;
    difficulty: string;
    summary: string;
  }[];
  isSaved: boolean;
  savedResourceUrls: string[];
}

export default function CareerDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { toast } = useToast();

  const [data, setData] = useState<CareerDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingRoadmap, setStartingRoadmap] = useState(false);

  useEffect(() => {
    if (!params.slug) return;
    fetch(`/api/careers/${params.slug}`)
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [params.slug]);

  async function handleSaveToggle() {
    if (!data) return;
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "career",
        careerRoleId: data.career.id,
        title: data.career.title,
        subtitle: data.career.category,
        url: `/dashboard/careers/${data.career.slug}`,
        category: data.career.category,
      }),
    });
    const out = await res.json();
    if (res.ok) {
      setData({ ...data, isSaved: out.saved });
      toast({ title: out.saved ? "Saved to your Careers" : "Removed from Saved" });
    }
  }

  async function handleStartRoadmap() {
    if (!data) return;
    setStartingRoadmap(true);
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          roleSlug: data.career.slug,
          replace: true,
        }),
      });
      if (res.ok) {
        toast({
          title: `Generated ${data.career.title} Roadmap!`,
          description: "Personalized around your current skills and missing gaps.",
        });
        router.push("/dashboard/roadmap");
      }
    } finally {
      setStartingRoadmap(false);
    }
  }

  async function toggleSaveResource(resItem: { title: string; provider: string; url: string; type: string }) {
    if (!data) return;
    const resp = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "resource",
        title: resItem.title,
        subtitle: resItem.provider,
        url: resItem.url,
        category: resItem.type,
      }),
    });
    const out = await resp.json();
    if (resp.ok) {
      const nextUrls = out.saved
        ? [...data.savedResourceUrls, resItem.url]
        : data.savedResourceUrls.filter((u) => u !== resItem.url);
      setData({ ...data, savedResourceUrls: nextUrls });
      toast({ title: out.saved ? "Resource bookmarked" : "Resource removed" });
    }
  }

  if (loading || !data || !data.career) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const { career } = data;
  const requiredGaps = data.skillGapDetails.filter((s) => s.importance === "required");
  const niceGaps = data.skillGapDetails.filter((s) => s.importance !== "required");

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Career Explorer", href: "/dashboard/career-explorer" },
          { label: career.title },
        ]}
      />

      {/* Hero Header Card */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="indigo">{career.category}</Badge>
              <Badge variant="neutral">{career.experienceLevel}</Badge>
              {data.matchScore !== null && (
                <Badge variant={data.matchScore >= 70 ? "emerald" : "amber"}>
                  {data.matchScore}% Personalized Skill Match
                </Badge>
              )}
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight">
              {career.title}
            </h1>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {career.overview}
            </p>
          </div>

          {/* 5 Working Actions (Save, Compare, Start Roadmap, Find Jobs, Ask AI) */}
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={handleStartRoadmap}
              disabled={startingRoadmap}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white px-4 py-2.5 text-xs font-semibold text-white dark:text-zinc-900 hover:opacity-90"
            >
              {startingRoadmap ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Route className="w-3.5 h-3.5" />
              )}
              Start roadmap
            </button>

            <button
              type="button"
              onClick={handleSaveToggle}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              {data.isSaved ? (
                <BookmarkCheck className="w-3.5 h-3.5 text-indigo-600" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
              {data.isSaved ? "Saved" : "Save"}
            </button>

            <Link
              href={`/dashboard/career-explorer?compare=${career.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <Scale className="w-3.5 h-3.5" /> Compare
            </Link>

            <Link
              href={`/dashboard/jobs?q=${encodeURIComponent(career.title.split(" ")[0])}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <Briefcase className="w-3.5 h-3.5" /> Find jobs
            </Link>

            <Link
              href={`/dashboard/mentor?prompt=${encodeURIComponent(
                `Help me build a concrete plan to become a ${career.title}`
              )}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/10 px-3.5 py-2.5 text-xs font-medium text-indigo-700 dark:text-indigo-300"
            >
              <Sparkles className="w-3.5 h-3.5" /> Ask AI
            </Link>
          </div>
        </div>

        {/* Sourced Compensation & Outlook Strip */}
        <div className="mt-6 pt-6 border-t border-zinc-200/80 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-zinc-500">Estimated Compensation Range</p>
            <p className="text-lg font-semibold mt-0.5">
              {formatCurrency(career.salaryMin)} – {formatCurrency(career.salaryMax)} / yr
            </p>
            <p className="text-[11px] text-zinc-400 mt-0.5">{career.salarySource}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Growth Outlook</p>
            <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {career.growthOutlook}
            </p>
            <p className="text-[11px] text-zinc-400 mt-0.5">Source: {career.growthSource}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Estimated Ramp-Up & Difficulty</p>
            <p className="text-lg font-semibold mt-0.5">
              ~{career.timelineMonths} Months • {career.difficulty}
            </p>
            <p className="text-[11px] text-zinc-400 mt-0.5">Demand: {career.demandLevel}</p>
          </div>
        </div>
      </Card>

      {/* Personalized Skill Gap + Core Responsibilities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Personalized Skill-Gap Breakdown</h2>
            <Link
              href={`/dashboard/skills?roleSlug=${career.slug}`}
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Open Skill Analyzer →
            </Link>
          </div>

          <div className="space-y-3">
            {requiredGaps.map((sk) => (
              <div key={sk.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium flex items-center gap-1.5">
                    {sk.status === "mastered" ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                    )}
                    {sk.skillName}
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    Your score: {sk.userScore}% / Target {sk.targetLevel}%
                  </span>
                </div>
                <ProgressBar
                  value={sk.userScore || 8}
                  color={
                    sk.status === "mastered"
                      ? "emerald"
                      : sk.status === "partial"
                        ? "amber"
                        : "indigo"
                  }
                />
              </div>
            ))}
          </div>

          {niceGaps.length > 0 && (
            <div className="mt-5 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <p className="text-xs font-medium text-zinc-500 mb-2">Nice-to-Have Bonus Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {niceGaps.map((n) => (
                  <Badge key={n.id} variant={n.userScore > 0 ? "emerald" : "neutral"}>
                    {n.skillName}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold mb-2.5">Day-to-Day Responsibilities</h2>
            <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              {career.responsibilities.map((r, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-indigo-500 shrink-0" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
              Standard Tooling & Ecosystem
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {career.tools.map((t) => (
                <Badge key={t} variant="neutral">
                  {t}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
              Education & Entry Roles
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">{career.educationPath}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {career.entryOpportunities.map((op) => (
                <Badge key={op} variant="indigo">
                  {op}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
              Career Progression Ladder
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {career.progression.map((step, i) => (
                <React.Fragment key={step}>
                  {i > 0 && <span className="text-zinc-400">→</span>}
                  <span className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 font-medium">
                    {step}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Roadmap Preview + Learning Resources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Recommended Roadmap Blueprint</h2>
            <button
              type="button"
              onClick={handleStartRoadmap}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Adopt this roadmap →
            </button>
          </div>
          <div className="space-y-2.5">
            {career.roadmapTemplate.map((m, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {m.phase}
                  </span>
                  <span className="text-[11px] text-zinc-400">~{m.estimatedHours} hrs</span>
                </div>
                <p className="text-xs font-semibold mt-1">{m.title}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{m.description}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold mb-3">Curated Learning Resources</h2>
            <div className="space-y-2.5">
              {career.resources.map((resItem) => {
                const isBookmarked = data.savedResourceUrls.includes(resItem.url);
                return (
                  <div
                    key={resItem.url}
                    className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 p-3"
                  >
                    <div>
                      <a
                        href={resItem.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold hover:text-indigo-600 inline-flex items-center gap-1"
                      >
                        {resItem.title} <ExternalLink className="w-3 h-3" />
                      </a>
                      <p className="text-[11px] text-zinc-500">
                        {resItem.provider} • {resItem.type} • {resItem.duration}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSaveResource(resItem)}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1 text-[11px] font-medium"
                    >
                      {isBookmarked ? "Saved" : "Save"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold mb-2.5">Aligned Portfolio Projects & Sample Jobs</h2>
            <div className="space-y-2">
              {data.alignedProjects.map((p) => (
                <Link
                  key={p.id}
                  href="/dashboard/projects"
                  className="block rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 hover:border-indigo-400"
                >
                  <p className="text-xs font-semibold">Project: {p.title}</p>
                  <p className="text-[11px] text-zinc-500">
                    {p.domain} • {p.difficulty}
                  </p>
                </Link>
              ))}
              {data.alignedJobs.slice(0, 2).map((j) => (
                <Link
                  key={j.id}
                  href={`/dashboard/jobs/${j.id}`}
                  className="block rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 hover:border-indigo-400"
                >
                  <p className="text-xs font-semibold">Sample Role: {j.title}</p>
                  <p className="text-[11px] text-zinc-500">
                    {j.company} • {j.location} • {j.salaryLabel}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
