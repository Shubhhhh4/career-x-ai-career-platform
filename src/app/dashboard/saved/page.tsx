"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Trash2,
  ExternalLink,
  ArrowRight,
  Bookmark,
} from "lucide-react";
import {
  Card,
  Badge,
  Skeleton,
  EmptyState,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";

type SavedTab = "careers" | "jobs" | "projects" | "resources";

interface SavedPayload {
  careers: {
    savedId: number;
    title: string;
    subtitle: string;
    url: string;
    career: { slug: string; title: string; category: string } | null;
  }[];
  jobs: {
    savedId: number;
    job: { id: number; title: string; company: string; location: string; salaryLabel: string };
  }[];
  projects: {
    savedId: number;
    status: string;
    project: { id: number; title: string; domain: string; difficulty: string; summary: string };
  }[];
  resources: {
    id: number;
    title: string;
    subtitle: string;
    url: string;
    category: string;
  }[];
}

export default function SavedPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<SavedTab>("careers");
  const [search, setSearch] = useState("");
  const [data, setData] = useState<SavedPayload>({
    careers: [],
    jobs: [],
    projects: [],
    resources: [],
  });
  const [loading, setLoading] = useState(true);

  async function loadSaved() {
    const res = await fetch("/api/saved");
    const d = await res.json();
    setData({
      careers: d.careers || [],
      jobs: d.jobs || [],
      projects: d.projects || [],
      resources: d.resources || [],
    });
    setLoading(false);
  }

  useEffect(() => {
    fetch("/api/saved")
      .then((r) => r.json())
      .then((d) =>
        setData({
          careers: d.careers || [],
          jobs: d.jobs || [],
          projects: d.projects || [],
          resources: d.resources || [],
        })
      )
      .finally(() => setLoading(false));
  }, []);

  async function removeItem(type: string, savedId: number) {
    await fetch(`/api/saved?type=${type}&savedId=${savedId}`, { method: "DELETE" });
    toast({ title: "Removed from Saved" });
    loadSaved();
  }

  const q = search.toLowerCase().trim();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Saved Items</h1>
        <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          Your bookmarked career paths, job listings, portfolio projects, and study resources.
        </p>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-1 gap-1 overflow-x-auto">
          {(
            [
              ["careers", `Careers (${data.careers.length})`],
              ["jobs", `Jobs (${data.jobs.length})`],
              ["projects", `Projects (${data.projects.length})`],
              ["resources", `Resources (${data.resources.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                tab === key
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter saved items..."
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-8 pr-3 py-2 text-xs outline-none"
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          {tab === "careers" &&
            (data.careers.filter((c) => c.title.toLowerCase().includes(q)).length === 0 ? (
              <EmptyState
                icon={<Bookmark className="w-5 h-5" />}
                title="No saved careers yet"
                description="Bookmark roles in Career Explorer to compare and revisit them."
                action={
                  <Link
                    href="/dashboard/career-explorer"
                    className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-zinc-900"
                  >
                    Explore Careers
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.careers
                  .filter((c) => c.title.toLowerCase().includes(q))
                  .map((c) => (
                    <Card key={c.savedId} className="p-5 flex items-center justify-between">
                      <div>
                        <Badge variant="indigo">{c.subtitle || "Career"}</Badge>
                        <h3 className="mt-2 text-sm font-semibold">{c.title}</h3>
                        <Link
                          href={c.url || `/dashboard/careers/${c.career?.slug || ""}`}
                          className="mt-1.5 inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          Open career details <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem("career", c.savedId)}
                        className="p-2 text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </Card>
                  ))}
              </div>
            ))}

          {tab === "jobs" &&
            (data.jobs.filter((j) => j.job.title.toLowerCase().includes(q)).length === 0 ? (
              <EmptyState
                title="No saved jobs yet"
                description="Save opportunities in Find Jobs to review and apply when ready."
                action={
                  <Link
                    href="/dashboard/jobs"
                    className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-zinc-900"
                  >
                    Browse Jobs
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.jobs
                  .filter((j) => j.job.title.toLowerCase().includes(q))
                  .map((item) => (
                    <Card key={item.savedId} className="p-5 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold">{item.job.title}</h3>
                        <p className="text-xs text-zinc-500">
                          {item.job.company} • {item.job.location} • {item.job.salaryLabel}
                        </p>
                        <Link
                          href={`/dashboard/jobs/${item.job.id}`}
                          className="mt-1.5 inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          View & Apply <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem("job", item.savedId)}
                        className="p-2 text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </Card>
                  ))}
              </div>
            ))}

          {tab === "projects" &&
            (data.projects.filter((p) => p.project.title.toLowerCase().includes(q)).length ===
            0 ? (
              <EmptyState
                title="No saved projects yet"
                description="Bookmark capstones in Projects to track milestones and GitHub blueprints."
                action={
                  <Link
                    href="/dashboard/projects"
                    className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-zinc-900"
                  >
                    Explore Projects
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.projects
                  .filter((p) => p.project.title.toLowerCase().includes(q))
                  .map((item) => (
                    <Card key={item.savedId} className="p-5 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="indigo">{item.project.domain}</Badge>
                          <Badge variant="neutral" className="capitalize">
                            {item.status.replace("_", " ")}
                          </Badge>
                        </div>
                        <h3 className="mt-2 text-sm font-semibold">{item.project.title}</h3>
                        <Link
                          href="/dashboard/projects"
                          className="mt-1.5 inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          Open blueprint <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem("project", item.savedId)}
                        className="p-2 text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </Card>
                  ))}
              </div>
            ))}

          {tab === "resources" &&
            (data.resources.filter((r) => r.title.toLowerCase().includes(q)).length === 0 ? (
              <EmptyState
                title="No saved learning resources yet"
                description="Save official courses, guides, and labs from any Career Detail page."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.resources
                  .filter((r) => r.title.toLowerCase().includes(q))
                  .map((r) => (
                    <Card key={r.id} className="p-5 flex items-center justify-between">
                      <div>
                        <Badge variant="neutral">{r.category || "Resource"}</Badge>
                        <h3 className="mt-2 text-sm font-semibold">{r.title}</h3>
                        <a
                          href={r.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          Open resource <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem("resource", r.id)}
                        className="p-2 text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </Card>
                  ))}
              </div>
            ))}
        </>
      )}
    </div>
  );
}
