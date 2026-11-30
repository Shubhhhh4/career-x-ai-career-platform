"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  BarChart3,
  Wand2,
  CheckCircle2,
  Info,
  Sparkles,
  Loader2,
  ArrowRight,
} from "lucide-react";
import {
  Card,
  Badge,
  Breadcrumbs,
  ProgressBar,
  Skeleton,
  EmptyState,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";
import type { ResumeStructuredData, ResumeSuggestionItem } from "@/db/schema";

interface ResumeListItem {
  id: number;
  title: string;
  targetRole: string;
  latestAnalysisScore: number;
  structuredData: ResumeStructuredData;
}

interface AnalysisRecord {
  id: number;
  targetJobTitle: string;
  overallScore: number;
  atsReadabilityScore: number;
  formattingScore: number;
  skillsScore: number;
  experienceScore: number;
  projectsScore: number;
  educationScore: number;
  grammarScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  weakBullets: { original: string; issue: string; improved: string }[];
  suggestions: ResumeSuggestionItem[];
  appliedSuggestionIds: string[];
}

function ResumeAnalysisInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  const initialId = searchParams.get("id");
  const initialTab = searchParams.get("tab") === "tailor" ? "tailor" : "analyze";
  const initialJobTitle = searchParams.get("jobTitle") || "";

  const [tab, setTab] = useState<"analyze" | "tailor">(initialTab);
  const [resumes, setResumes] = useState<ResumeListItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(
    initialId ? Number(initialId) : null
  );
  const [analysis, setAnalysis] = useState<AnalysisRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const [targetJobTitle, setTargetJobTitle] = useState(initialJobTitle);
  const [jobDescription, setJobDescription] = useState("");

  // Tailoring state (Section 22)
  const [tailorPreview, setTailorPreview] = useState<{
    before: ResumeStructuredData;
    tailored: ResumeStructuredData;
    matchedFromProfile: string[];
    stillMissing: string[];
    changeNotes: string[];
  } | null>(null);
  const [editedSummary, setEditedSummary] = useState("");
  const [editedSkills, setEditedSkills] = useState("");
  const [savingTailored, setSavingTailored] = useState(false);

  useEffect(() => {
    fetch("/api/resumes")
      .then((r) => r.json())
      .then(async (d) => {
        const list: ResumeListItem[] = d.resumes || [];
        setResumes(list);
        const chosen =
          list.find((r) => String(r.id) === initialId) || list[0] || null;
        if (chosen) {
          setSelectedId(chosen.id);
          if (!initialJobTitle) setTargetJobTitle(chosen.targetRole);
          const detailRes = await fetch(`/api/resumes?id=${chosen.id}`);
          const detail = await detailRes.json();
          if (detail.latestAnalysis) setAnalysis(detail.latestAnalysis);
        }
      })
      .finally(() => setLoading(false));
  }, [initialId, initialJobTitle]);

  async function handleSelectResume(id: number) {
    setSelectedId(id);
    setTailorPreview(null);
    const detailRes = await fetch(`/api/resumes?id=${id}`);
    const detail = await detailRes.json();
    setAnalysis(detail.latestAnalysis || null);
    if (detail.resume?.targetRole && !initialJobTitle) {
      setTargetJobTitle(detail.resume.targetRole);
    }
  }

  async function runAnalyzer() {
    if (!selectedId) return;
    setRunning(true);
    try {
      const res = await fetch("/api/resumes/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "analyze",
          resumeId: selectedId,
          targetJobTitle,
          jobDescription,
        }),
      });
      const out = await res.json();
      if (res.ok) {
        setAnalysis(out.analysis);
        toast({ title: `Analysis complete (${out.analysis.overallScore}/100)` });
      }
    } finally {
      setRunning(false);
    }
  }

  async function applySuggestion(sug: ResumeSuggestionItem) {
    if (!selectedId || !analysis) return;
    const res = await fetch("/api/resumes/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "apply_suggestion",
        resumeId: selectedId,
        analysisId: analysis.id,
        suggestionId: sug.id,
        section: sug.section,
        before: sug.before,
        after: sug.after,
        jobDescription,
      }),
    });
    const out = await res.json();
    if (res.ok) {
      setAnalysis({
        ...analysis,
        overallScore: out.newScore,
        appliedSuggestionIds: [...analysis.appliedSuggestionIds, sug.id],
      });
      toast({ title: "Suggestion applied to resume!" });
    }
  }

  async function generateTailorDraft() {
    if (!selectedId) return;
    setRunning(true);
    try {
      const res = await fetch("/api/resumes/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "tailor_preview",
          resumeId: selectedId,
          targetJobTitle,
          jobDescription,
        }),
      });
      const out = await res.json();
      if (res.ok) {
        setTailorPreview(out);
        setEditedSummary(out.tailored.summary);
        setEditedSkills(out.tailored.skills.join(", "));
      }
    } finally {
      setRunning(false);
    }
  }

  async function approveAndSaveTailored() {
    if (!selectedId || !tailorPreview) return;
    setSavingTailored(true);
    try {
      const finalTailored: ResumeStructuredData = {
        ...tailorPreview.tailored,
        summary: editedSummary,
        skills: editedSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await fetch("/api/resumes/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_tailored",
          resumeId: selectedId,
          targetJobTitle,
          jobDescription,
          tailoredData: finalTailored,
        }),
      });
      const out = await res.json();
      if (res.ok && out.resume) {
        toast({
          title: "Saved Tailored Resume Version!",
          description: "Opening in Resume Builder for final review or PDF export.",
        });
        router.push(`/dashboard/resume/builder?id=${out.resume.id}`);
      }
    } finally {
      setSavingTailored(false);
    }
  }

  if (loading) {
    return <Skeleton className="h-96 w-full" />;
  }

  if (resumes.length === 0) {
    return (
      <EmptyState
        title="Upload or build a resume first"
        description="Resume Analyzer and Ethical Tailoring inspect an existing resume in your workspace."
        action={
          <Link
            href="/dashboard/resume/upload"
            className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-zinc-900"
          >
            Upload Resume
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Resume Studio", href: "/dashboard/resume" },
          { label: "Analyzer & Tailoring" },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Resume Intelligence & Ethical Tailoring
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Inspect ATS readability, weak bullets, and job-description keyword alignment—without
            ever inventing fake credentials.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => setTab("analyze")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium ${
              tab === "analyze"
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "text-zinc-500"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" /> Analyzer
          </button>
          <button
            type="button"
            onClick={() => setTab("tailor")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium ${
              tab === "tailor"
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "text-zinc-500"
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" /> Tailor for Job
          </button>
        </div>
      </div>

      {/* Honest Disclaimer (Section 20 & 22) */}
      <div className="flex items-start gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/40 px-4 py-2.5 text-xs text-zinc-500">
        <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
        <span>
          <strong>Transparency Note:</strong> Readability and keyword scores provide constructive
          heuristic feedback and never guarantee ATS passage or job selection. Tailoring strictly
          uses your verified Career X skills and existing resume experience.
        </span>
      </div>

      {/* Target Job Input Bar */}
      <Card className="p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Select Resume</label>
            <select
              value={selectedId || ""}
              onChange={(e) => handleSelectResume(Number(e.target.value))}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium"
            >
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Target Job Title</label>
            <input
              type="text"
              value={targetJobTitle}
              onChange={(e) => setTargetJobTitle(e.target.value)}
              placeholder="e.g., Junior Full-Stack Engineer"
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">
            Paste Target Job Description (Optional — sharpens keyword matching)
          </label>
          <textarea
            rows={3}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste responsibilities and requirements from a job posting..."
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs"
          />
        </div>

        <div className="flex justify-end">
          {tab === "analyze" ? (
            <button
              type="button"
              disabled={running}
              onClick={runAnalyzer}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 text-xs font-semibold text-white"
            >
              {running ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              Run Resume Analysis
            </button>
          ) : (
            <button
              type="button"
              disabled={running}
              onClick={generateTailorDraft}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-white"
            >
              {running ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" />
              )}
              Generate Before / After Tailored Draft
            </button>
          )}
        </div>
      </Card>

      {/* TAB 1: ANALYZER RESULTS */}
      {tab === "analyze" && analysis && (
        <div className="space-y-6">
          {/* Sub-scores Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { label: "Overall", val: analysis.overallScore },
              { label: "ATS Readability", val: analysis.atsReadabilityScore },
              { label: "Formatting", val: analysis.formattingScore },
              { label: "Skills Match", val: analysis.skillsScore },
              { label: "Experience", val: analysis.experienceScore },
              { label: "Projects", val: analysis.projectsScore },
              { label: "Grammar", val: analysis.grammarScore },
            ].map((m) => (
              <Card key={m.label} className="p-4 text-center">
                <p className="text-2xl font-semibold text-zinc-900 dark:text-white">{m.val}</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">{m.label}</p>
                <ProgressBar
                  value={m.val}
                  color={m.val >= 80 ? "emerald" : m.val >= 65 ? "indigo" : "amber"}
                  className="mt-2"
                />
              </Card>
            ))}
          </div>

          {/* Keywords + Weak Bullets */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6 space-y-4">
              <h2 className="text-sm font-semibold">Target Keyword Alignment</h2>
              <div>
                <p className="text-xs font-medium text-emerald-600 mb-1.5">
                  Matched Keywords ({analysis.matchedKeywords.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.matchedKeywords.map((k) => (
                    <Badge key={k} variant="emerald">
                      {k}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-amber-600 mb-1.5">
                  Missing Target Keywords ({analysis.missingKeywords.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.missingKeywords.length > 0 ? (
                    analysis.missingKeywords.map((k) => (
                      <Badge key={k} variant="amber">
                        {k}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-zinc-500">All target keywords detected!</span>
                  )}
                </div>
              </div>
            </Card>

            <Card className="p-6 space-y-3">
              <h2 className="text-sm font-semibold">Bullet Strength & Impact Review</h2>
              {analysis.weakBullets.length === 0 ? (
                <p className="text-xs text-emerald-600">
                  Great job—all inspected bullets start with strong verbs and clear outcomes!
                </p>
              ) : (
                analysis.weakBullets.map((wb, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 text-xs space-y-1.5"
                  >
                    <p className="text-zinc-500 line-through">{wb.original}</p>
                    <p className="text-amber-600 dark:text-amber-400 text-[11px]">{wb.issue}</p>
                    <p className="text-emerald-700 dark:text-emerald-300 font-medium">
                      Suggested: {wb.improved}
                    </p>
                  </div>
                ))
              )}
            </Card>
          </div>

          {/* Individual Reviewable Suggestions */}
          <Card className="p-6 space-y-4">
            <h2 className="text-sm font-semibold">
              Actionable Improvements (Review & Apply Individually)
            </h2>
            {analysis.suggestions.map((sug) => {
              const applied = analysis.appliedSuggestionIds.includes(sug.id);
              return (
                <div
                  key={sug.id}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="indigo" className="uppercase">
                        {sug.section}
                      </Badge>
                      <span className="font-semibold">{sug.title}</span>
                    </div>
                    <p className="text-zinc-500">{sug.reason}</p>
                    <p className="text-zinc-800 dark:text-zinc-200 font-medium pt-1">
                      → {sug.after}
                    </p>
                  </div>

                  {applied ? (
                    <Badge variant="emerald" className="shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Applied
                    </Badge>
                  ) : (
                    <button
                      type="button"
                      onClick={() => applySuggestion(sug)}
                      className="shrink-0 rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 font-semibold text-white dark:text-zinc-900"
                    >
                      Apply Suggestion
                    </button>
                  )}
                </div>
              );
            })}
          </Card>
        </div>
      )}

      {/* TAB 2: ETHICAL BEFORE / AFTER TAILORING (Section 22) */}
      {tab === "tailor" && tailorPreview && (
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">
                Before vs. After Ethical Tailoring Preview
              </h2>
              <Badge variant="emerald">Zero Fabricated Experience</Badge>
            </div>

            <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
              {tailorPreview.changeNotes.map((n, idx) => (
                <li key={idx}>• {n}</li>
              ))}
            </ul>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3 bg-zinc-50/50 dark:bg-zinc-900/40 text-xs">
                <Badge variant="neutral">BEFORE (Current Resume)</Badge>
                <div>
                  <p className="font-semibold mb-1">Summary</p>
                  <p className="text-zinc-600 dark:text-zinc-400">
                    {tailorPreview.before.summary}
                  </p>
                </div>
                <div>
                  <p className="font-semibold mb-1">Skills Order</p>
                  <p className="text-zinc-600 dark:text-zinc-400">
                    {tailorPreview.before.skills.join(", ")}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-300 dark:border-emerald-500/40 p-4 space-y-3 bg-emerald-50/30 dark:bg-emerald-500/5 text-xs">
                <Badge variant="emerald">AFTER (Editable Before Saving)</Badge>
                <div>
                  <label className="block font-semibold mb-1">Tailored Summary</label>
                  <textarea
                    rows={3}
                    value={editedSummary}
                    onChange={(e) => setEditedSummary(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Prioritized Verified Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={editedSkills}
                    onChange={(e) => setEditedSkills(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2"
                  />
                </div>
              </div>
            </div>

            {tailorPreview.stillMissing.length > 0 && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/10 p-3.5 text-xs">
                <strong>Not Added Automatically (Honesty Guardrail):</strong>{" "}
                {tailorPreview.stillMissing.join(", ")} were in the job description, but are not yet
                in your verified profile or resume. Learn them via your Roadmap before claiming them!
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={savingTailored}
                onClick={approveAndSaveTailored}
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 dark:bg-white px-5 py-2.5 text-xs font-semibold text-white dark:text-zinc-900"
              >
                {savingTailored && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Approve & Save Tailored Version <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function ResumeAnalysisPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <ResumeAnalysisInner />
    </Suspense>
  );
}
