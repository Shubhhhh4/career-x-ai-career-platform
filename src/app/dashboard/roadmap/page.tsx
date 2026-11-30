"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Plus,
  Pencil,
  Trash2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  ExternalLink,
  Clock,
  Loader2,
} from "lucide-react";
import {
  Card,
  Badge,
  ProgressBar,
  Modal,
  Skeleton,
  EmptyState,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";

interface RoadmapRecord {
  id: number;
  title: string;
  targetRole: string;
  targetRoleSlug: string;
  status: string;
  progressPercent: number;
  estimatedWeeks: number;
}

interface RoadmapItemRecord {
  id: number;
  roadmapId: number;
  phase: string;
  title: string;
  description: string;
  skillTag: string;
  resourceUrl: string;
  estimatedHours: number;
  completed: boolean;
}

const PHASES = [
  "Foundation",
  "Core Skills",
  "Applied Projects",
  "Interview & Readiness",
];

export default function RoadmapPage() {
  const { toast } = useToast();
  const [roadmap, setRoadmap] = useState<RoadmapRecord | null>(null);
  const [items, setItems] = useState<RoadmapItemRecord[]>([]);
  const [roles, setRoles] = useState<{ slug: string; title: string }[]>([]);
  const [selectedRoleSlug, setSelectedRoleSlug] = useState("full-stack-software-engineer");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  // Add / Edit Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RoadmapItemRecord | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskPhase, setTaskPhase] = useState("Core Skills");
  const [taskSkill, setTaskSkill] = useState("");
  const [taskHours, setTaskHours] = useState("12");

  useEffect(() => {
    fetch("/api/roadmap")
      .then((r) => r.json())
      .then((d) => {
        setRoadmap(d.roadmap || null);
        setItems(d.items || []);
        setRoles(d.availableRoles || []);
        if (d.roadmap?.targetRoleSlug) {
          setSelectedRoleSlug(d.roadmap.targetRoleSlug);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleGenerateRoadmap(replace = true) {
    setGenerating(true);
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          roleSlug: selectedRoleSlug,
          replace,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setRoadmap(data.roadmap);
        setItems(data.items);
        toast({ title: "Personalized Roadmap Generated!" });
      }
    } finally {
      setGenerating(false);
    }
  }

  async function toggleTask(item: RoadmapItemRecord) {
    const res = await fetch("/api/roadmap", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemId: item.id,
        completed: !item.completed,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setRoadmap(data.roadmap);
      setItems(data.items);
      toast({
        title: !item.completed ? "Milestone completed!" : "Milestone reopened",
      });
    }
  }

  function openNewTaskModal() {
    setEditingItem(null);
    setTaskTitle("");
    setTaskDesc("");
    setTaskPhase("Core Skills");
    setTaskSkill("Technical");
    setTaskHours("12");
    setTaskModalOpen(true);
  }

  function openEditTaskModal(item: RoadmapItemRecord) {
    setEditingItem(item);
    setTaskTitle(item.title);
    setTaskDesc(item.description);
    setTaskPhase(item.phase);
    setTaskSkill(item.skillTag);
    setTaskHours(String(item.estimatedHours));
    setTaskModalOpen(true);
  }

  async function handleSaveTask(e: React.FormEvent) {
    e.preventDefault();
    if (!roadmap || !taskTitle.trim()) return;

    if (editingItem) {
      const res = await fetch("/api/roadmap", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: editingItem.id,
          title: taskTitle.trim(),
          description: taskDesc.trim(),
          phase: taskPhase,
          skillTag: taskSkill.trim() || "General",
          estimatedHours: Number(taskHours) || 10,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setRoadmap(data.roadmap);
        setItems(data.items);
        setTaskModalOpen(false);
        toast({ title: "Task updated" });
      }
    } else {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roadmapId: roadmap.id,
          title: taskTitle.trim(),
          description: taskDesc.trim(),
          phase: taskPhase,
          skillTag: taskSkill.trim() || "General",
          estimatedHours: Number(taskHours) || 10,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setRoadmap(data.roadmap);
        setItems(data.items);
        setTaskModalOpen(false);
        toast({ title: "Added milestone to roadmap" });
      }
    }
  }

  async function handleDeleteTask(id: number) {
    const res = await fetch(`/api/roadmap?itemId=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok) {
      setRoadmap(data.roadmap);
      setItems(data.items);
      toast({ title: "Removed task" });
    }
  }

  async function handleRoadmapStatusChange(nextStatus: string) {
    if (!roadmap) return;
    const res = await fetch("/api/roadmap", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roadmapId: roadmap.id, roadmapStatus: nextStatus }),
    });
    const data = await res.json();
    if (res.ok) {
      setRoadmap(data.roadmap);
      setItems(data.items);
      toast({
        title:
          nextStatus === "restart"
            ? "Roadmap progress reset to 0%"
            : `Roadmap status: ${nextStatus}`,
      });
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Career Roadmap</h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Structured milestones calibrated to your target role, current skills, and weekly pace.
          </p>
        </div>

        {/* Role Switcher / Regenerator */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedRoleSlug}
            onChange={(e) => setSelectedRoleSlug(e.target.value)}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium"
          >
            {roles.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={generating}
            onClick={() => handleGenerateRoadmap(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white"
          >
            {generating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {roadmap ? "Switch / Regenerate Role" : "Generate Roadmap"}
          </button>
        </div>
      </div>

      {!roadmap ? (
        <EmptyState
          title="No active roadmap yet"
          description="Select your target career role above and click Generate Roadmap to build your personalized milestone plan."
          action={
            <button
              type="button"
              onClick={() => handleGenerateRoadmap(true)}
              className="rounded-xl bg-zinc-900 dark:bg-white px-5 py-2.5 text-xs font-semibold text-white dark:text-zinc-900"
            >
              Generate My Roadmap Now
            </button>
          }
        />
      ) : (
        <>
          {/* Progress & Controls Banner */}
          <Card className="p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      roadmap.status === "paused"
                        ? "amber"
                        : roadmap.progressPercent === 100
                          ? "emerald"
                          : "indigo"
                    }
                  >
                    {roadmap.status.toUpperCase()}
                  </Badge>
                  <span className="text-xs text-zinc-500">
                    Est. {roadmap.estimatedWeeks} week(s) remaining at 8 hrs/wk
                  </span>
                </div>
                <h2 className="mt-2 text-lg font-semibold">{roadmap.title}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={openNewTaskModal}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white px-3.5 py-2 text-xs font-medium text-white dark:text-zinc-900"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Task
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleRoadmapStatusChange(roadmap.status === "paused" ? "active" : "paused")
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  {roadmap.status === "paused" ? (
                    <>
                      <Play className="w-3.5 h-3.5" /> Resume
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5" /> Pause
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleRoadmapStatusChange("restart")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Restart
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">
                  {items.filter((i) => i.completed).length} of {items.length} milestones completed
                </span>
                <span className="font-semibold">{roadmap.progressPercent}%</span>
              </div>
              <ProgressBar value={roadmap.progressPercent} color="emerald" />
            </div>
          </Card>

          {/* Phases & Milestones */}
          <div className="space-y-6">
            {PHASES.map((phase) => {
              const phaseItems = items.filter((i) => i.phase === phase);
              if (phaseItems.length === 0) return null;
              return (
                <div key={phase} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      {phase} ({phaseItems.filter((p) => p.completed).length}/{phaseItems.length})
                    </h3>
                  </div>

                  <div className="space-y-2.5">
                    {phaseItems.map((item) => (
                      <Card
                        key={item.id}
                        className={`p-4 transition-colors ${
                          item.completed ? "bg-zinc-50/70 dark:bg-zinc-900/40 opacity-85" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() => toggleTask(item)}
                              className="mt-0.5 shrink-0"
                              aria-label="Toggle milestone completion"
                            >
                              {item.completed ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                              ) : (
                                <Circle className="w-5 h-5 text-zinc-300 dark:text-zinc-600 hover:text-indigo-500" />
                              )}
                            </button>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`text-sm font-semibold ${
                                    item.completed ? "line-through text-zinc-400" : ""
                                  }`}
                                >
                                  {item.title}
                                </span>
                                <Badge variant="neutral">{item.skillTag}</Badge>
                                <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                                  <Clock className="w-3 h-3" /> {item.estimatedHours}h
                                </span>
                              </div>
                              {item.description && (
                                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                                  {item.description}
                                </p>
                              )}
                              {item.resourceUrl && (
                                <a
                                  href={item.resourceUrl}
                                  target={item.resourceUrl.startsWith("http") ? "_blank" : undefined}
                                  rel="noreferrer"
                                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                                >
                                  Open study resource <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditTaskModal(item)}
                              className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700"
                              title="Edit milestone"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTask(item.id)}
                              className="p-1.5 rounded-lg text-zinc-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:text-rose-600"
                              title="Delete milestone"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Add / Edit Milestone Modal */}
      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={editingItem ? "Edit Roadmap Milestone" : "Add Custom Milestone"}
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Milestone Title</label>
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g., Complete 20 Medium SQL Window Function Problems"
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Phase</label>
              <select
                value={taskPhase}
                onChange={(e) => setTaskPhase(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
              >
                {PHASES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Estimated Hours</label>
              <input
                type="number"
                min={1}
                value={taskHours}
                onChange={(e) => setTaskHours(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Skill Tag</label>
            <input
              type="text"
              value={taskSkill}
              onChange={(e) => setTaskSkill(e.target.value)}
              placeholder="e.g., PostgreSQL, System Design"
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description / Deliverable</label>
            <textarea
              rows={2}
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTaskModalOpen(false)}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-2 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-xs font-medium text-white dark:text-zinc-900"
            >
              Save Milestone
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
