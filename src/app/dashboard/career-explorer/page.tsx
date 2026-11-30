"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Bookmark,
  BookmarkCheck,
  Scale,
  TrendingUp,
  ArrowRight,
  Info,
  Sparkles,
} from "lucide-react";
import {
  Card,
  Badge,
  Modal,
  Skeleton,
  EmptyState,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";
import { formatCurrency } from "@/lib/utils";

const CATEGORIES = [
  "All",
  "Software Engineering",
  "Data & AI",
  "Cybersecurity",
  "Cloud & DevOps",
  "Business & Product",
  "Design",
];

interface CareerRoleItem {
  id: number;
  slug: string;
  title: string;
  category: string;
  industry: string;
  experienceLevel: string;
  summary: string;
  responsibilities: string[];
  requiredSkills: string[];
  niceToHaveSkills: string[];
  salaryMin: number;
  salaryMax: number;
  salarySource: string;
  growthOutlook: string;
  growthSource: string;
  demandLevel: string;
  difficulty: string;
  timelineMonths: number;
  isTrending: boolean;
  matchScore: number | null;
  matchedSkills: string[];
  missingSkills: string[];
  isSaved: boolean;
}

function CareerExplorerInner() {
  const searchParams = useSearchParams();
  const initialCompare = searchParams.get("compare");
  const { toast } = useToast();

  const [careers, setCareers] = useState<CareerRoleItem[]>([]);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("All");

  const [compareSlugs, setCompareSlugs] = useState<string[]>(
    initialCompare ? [initialCompare] : []
  );
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    fetch("/api/careers")
      .then((r) => r.json())
      .then((d) => {
        setCareers(d.careers || []);
        setNotice(d.catalogNotice || "");
      })
      .finally(() => setLoading(false));
  }, []);

  async function toggleSaveCareer(e: React.MouseEvent, role: CareerRoleItem) {
    e.preventDefault();
    e.stopPropagation();
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "career",
        careerRoleId: role.id,
        title: role.title,
        subtitle: role.category,
        url: `/dashboard/careers/${role.slug}`,
        category: role.category,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCareers((prev) =>
        prev.map((c) => (c.id === role.id ? { ...c, isSaved: data.saved } : c))
      );
      toast({
        title: data.saved ? `Saved ${role.title}` : `Removed ${role.title} from Saved`,
      });
    }
  }

  function toggleCompare(e: React.MouseEvent, slug: string) {
    e.preventDefault();
    e.stopPropagation();
    if (compareSlugs.includes(slug)) {
      setCompareSlugs(compareSlugs.filter((s) => s !== slug));
      return;
    }
    if (compareSlugs.length >= 3) {
      toast({
        title: "Compare up to 3 roles at once",
        description: "Unselect one role before adding another.",
        variant: "info",
      });
      return;
    }
    setCompareSlugs([...compareSlugs, slug]);
  }

  const filtered = careers.filter((c) => {
    if (category !== "All" && c.category !== category) return false;
    if (difficultyFilter !== "All" && !c.difficulty.toLowerCase().includes(difficultyFilter.toLowerCase())) {
      return false;
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q) ||
        c.requiredSkills.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const comparedRoles = careers.filter((c) => compareSlugs.includes(c.slug));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Career Explorer</h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Discover paths, evaluate calculated skill match scores, and compare 2–3 careers side by
            side.
          </p>
        </div>

        {compareSlugs.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (compareSlugs.length < 2) {
                  toast({
                    title: "Select at least 2 careers to compare",
                    description: "Click 'Compare' on one more role card.",
                    variant: "info",
                  });
                  return;
                }
                setCompareOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-xs"
            >
              <Scale className="w-3.5 h-3.5" />
              Compare Roles ({compareSlugs.length}/3)
            </button>
            <button
              type="button"
              onClick={() => setCompareSlugs([])}
              className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 px-2"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Benchmark Source Notice */}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 px-3.5 py-2 text-xs text-zinc-500 dark:text-zinc-400">
          <Info className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
          <span>{notice}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by career title, skill (e.g., Python, SQL, AWS), or industry..."
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-9 pr-4 py-2.5 text-xs sm:text-sm outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-xs font-medium"
        >
          <option value="All">All Difficulty Levels</option>
          <option value="Entry">Entry-Friendly</option>
          <option value="Moderate">Moderate</option>
          <option value="High">High / Specialized</option>
        </select>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Career Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} className="h-64" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching career roles"
          description="Try broadening your search keyword or resetting the category filter."
          action={
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setQuery("");
                setDifficultyFilter("All");
              }}
              className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-xs font-medium text-white dark:text-zinc-900"
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((role) => {
            const isComparing = compareSlugs.includes(role.slug);
            return (
              <Link
                key={role.id}
                href={`/dashboard/careers/${role.slug}`}
                className="group block"
              >
                <Card
                  className={`h-full p-5 flex flex-col justify-between transition-all group-hover:-translate-y-0.5 group-hover:border-indigo-400 dark:group-hover:border-indigo-500/50 ${
                    isComparing ? "ring-2 ring-indigo-500" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="neutral">{role.category}</Badge>
                      <div className="flex items-center gap-1.5">
                        {role.isTrending && (
                          <Badge variant="amber">
                            <TrendingUp className="w-3 h-3" /> High Demand
                          </Badge>
                        )}
                        {role.matchScore !== null && (
                          <Badge variant={role.matchScore >= 70 ? "emerald" : "indigo"}>
                            {role.matchScore}% Match
                          </Badge>
                        )}
                      </div>
                    </div>

                    <h2 className="mt-3 text-base font-semibold group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {role.title}
                    </h2>
                    <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                      {role.summary}
                    </p>

                    <div className="mt-3.5 space-y-1 text-xs">
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(role.salaryMin)} – {formatCurrency(role.salaryMax)}{" "}
                        <span className="font-normal text-[11px] text-zinc-500">(Est. Range)</span>
                      </p>
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                        {role.growthOutlook}
                      </p>
                    </div>

                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {role.requiredSkills.slice(0, 5).map((sk) => (
                        <span
                          key={sk}
                          className="rounded-md bg-zinc-100 dark:bg-zinc-800/90 px-2 py-0.5 text-[11px] text-zinc-700 dark:text-zinc-300"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => toggleSaveCareer(e, role)}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        {role.isSaved ? (
                          <BookmarkCheck className="w-3.5 h-3.5 text-indigo-600" />
                        ) : (
                          <Bookmark className="w-3.5 h-3.5" />
                        )}
                        {role.isSaved ? "Saved" : "Save"}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => toggleCompare(e, role.slug)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                          isComparing
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
                            : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        }`}
                      >
                        <Scale className="w-3.5 h-3.5" />
                        {isComparing ? "Selected" : "Compare"}
                      </button>
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      Details <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {/* SIDE-BY-SIDE CAREER COMPARISON MODAL (Section 10) */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Personalized Career Comparison"
        description="Side-by-side analysis of skill fit, learning difficulty, compensation benchmarks, and timelines."
        maxWidth="max-w-5xl"
      >
        {comparedRoles.length >= 2 && (
          <div className="space-y-5">
            {/* Personalized AI Synthesis Banner */}
            {(() => {
              const bestMatch = [...comparedRoles].sort(
                (a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0)
              )[0];
              const fastest = [...comparedRoles].sort(
                (a, b) => a.timelineMonths - b.timelineMonths
              )[0];
              return (
                <div className="rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-500/10 p-4 text-xs space-y-1">
                  <p className="font-semibold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> Personalized Recommendation for Your Profile
                  </p>
                  <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
                    <strong>{bestMatch.title}</strong> currently offers your strongest skill
                    alignment ({bestMatch.matchScore}% match), while{" "}
                    <strong>{fastest.title}</strong> offers the shortest estimated ramp-up timeline
                    (~{fastest.timelineMonths} months).
                  </p>
                </div>
              );
            })()}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800">
                    <th className="py-3 pr-4 font-semibold text-zinc-500 w-40">Dimension</th>
                    {comparedRoles.map((r) => (
                      <th key={r.id} className="py-3 px-3 font-semibold text-sm">
                        <Link
                          href={`/dashboard/careers/${r.slug}`}
                          className="text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          {r.title}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800">
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Your Skill Match</td>
                    {comparedRoles.map((r) => (
                      <td key={r.id} className="py-3 px-3">
                        <Badge variant={(r.matchScore ?? 0) >= 70 ? "emerald" : "indigo"}>
                          {r.matchScore ?? 50}% Match
                        </Badge>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Salary Range (Est.)</td>
                    {comparedRoles.map((r) => (
                      <td key={r.id} className="py-3 px-3 font-medium">
                        {formatCurrency(r.salaryMin)} – {formatCurrency(r.salaryMax)}
                        <span className="block text-[10px] text-zinc-400 font-normal mt-0.5">
                          {r.salarySource}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Learning Difficulty</td>
                    {comparedRoles.map((r) => (
                      <td key={r.id} className="py-3 px-3">{r.difficulty}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Learning Timeline</td>
                    {comparedRoles.map((r) => (
                      <td key={r.id} className="py-3 px-3">~{r.timelineMonths} months</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Market Demand & Growth</td>
                    {comparedRoles.map((r) => (
                      <td key={r.id} className="py-3 px-3">
                        <span className="font-medium">{r.demandLevel}</span>
                        <span className="block text-emerald-600 dark:text-emerald-400 text-[11px]">
                          {r.growthOutlook}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Core Required Skills</td>
                    {comparedRoles.map((r) => (
                      <td key={r.id} className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {r.requiredSkills.map((s) => (
                            <span
                              key={s}
                              className="rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[11px]"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Your Missing Gaps</td>
                    {comparedRoles.map((r) => (
                      <td key={r.id} className="py-3 px-3 text-amber-600 dark:text-amber-400">
                        {r.missingSkills.length > 0
                          ? r.missingSkills.join(", ")
                          : "None — Ready to build!"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Core Responsibilities</td>
                    {comparedRoles.map((r) => (
                      <td key={r.id} className="py-3 px-3 text-zinc-600 dark:text-zinc-400">
                        {r.responsibilities[0]}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function CareerExplorerPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <CareerExplorerInner />
    </Suspense>
  );
}
