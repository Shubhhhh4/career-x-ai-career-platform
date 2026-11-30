"use client";

import React, { useEffect, useState } from "react";
import {
  FolderGit2,
  Clock,
  Bookmark,
  BookmarkCheck,
  Route,
  CheckCircle2,
  Circle,
  Code2,
} from "lucide-react";
import {
  Card,
  Badge,
  Modal,
  Skeleton,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";

const DOMAINS = [
  "All",
  "Full-Stack",
  "Backend",
  "AI/ML",
  "Analytics",
  "Cybersecurity",
  "Cloud",
  "Web",
];

interface ProjectItem {
  id: number;
  slug: string;
  title: string;
  domain: string;
  difficulty: string;
  estimatedHours: number;
  summary: string;
  problemStatement: string;
  keyFeatures: string[];
  architecture: string;
  techStack: string[];
  skillsCovered: string[];
  milestones: string[];
  schemaAndApi: string;
  githubStructure: string;
  outcomes: string[];
  targetRoles: string[];
  isSaved: boolean;
  trackingStatus: string | null;
  completedMilestones: number[];
}

export default function ProjectsPage() {
  const { toast } = useToast();

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [domain, setDomain] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ProjectItem | null>(null);



  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => setProjects(d.projects || []))
      .finally(() => setLoading(false));
  }, []);

  async function toggleSaveProject(proj: ProjectItem) {
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "project", projectId: proj.id }),
    });
    const out = await res.json();
    if (res.ok) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === proj.id
            ? { ...p, isSaved: out.saved, trackingStatus: out.saved ? "saved" : null }
            : p
        )
      );
      if (selected?.id === proj.id) {
        setSelected({
          ...selected,
          isSaved: out.saved,
          trackingStatus: out.saved ? "saved" : null,
        });
      }
      toast({ title: out.saved ? "Saved project" : "Removed from Saved Projects" });
    }
  }

  async function updateProjectProgress(
    proj: ProjectItem,
    nextStatus: string,
    nextMilestones: number[]
  ) {
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "project",
        projectId: proj.id,
        status: nextStatus,
        completedMilestones: nextMilestones,
      }),
    });
    if (res.ok) {
      const updated = {
        ...proj,
        isSaved: true,
        trackingStatus: nextStatus,
        completedMilestones: nextMilestones,
      };
      setProjects((prev) => prev.map((p) => (p.id === proj.id ? updated : p)));
      setSelected(updated);
      toast({ title: `Project status: ${nextStatus.replace("_", " ")}` });
    }
  }

  async function handleAddToRoadmap(proj: ProjectItem) {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "add_to_roadmap", projectId: proj.id }),
    });
    if (res.ok) {
      toast({
        title: "Added project to My Roadmap!",
        description: `"${proj.title}" is scheduled under Applied Projects.`,
      });
    }
  }

  const filtered = projects.filter((p) => {
    if (domain !== "All" && p.domain !== domain) return false;
    if (difficulty !== "All" && p.difficulty !== difficulty) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Role-Aligned Portfolio Projects
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Build recruiter-ready engineering, AI/ML, analytics, cybersecurity, and cloud capstones
            with complete architecture & GitHub blueprints.
          </p>
        </div>

        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium"
        >
          <option value="All">All Difficulties</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
      </div>

      {/* Domain Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {DOMAINS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDomain(d)}
            className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors ${
              domain === d
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400"
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((proj) => (
            <Card
              key={proj.id}
              onClick={() => setSelected(proj)}
              className="p-5 flex flex-col justify-between cursor-pointer hover:border-indigo-400 dark:hover:border-indigo-500/50 transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="indigo">{proj.domain}</Badge>
                  <div className="flex items-center gap-1.5">
                    {proj.trackingStatus && (
                      <Badge
                        variant={proj.trackingStatus === "completed" ? "emerald" : "amber"}
                        className="capitalize"
                      >
                        {proj.trackingStatus.replace("_", " ")}
                      </Badge>
                    )}
                    <Badge variant="neutral">{proj.difficulty}</Badge>
                  </div>
                </div>

                <h2 className="mt-3 text-base font-semibold leading-snug">{proj.title}</h2>
                <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-3 leading-relaxed">
                  {proj.summary}
                </p>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {proj.techStack.map((t) => (
                    <span
                      key={t}
                      className="rounded-md bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[11px]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-3.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-zinc-500">
                  <Clock className="w-3.5 h-3.5" /> ~{proj.estimatedHours} hrs
                </span>
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  Blueprint & Milestones →
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* PROJECT ARCHITECTURE & MILESTONE DRAWER / MODAL */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || "Project Blueprint"}
        description={`${selected?.domain} • ${selected?.difficulty} • ~${selected?.estimatedHours} hours`}
        maxWidth="max-w-3xl"
      >
        {selected && (
          <div className="space-y-5 text-xs">
            {/* Actions Bar */}
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => handleAddToRoadmap(selected)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 font-semibold text-white"
              >
                <Route className="w-3.5 h-3.5" /> Add to Roadmap
              </button>

              <button
                type="button"
                onClick={() => toggleSaveProject(selected)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-2 font-medium"
              >
                {selected.isSaved ? (
                  <BookmarkCheck className="w-3.5 h-3.5 text-indigo-600" />
                ) : (
                  <Bookmark className="w-3.5 h-3.5" />
                )}
                {selected.isSaved ? "Saved" : "Save"}
              </button>

              <select
                value={selected.trackingStatus || "saved"}
                onChange={(e) =>
                  updateProjectProgress(
                    selected,
                    e.target.value,
                    selected.completedMilestones
                  )
                }
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 font-medium"
              >
                <option value="saved">Status: Saved</option>
                <option value="in_progress">Status: In Progress</option>
                <option value="completed">Status: Completed ✓</option>
              </select>
            </div>

            <div>
              <h3 className="font-semibold text-sm mb-1">Problem Statement</h3>
              <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {selected.problemStatement}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold text-sm mb-1.5">Key Features</h3>
                <ul className="space-y-1 text-zinc-600 dark:text-zinc-400">
                  {selected.keyFeatures.map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-sm mb-1.5">Architecture & Schema/API</h3>
                <p className="text-zinc-600 dark:text-zinc-400 mb-2">{selected.architecture}</p>
                <p className="rounded-lg bg-zinc-100 dark:bg-zinc-800/80 p-2 font-mono text-[11px]">
                  {selected.schemaAndApi}
                </p>
              </div>
            </div>

            {/* Interactive Milestone Tracker */}
            <div>
              <h3 className="font-semibold text-sm mb-2">
                Implementation Milestones (Click to check off)
              </h3>
              <div className="space-y-2">
                {selected.milestones.map((m, idx) => {
                  const done = selected.completedMilestones.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        const nextM = done
                          ? selected.completedMilestones.filter((x) => x !== idx)
                          : [...selected.completedMilestones, idx];
                        const nextSt =
                          nextM.length === selected.milestones.length
                            ? "completed"
                            : "in_progress";
                        updateProjectProgress(selected, nextSt, nextM);
                      }}
                      className="w-full flex items-center gap-2.5 text-left rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-zinc-400 shrink-0" />
                      )}
                      <span className={done ? "line-through text-zinc-400" : ""}>{m}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold text-sm mb-1.5 flex items-center gap-1.5">
                  <FolderGit2 className="w-4 h-4 text-indigo-500" /> Recommended GitHub Structure
                </h3>
                <pre className="rounded-xl bg-zinc-900 text-zinc-100 p-3 font-mono text-[11px] overflow-x-auto">
                  {selected.githubStructure}
                </pre>
              </div>

              <div>
                <h3 className="font-semibold text-sm mb-1.5 flex items-center gap-1.5">
                  <Code2 className="w-4 h-4 text-emerald-500" /> Resume & Interview Outcomes
                </h3>
                <ul className="space-y-1.5 text-zinc-600 dark:text-zinc-400">
                  {selected.outcomes.map((o, i) => (
                    <li key={i}>• {o}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
