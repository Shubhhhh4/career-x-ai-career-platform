"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Upload,
  CheckCircle2,
  AlertCircle,
  FileText,
  ArrowRight,
  Loader2,
} from "lucide-react";
import {
  Card,
  Badge,
  Breadcrumbs,
  ProgressBar,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";

interface ParsedResult {
  resume: {
    id: number;
    title: string;
    fileName: string;
    extractedSkills: string[];
    completenessScore: number;
    rawText: string;
  };
  analysis: {
    overallScore: number;
    atsReadabilityScore: number;
    matchedKeywords: string[];
    missingKeywords: string[];
  };
}

export default function ResumeUploadPage() {
  const { toast } = useToast();

  const [targetRole, setTargetRole] = useState("Full-Stack Software Engineer");
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ParsedResult | null>(null);

  async function processFile(file: File) {
    setError("");
    setResult(null);

    if (file.size > 5 * 1024 * 1024) {
      setError("File exceeds the 5 MB limit. Please upload a smaller PDF, DOCX, or TXT file.");
      return;
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!["pdf", "docx", "txt", "md"].includes(ext)) {
      setError("Unsupported file type. Please select a .pdf, .docx, or .txt document.");
      return;
    }

    setUploading(true);
    setProgress(35);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("targetRole", targetRole);

      const timer = setInterval(() => {
        setProgress((p) => (p < 85 ? p + 15 : p));
      }, 250);

      const res = await fetch("/api/resumes/upload", {
        method: "POST",
        body: fd,
      });
      clearInterval(timer);
      setProgress(100);

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not parse uploaded file.");
        setUploading(false);
        return;
      }

      setResult(data);
      toast({
        title: "Resume uploaded & parsed!",
        description: `Initial quality score: ${data.analysis.overallScore}/100`,
      });
    } catch {
      setError("Network error while uploading file.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <Breadcrumbs
        items={[
          { label: "Resume Studio", href: "/dashboard/resume" },
          { label: "Upload & Parse Resume" },
        ]}
      />

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Upload & Parse Resume</h1>
        <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          Supports text-based PDF (.pdf), Word (.docx), and Plain Text (.txt) files up to 5 MB.
        </p>
      </div>

      <Card className="p-6 sm:p-8 space-y-5">
        <div>
          <label className="block text-xs font-medium mb-1.5">
            Target Career Role for Initial Scoring
          </label>
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g., Full-Stack Software Engineer, Data Analyst..."
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        {/* Drag & Drop Zone */}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const file = e.dataTransfer.files?.[0];
            if (file) processFile(file);
          }}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-all ${
            dragActive
              ? "border-indigo-500 bg-indigo-50/60 dark:bg-indigo-500/10"
              : "border-zinc-200 dark:border-zinc-800 hover:border-indigo-400"
          }`}
        >
          {uploading ? (
            <Loader2 className="w-9 h-9 text-indigo-600 animate-spin mb-3" />
          ) : (
            <Upload className="w-9 h-9 text-indigo-600 mb-3" />
          )}
          <p className="text-sm font-semibold">
            {uploading
              ? "Extracting text, skills & ATS metrics..."
              : "Drag & drop your resume here, or click to browse"}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            Accepted formats: PDF, DOCX, TXT • Maximum size: 5 MB
          </p>
          <input
            type="file"
            accept=".pdf,.docx,.txt,.md"
            disabled={uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processFile(file);
            }}
            className="hidden"
          />
        </label>

        {uploading && <ProgressBar value={progress} />}

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Could not parse file</p>
              <p className="mt-0.5 leading-relaxed">{error}</p>
            </div>
          </div>
        )}

        {result && (
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-500/5 p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold">{result.resume.fileName}</h3>
                  <p className="text-xs text-zinc-500">
                    Saved to Resume Studio & synced skills to your profile
                  </p>
                </div>
              </div>
              <Badge variant="emerald">Score: {result.analysis.overallScore}/100</Badge>
            </div>

            <div>
              <p className="text-xs font-medium mb-1.5">
                Extracted Skills ({result.resume.extractedSkills.length}):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {result.resume.extractedSkills.length > 0 ? (
                  result.resume.extractedSkills.map((s) => (
                    <Badge key={s} variant="indigo">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-zinc-500">
                    No catalog technical skills matched automatically—edit in Builder.
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 max-h-36 overflow-y-auto">
              <p className="text-[11px] font-semibold text-zinc-400 mb-1 flex items-center gap-1">
                <FileText className="w-3 h-3" /> Extracted Text Preview
              </p>
              <pre className="text-[11px] text-zinc-600 dark:text-zinc-300 whitespace-pre-wrap font-sans">
                {result.resume.rawText.slice(0, 500)}
                {result.resume.rawText.length > 500 ? "..." : ""}
              </pre>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                href={`/dashboard/resume/analysis?id=${result.resume.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-zinc-900"
              >
                Open Full Analysis & Suggestions <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href={`/dashboard/resume/builder?id=${result.resume.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-2 text-xs font-medium"
              >
                Edit in Resume Builder
              </Link>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
