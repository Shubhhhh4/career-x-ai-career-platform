"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  Route,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Circle,
  Loader2,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Card,
  Badge,
  ProgressBar,
  Skeleton,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";

interface UserSkillRow {
  id: number;
  skillName: string;
  category: string;
  proficiency: string;
  score: number;
}

interface GapItem {
  id: number;
  skillName: string;
  category: string;
  importance: string;
  targetLevel: number;
  userScore: number;
  userProficiency: string;
  status: "mastered" | "partial" | "missing";
  priority: "High" | "Medium" | "Low";
  learningHours: number;
  recommendedResource: string;
}

function SkillsPageInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  const [userSkills, setUserSkills] = useState<UserSkillRow[]>([]);
  const [availableRoles, setAvailableRoles] = useState<{ slug: string; title: string; category: string }[]>([]);
  const [selectedRoleSlug, setSelectedRoleSlug] = useState(
    searchParams.get("roleSlug") || ""
  );
  const [selectedRoleTitle, setSelectedRoleTitle] = useState("");
  const [gapAnalysis, setGapAnalysis] = useState<GapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingRoadmap, setSyncingRoadmap] = useState(false);

  // Add skill form
  const [newSkillName, setNewSkillName] = useState("");
  const [newCategory, setNewCategory] = useState("technical");
  const [newProficiency, setNewProficiency] = useState("intermediate");
  const [addingSkill, setAddingSkill] = useState(false);

  const loadData = useCallback(
    async (slugOverride?: string) => {
      const target = slugOverride ?? selectedRoleSlug;
      const qs = target ? `?roleSlug=${encodeURIComponent(target)}` : "";
      const res = await fetch(`/api/skills${qs}`);
      const d = await res.json();
      setUserSkills(d.userSkills || []);
      setAvailableRoles(d.availableRoles || []);
      if (d.selectedRole) {
        setSelectedRoleSlug(d.selectedRole.slug);
        setSelectedRoleTitle(d.selectedRole.title);
      }
      setGapAnalysis(d.gapAnalysis || []);
      setLoading(false);
    },
    [selectedRoleSlug]
  );

  useEffect(() => {
    const qs = selectedRoleSlug ? `?roleSlug=${encodeURIComponent(selectedRoleSlug)}` : "";
    fetch(`/api/skills${qs}`)
      .then((r) => r.json())
      .then((d) => {
        setUserSkills(d.userSkills || []);
        setAvailableRoles(d.availableRoles || []);
        if (d.selectedRole) {
          setSelectedRoleSlug(d.selectedRole.slug);
          setSelectedRoleTitle(d.selectedRole.title);
        }
        setGapAnalysis(d.gapAnalysis || []);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAddSkill(e: React.FormEvent) {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    setAddingSkill(true);
    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skillName: newSkillName.trim(),
          category: newCategory,
          proficiency: newProficiency,
        }),
      });
      if (res.ok) {
        toast({ title: `Saved ${newSkillName.trim()} to your skill profile` });
        setNewSkillName("");
        await loadData();
      }
    } finally {
      setAddingSkill(false);
    }
  }

  async function handleRemoveSkill(id: number) {
    await fetch(`/api/skills?id=${id}`, { method: "DELETE" });
    toast({ title: "Skill removed" });
    await loadData();
  }

  async function handleSelectTargetRole(slug: string) {
    setSelectedRoleSlug(slug);
    await fetch("/api/skills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_target_role", roleSlug: slug }),
    });
    await loadData(slug);
    toast({ title: "Updated target career benchmark" });
  }

  async function handleAddMissingToRoadmap() {
    const actionable = gapAnalysis.filter((g) => g.status !== "mastered");
    if (actionable.length === 0) {
      toast({ title: "All target skills are already mastered!", variant: "info" });
      return;
    }
    setSyncingRoadmap(true);
    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_gaps_to_roadmap",
          roleSlug: selectedRoleSlug,
          skills: actionable.map((g) => ({
            skillName: g.skillName,
            learningHours: g.learningHours,
            recommendedResource: g.recommendedResource,
          })),
        }),
      });
      const out = await res.json();
      if (res.ok) {
        toast({
          title:
            out.addedCount > 0
              ? `Added ${out.addedCount} missing skill(s) to My Roadmap`
              : "These skill gaps are already tracked in your Roadmap",
        });
        router.push("/dashboard/roadmap");
      }
    } finally {
      setSyncingRoadmap(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const chartData = gapAnalysis.map((g) => ({
    name: g.skillName,
    You: g.userScore,
    Target: g.targetLevel,
  }));

  const strongest = [...userSkills].sort((a, b) => b.score - a.score).slice(0, 4);
  const missingOrPartial = gapAnalysis.filter((g) => g.status !== "mastered");

  return (
    <div className="space-y-6">
      {/* Header + Target Role Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Skills & Personalized Gap Analysis
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Manage your technical, tool, and soft skills—and benchmark directly against any target
            role.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="text-xs font-medium text-zinc-500">Benchmark Role:</label>
          <select
            value={selectedRoleSlug}
            onChange={(e) => handleSelectTargetRole(e.target.value)}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium"
          >
            {availableRoles.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Top Row: Add/Manage Skills + Recharts Comparison Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Skill Inventory Manager */}
        <Card className="p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold mb-3">Your Logged Skills ({userSkills.length})</h2>
            <form onSubmit={handleAddSkill} className="space-y-2.5 mb-4">
              <input
                type="text"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="Skill name (e.g., PostgreSQL, Docker, Figma)..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-2 text-xs"
                >
                  <option value="technical">Technical</option>
                  <option value="tools">Tools</option>
                  <option value="domain">Domain</option>
                  <option value="soft">Soft Skill</option>
                </select>
                <select
                  value={newProficiency}
                  onChange={(e) => setNewProficiency(e.target.value)}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-2 text-xs"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="expert">Expert</option>
                </select>
                <button
                  type="submit"
                  disabled={addingSkill}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-zinc-900 dark:bg-white px-3 py-2 text-xs font-medium text-white dark:text-zinc-900"
                >
                  <Plus className="w-3.5 h-3.5" /> Save
                </button>
              </div>
            </form>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {userSkills.map((sk) => (
                <div
                  key={sk.id}
                  className="flex items-center justify-between rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3 py-2"
                >
                  <div>
                    <p className="text-xs font-semibold">{sk.skillName}</p>
                    <p className="text-[11px] text-zinc-500 capitalize">
                      {sk.category} • {sk.proficiency} ({sk.score}%)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(sk.id)}
                    className="p-1 text-zinc-400 hover:text-rose-500"
                    title="Remove skill"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {strongest.length > 0 && (
            <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                Strongest Verified Skills
              </p>
              <div className="flex flex-wrap gap-1.5">
                {strongest.map((s) => (
                  <Badge key={s.id} variant="emerald">
                    {s.skillName} ({s.score}%)
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Recharts Skill vs Target Role Bar Chart */}
        <Card className="p-6 lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold">
                Proficiency vs. {selectedRoleTitle} Requirements
              </h2>
              <p className="text-xs text-zinc-500">
                Indigo = Your Current Level • Gray = Target Role Threshold
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11 }}
                  angle={-18}
                  textAnchor="end"
                  height={50}
                />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    fontSize: "12px",
                    border: "1px solid rgba(161,161,170,0.3)",
                  }}
                />
                <Bar dataKey="You" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Target" fill="#A1A1AA" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* SKILL GAP DETAIL TABLE (Section 12) */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-semibold">
              Skill Gap Detail for {selectedRoleTitle}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Mastered, partial, and missing skills with priority ratings, study duration estimates,
              and 1-click Roadmap sync.
            </p>
          </div>

          <button
            type="button"
            disabled={syncingRoadmap || missingOrPartial.length === 0}
            onClick={handleAddMissingToRoadmap}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            {syncingRoadmap ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Route className="w-3.5 h-3.5" />
            )}
            Add Missing Skills to Roadmap ({missingOrPartial.length})
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {gapAnalysis.map((g) => (
            <div
              key={g.id}
              className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {g.status === "mastered" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : g.status === "partial" ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                    ) : (
                      <Circle className="w-4 h-4 text-rose-500" />
                    )}
                    <span className="text-sm font-semibold">{g.skillName}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant={
                        g.status === "mastered"
                          ? "emerald"
                          : g.status === "partial"
                            ? "amber"
                            : "rose"
                      }
                    >
                      {g.status === "mastered"
                        ? "Mastered"
                        : g.status === "partial"
                          ? "Partial"
                          : "Missing"}
                    </Badge>
                    {g.status !== "mastered" && (
                      <Badge variant={g.priority === "High" ? "rose" : "neutral"}>
                        {g.priority} Priority
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="mt-3 space-y-1">
                  <div className="flex justify-between text-[11px] text-zinc-500">
                    <span>
                      Current: {g.userScore}% ({g.userProficiency})
                    </span>
                    <span>
                      Target: {g.targetLevel}% ({g.importance === "required" ? "Required" : "Bonus"})
                    </span>
                  </div>
                  <ProgressBar
                    value={g.userScore || 6}
                    color={
                      g.status === "mastered"
                        ? "emerald"
                        : g.status === "partial"
                          ? "amber"
                          : "indigo"
                    }
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                <span className="text-zinc-500">Est. Study Time: ~{g.learningHours} hrs</span>
                {g.recommendedResource && (
                  <a
                    href={g.recommendedResource}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Learning Resource <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function SkillsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <SkillsPageInner />
    </Suspense>
  );
}
