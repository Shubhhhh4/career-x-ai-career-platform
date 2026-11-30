"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Upload,
  FilePlus2,
  BarChart3,
  Wand2,
  Download,
  Trash2,
  Pencil,
  Copy,
  Star,
  FileText,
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

interface ResumeItem {
  id: number;
  title: string;
  targetRole: string;
  fileName: string;
  fileType: string;
  extractedSkills: string[];
  completenessScore: number;
  latestAnalysisScore: number;
  isPrimary: boolean;
  updatedAt: string;
  rawText: string;
}

export default function ResumeCenterPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [renaming, setRenaming] = useState<ResumeItem | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [deleting, setDeleting] = useState<ResumeItem | null>(null);

  async function loadResumes() {
    const res = await fetch("/api/resumes");
    const d = await res.json();
    setResumes(d.resumes || []);
    setLoading(false);
  }

  useEffect(() => {
    fetch("/api/resumes")
      .then((r) => r.json())
      .then((d) => setResumes(d.resumes || []))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreateNewBuilder() {
    const res = await fetch("/api/resumes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New Career X Resume" }),
    });
    const out = await res.json();
    if (res.ok && out.resume) {
      router.push(`/dashboard/resume/builder?id=${out.resume.id}`);
    }
  }

  async function handleDuplicate(id: number) {
    const res = await fetch("/api/resumes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ duplicateFromId: id }),
    });
    if (res.ok) {
      toast({ title: "Created new resume version copy" });
      loadResumes();
    }
  }

  async function handleSetPrimary(id: number) {
    await fetch("/api/resumes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, setPrimary: true }),
    });
    toast({ title: "Updated primary resume" });
    loadResumes();
  }

  async function handleRenameSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!renaming || !newTitle.trim()) return;
    await fetch("/api/resumes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: renaming.id, title: newTitle.trim() }),
    });
    setRenaming(null);
    toast({ title: "Resume renamed" });
    loadResumes();
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    await fetch(`/api/resumes?id=${deleting.id}`, { method: "DELETE" });
    setDeleting(null);
    toast({ title: "Resume deleted" });
    loadResumes();
  }

  function handleDownloadTextOrPrint(item: ResumeItem) {
    router.push(`/dashboard/resume/builder?id=${item.id}&export=1`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Resume Studio</h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Upload PDF/DOCX resumes, inspect ATS readability, build clean templates, and tailor
            ethically for target roles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/resume/upload"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-600" /> Upload Resume
          </Link>
          <button
            type="button"
            onClick={handleCreateNewBuilder}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-zinc-900 hover:opacity-90"
          >
            <FilePlus2 className="w-3.5 h-3.5" /> Build New Resume
          </button>
          <Link
            href="/dashboard/resume/analysis"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white"
          >
            <Wand2 className="w-3.5 h-3.5" /> Analyze & Tailor
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      ) : resumes.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-5 h-5" />}
          title="No resumes in your workspace yet"
          description="Upload an existing PDF or DOCX file to extract skills and analyze bullets, or start fresh in the ATS-friendly Resume Builder."
          action={
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard/resume/upload"
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-2 text-xs font-medium"
              >
                Upload PDF / DOCX
              </Link>
              <button
                type="button"
                onClick={handleCreateNewBuilder}
                className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-zinc-900"
              >
                Open Resume Builder
              </button>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {resumes.map((r) => (
            <Card key={r.id} className="p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {r.isPrimary && (
                        <Badge variant="indigo">
                          <Star className="w-3 h-3" /> Primary
                        </Badge>
                      )}
                      <Badge variant="neutral" className="uppercase">
                        {r.fileType}
                      </Badge>
                      <span className="text-[11px] text-zinc-400">
                        Updated {new Date(r.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h2 className="mt-2 text-base font-semibold">{r.title}</h2>
                    <p className="text-xs text-zinc-500 mt-0.5">Target Role: {r.targetRole}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-2xl font-semibold text-indigo-600 dark:text-indigo-400">
                      {r.latestAnalysisScore || r.completenessScore}
                    </span>
                    <span className="block text-[10px] text-zinc-400">
                      {r.latestAnalysisScore ? "Analysis Score" : "Completeness"}
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-1">
                  <div className="flex justify-between text-[11px] text-zinc-500">
                    <span>Section Completeness</span>
                    <span>{r.completenessScore}%</span>
                  </div>
                  <ProgressBar value={r.completenessScore} color="emerald" />
                </div>

                {r.extractedSkills?.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {r.extractedSkills.slice(0, 7).map((sk) => (
                      <span
                        key={sk}
                        className="rounded-md bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-700 dark:text-zinc-300"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* All Resume Card Actions */}
              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/dashboard/resume/builder?id=${r.id}`}
                    className="rounded-lg bg-zinc-900 dark:bg-white px-3 py-1.5 font-medium text-white dark:text-zinc-900"
                  >
                    Edit / Build
                  </Link>
                  <Link
                    href={`/dashboard/resume/analysis?id=${r.id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5 font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  >
                    <BarChart3 className="w-3.5 h-3.5 text-indigo-500" /> Analyze
                  </Link>
                  <Link
                    href={`/dashboard/resume/analysis?id=${r.id}&tab=tailor`}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5 font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  >
                    <Wand2 className="w-3.5 h-3.5 text-emerald-500" /> Tailor
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDownloadTextOrPrint(r)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5 font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  >
                    <Download className="w-3.5 h-3.5" /> PDF
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  {!r.isPrimary && (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(r.id)}
                      className="p-1.5 text-zinc-400 hover:text-amber-500"
                      title="Set as primary resume"
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDuplicate(r.id)}
                    className="p-1.5 text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
                    title="Duplicate as new version"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRenaming(r);
                      setNewTitle(r.title);
                    }}
                    className="p-1.5 text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
                    title="Rename"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(r)}
                    className="p-1.5 text-zinc-400 hover:text-rose-600"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Rename Modal */}
      <Modal
        open={Boolean(renaming)}
        onClose={() => setRenaming(null)}
        title="Rename Resume"
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleRenameSubmit} className="space-y-4 text-xs">
          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRenaming(null)}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 font-semibold text-white dark:text-zinc-900"
            >
              Save Name
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete Resume Version?"
        description={`Permanently delete "${deleting?.title}" and its analysis history?`}
        maxWidth="max-w-sm"
      >
        <div className="flex justify-end gap-2 pt-2 text-xs">
          <button
            type="button"
            onClick={() => setDeleting(null)}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-2"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            className="rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 font-semibold text-white"
          >
            Delete Resume
          </button>
        </div>
      </Modal>
    </div>
  );
}
