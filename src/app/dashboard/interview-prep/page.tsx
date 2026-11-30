"use client";

import React, { useEffect, useState } from "react";
import {
  Mic,
  Play,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  Info,
  Loader2,
} from "lucide-react";
import {
  Card,
  Badge,
  ProgressBar,
  Skeleton,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";
import type {
  InterviewQuestionItem,
  InterviewAnswerEvaluation,
} from "@/db/schema";

interface InterviewSessionRecord {
  id: number;
  targetRole: string;
  difficulty: string;
  category: string;
  questions: InterviewQuestionItem[];
  answers: InterviewAnswerEvaluation[];
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  studyPlan: string[];
  status: string;
  createdAt: string;
}

export default function InterviewPrepPage() {
  const { toast } = useToast();

  const [sessions, setSessions] = useState<InterviewSessionRecord[]>([]);
  const [roles, setRoles] = useState<{ title: string; slug: string }[]>([]);
  const [disclaimer, setDisclaimer] = useState("");
  const [loading, setLoading] = useState(true);

  const [targetRole, setTargetRole] = useState("Full-Stack Software Engineer");
  const [difficulty, setDifficulty] = useState("Entry");
  const [category, setCategory] = useState("Mixed");
  const [starting, setStarting] = useState(false);

  const [activeSession, setActiveSession] = useState<InterviewSessionRecord | null>(null);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [answerDraft, setAnswerDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/interview-prep")
      .then((r) => r.json())
      .then((d) => {
        setSessions(d.sessions || []);
        setRoles(d.availableRoles || []);
        if (d.defaultRole) setTargetRole(d.defaultRole);
        setDisclaimer(d.disclaimer || "");
        if (d.sessions?.[0]) {
          setActiveSession(d.sessions[0]);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function startNewSession() {
    setStarting(true);
    try {
      const res = await fetch("/api/interview-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole, difficulty, category }),
      });
      const out = await res.json();
      if (res.ok && out.session) {
        setActiveSession(out.session);
        setSessions((prev) => [out.session, ...prev]);
        setActiveQuestionIdx(0);
        setAnswerDraft("");
        toast({ title: "Mock interview session started!" });
      }
    } finally {
      setStarting(false);
    }
  }

  async function submitAnswer() {
    if (!activeSession) return;
    const currentQ = activeSession.questions[activeQuestionIdx];
    if (!currentQ || !answerDraft.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/interview-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_answer",
          sessionId: activeSession.id,
          questionId: currentQ.id,
          answer: answerDraft,
        }),
      });
      const out = await res.json();
      if (res.ok && out.session) {
        setActiveSession(out.session);
        setSessions((prev) =>
          prev.map((s) => (s.id === out.session.id ? out.session : s))
        );
        toast({ title: `Answer evaluated: ${out.evaluation.score}/100` });
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <Skeleton className="h-96 w-full" />;
  }

  const currentQuestion = activeSession?.questions[activeQuestionIdx] || null;
  const currentEval = activeSession?.answers.find(
    (a) => a.questionId === currentQuestion?.id
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Interview Prep Studio</h1>
        <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          Practice Technical, Behavioral, HR, and Coding questions with instant rubric feedback.
        </p>
      </div>

      {disclaimer && (
        <div className="flex items-start gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 px-4 py-2.5 text-xs text-zinc-500">
          <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
          <span>{disclaimer}</span>
        </div>
      )}

      {/* Session Launcher */}
      <Card className="p-5">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium mb-1">Target Role</label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
            >
              {roles.map((r) => (
                <option key={r.slug} value={r.title}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
            >
              <option value="Entry">Entry-Level / Intern</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Question Mix</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
            >
              <option value="Mixed">Full Loop (Mixed)</option>
              <option value="Technical">Technical & Architecture</option>
              <option value="Coding">Coding & SQL</option>
              <option value="Behavioral">Behavioral (STAR)</option>
              <option value="HR">HR & Motivation</option>
            </select>
          </div>

          <button
            type="button"
            disabled={starting}
            onClick={startNewSession}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 py-2.5 px-4 text-xs font-semibold text-white"
          >
            {starting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            Start Practice Session
          </button>
        </div>
      </Card>

      {/* Active Session Workspace + Saved History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          {activeSession && currentQuestion ? (
            <Card className="p-6 space-y-5">
              {/* Question Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div className="flex items-center gap-1.5">
                  {activeSession.questions.map((q, idx) => {
                    const answered = activeSession.answers.some((a) => a.questionId === q.id);
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setActiveQuestionIdx(idx);
                          const existing = activeSession.answers.find(
                            (a) => a.questionId === q.id
                          );
                          setAnswerDraft(existing?.answer || "");
                        }}
                        className={`rounded-lg px-3 py-1 text-xs font-medium ${
                          activeQuestionIdx === idx
                            ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                            : answered
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                        }`}
                      >
                        Q{idx + 1} ({q.type})
                      </button>
                    );
                  })}
                </div>
                <Badge variant="indigo">
                  Session Avg: {activeSession.overallScore || 0}/100
                </Badge>
              </div>

              {/* Prompt */}
              <div className="space-y-2">
                <Badge variant="neutral">{currentQuestion.type} Question</Badge>
                <h2 className="text-base font-semibold leading-snug">
                  {currentQuestion.question}
                </h2>
                <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Hint: {currentQuestion.hint}</span>
                </p>
              </div>

              {/* Answer Editor */}
              <div className="space-y-2">
                <label className="block text-xs font-medium">
                  Your Answer / Code / STAR Explanation
                </label>
                <textarea
                  rows={6}
                  value={answerDraft}
                  onChange={(e) => setAnswerDraft(e.target.value)}
                  placeholder="Write your full structured response or SQL/code solution here..."
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900 p-3.5 text-xs sm:text-sm font-sans outline-none focus:border-indigo-500"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={submitting || !answerDraft.trim()}
                    onClick={submitAnswer}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white px-5 py-2 text-xs font-semibold text-white dark:text-zinc-900 disabled:opacity-40"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Submit Answer for Feedback
                  </button>
                </div>
              </div>

              {/* Structured Rubric Feedback */}
              {currentEval && (
                <div className="rounded-2xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-500/5 p-5 space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">Practice Rubric Evaluation</span>
                    <Badge variant={currentEval.score >= 75 ? "emerald" : "indigo"}>
                      Score: {currentEval.score}/100
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 mb-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Strengths
                      </p>
                      <ul className="space-y-1 text-zinc-700 dark:text-zinc-300">
                        {currentEval.strengths.map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1 mb-1">
                        <AlertCircle className="w-3.5 h-3.5" /> Areas to Sharpen
                      </p>
                      <ul className="space-y-1 text-zinc-700 dark:text-zinc-300">
                        {currentEval.weaknesses.map((w, i) => (
                          <li key={i}>• {w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-indigo-200/60 dark:border-indigo-500/20">
                    <p className="font-semibold mb-1">High-Bar Sample Framework:</p>
                    <p className="text-zinc-600 dark:text-zinc-300 leading-relaxed">
                      {currentEval.improvedExample}
                    </p>
                  </div>
                </div>
              )}
            </Card>
          ) : (
            <Card className="p-10 text-center space-y-3">
              <Mic className="w-8 h-8 text-indigo-500 mx-auto" />
              <h2 className="text-sm font-semibold">Ready for a Mock Interview?</h2>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Choose your target role, difficulty, and question type above and click Start
                Practice Session.
              </p>
            </Card>
          )}
        </div>

        {/* Right Column: Study Plan & Past Sessions */}
        <div className="lg:col-span-4 space-y-5">
          {activeSession?.studyPlan?.length ? (
            <Card className="p-5 space-y-3 text-xs">
              <h3 className="text-sm font-semibold">Recommended Prep Plan</h3>
              <ul className="space-y-2 text-zinc-600 dark:text-zinc-400">
                {activeSession.studyPlan.map((step, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-500 shrink-0" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-semibold">Saved Practice Sessions ({sessions.length})</h3>
            {sessions.length === 0 ? (
              <p className="text-xs text-zinc-500">No saved sessions yet.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {sessions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setActiveSession(s);
                      setActiveQuestionIdx(0);
                      setAnswerDraft(s.answers[0]?.answer || "");
                    }}
                    className={`w-full text-left rounded-xl border p-3 text-xs transition-colors ${
                      activeSession?.id === s.id
                        ? "border-indigo-500 bg-indigo-50/40 dark:bg-indigo-500/10"
                        : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <div className="flex justify-between font-semibold">
                      <span className="truncate">{s.targetRole}</span>
                      <span>{s.overallScore}/100</span>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {s.difficulty} • {s.category} • {s.answers.length}/{s.questions.length} answered
                    </p>
                    <ProgressBar
                      value={(s.answers.length / Math.max(1, s.questions.length)) * 100}
                      className="mt-2 h-1.5"
                    />
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
