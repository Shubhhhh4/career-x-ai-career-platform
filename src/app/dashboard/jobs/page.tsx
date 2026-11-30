"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  MapPin,
  Bookmark,
  BookmarkCheck,
  Info,
  RotateCcw,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import {
  Card,
  Badge,
  Skeleton,
  EmptyState,
  Pagination,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";

interface JobItem {
  id: number;
  slug: string;
  title: string;
  company: string;
  companyLogo: string;
  location: string;
  workMode: string;
  jobType: string;
  experienceLevel: string;
  salaryLabel: string;
  sourceLabel: string;
  isLiveListing: boolean;
  externalUrl: string;
  requiredSkills: string[];
  postedLabel: string;
  matchScore: number | null;
  isSaved: boolean;
  applicationStatus: string | null;
}

function JobsPageInner() {
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [disclaimer, setDisclaimer] = useState("");
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [jobType, setJobType] = useState("all");
  const [workMode, setWorkMode] = useState("all");
  const [minSalary, setMinSalary] = useState("0");
  const [sort, setSort] = useState("match");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({
      q: query,
      jobType,
      workMode,
      minSalary,
      sort,
      page: String(page),
      pageSize: "6",
    });
    fetch(`/api/jobs?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setJobs(d.jobs || []);
        setTotalPages(d.totalPages || 1);
        setTotalCount(d.total || 0);
        setDisclaimer(d.listingDisclaimer || "");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, jobType, workMode, minSalary, sort, page]);

  async function toggleSaveJob(e: React.MouseEvent, job: JobItem) {
    e.preventDefault();
    e.stopPropagation();
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "job", jobId: job.id }),
    });
    const out = await res.json();
    if (res.ok) {
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, isSaved: out.saved } : j))
      );
      toast({
        title: out.saved ? `Saved ${job.title}` : "Removed from Saved Jobs",
      });
    }
  }

  function resetFilters() {
    setQuery("");
    setJobType("all");
    setWorkMode("all");
    setMinSalary("0");
    setSort("match");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Find Jobs & Internships
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Search opportunities ranked by your verified skill alignment ({totalCount} roles).
          </p>
        </div>

        <Link
          href="/dashboard/applications"
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
        >
          Open Application Tracker →
        </Link>
      </div>

      {/* Transparency Banner (Section 14) */}
      {disclaimer && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 dark:border-amber-500/25 bg-amber-50/60 dark:bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{disclaimer}</span>
        </div>
      )}

      {/* Search & Filter Controls */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-5">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Role, company, skill (React, SQL, AWS), or city..."
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900 pl-9 pr-3 py-2 text-xs outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={jobType}
            onChange={(e) => {
              setJobType(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
          >
            <option value="all">All Types</option>
            <option value="full-time">Full-Time</option>
            <option value="internship">Internship</option>
            <option value="part-time">Part-Time</option>
          </select>

          <select
            value={workMode}
            onChange={(e) => {
              setWorkMode(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
          >
            <option value="all">All Work Modes</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">Onsite</option>
          </select>

          <select
            value={minSalary}
            onChange={(e) => {
              setMinSalary(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
          >
            <option value="0">Any Compensation</option>
            <option value="60000">$60k+ / yr</option>
            <option value="90000">$90k+ / yr</option>
            <option value="120000">$120k+ / yr</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            title="Reset all filters"
            className="md:col-span-1 inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center justify-between pt-1 text-xs">
          <span className="text-zinc-500">
            Showing {jobs.length} of {totalCount} listings
          </span>
          <div className="flex items-center gap-2">
            <span className="text-zinc-500">Sort by:</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1 text-xs font-medium"
            >
              <option value="match">Best Skill Match</option>
              <option value="salary">Highest Compensation</option>
              <option value="recent">Most Recent</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Listings */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No listings match your current filters"
          description="Try clearing your search term or relaxing salary/work-mode filters."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-xs font-medium text-white dark:text-zinc-900"
            >
              Reset all filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {jobs.map((job) => (
              <Link
                key={job.id}
                href={`/dashboard/jobs/${job.id}`}
                className="group block"
              >
                <Card className="h-full p-5 flex flex-col justify-between transition-all group-hover:border-indigo-400 dark:group-hover:border-indigo-500/50">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 dark:bg-zinc-800 text-xs font-bold text-white">
                          {job.companyLogo || job.company.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h2 className="text-sm font-semibold group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                            {job.title}
                          </h2>
                          <p className="text-xs text-zinc-500 flex items-center gap-1.5 mt-0.5">
                            <span>{job.company}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-0.5">
                              <MapPin className="w-3 h-3" /> {job.location}
                            </span>
                          </p>
                        </div>
                      </div>

                      {job.matchScore !== null && (
                        <Badge variant={job.matchScore >= 70 ? "emerald" : "indigo"}>
                          {job.matchScore}% Match
                        </Badge>
                      )}
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                      <Badge variant="neutral" className="capitalize">
                        {job.jobType}
                      </Badge>
                      <Badge variant="neutral" className="capitalize">
                        {job.workMode}
                      </Badge>
                      <Badge variant="amber">{job.sourceLabel}</Badge>
                      {job.externalUrl && (
                        <Badge variant="neutral">
                          External Portal <ExternalLink className="w-2.5 h-2.5" />
                        </Badge>
                      )}
                    </div>

                    <p className="mt-3 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {job.salaryLabel}{" "}
                      <span className="font-normal text-zinc-400">• {job.postedLabel}</span>
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {job.requiredSkills.map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-700 dark:text-zinc-300"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={(e) => toggleSaveJob(e, job)}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      {job.isSaved ? (
                        <BookmarkCheck className="w-3.5 h-3.5 text-indigo-600" />
                      ) : (
                        <Bookmark className="w-3.5 h-3.5" />
                      )}
                      {job.isSaved ? "Saved" : "Save"}
                    </button>

                    {job.applicationStatus ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {job.applicationStatus}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        View & Apply →
                      </span>
                    )}
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <JobsPageInner />
    </Suspense>
  );
}
