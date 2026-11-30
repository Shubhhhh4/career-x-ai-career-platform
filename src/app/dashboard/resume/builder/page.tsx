"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Save,
  Printer,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  History,
  CheckCircle2,
} from "lucide-react";
import {
  Card,
  Breadcrumbs,
  Modal,
  Skeleton,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";
import type { ResumeStructuredData } from "@/db/schema";

interface VersionItem {
  id: number;
  versionNumber: number;
  label: string;
  createdAt: string;
  structuredData: ResumeStructuredData;
}

function ResumeBuilderInner() {
  const searchParams = useSearchParams();
  const resumeIdParam = searchParams.get("id");
  const autoExport = searchParams.get("export") === "1";
  const { toast } = useToast();

  const [resumeId, setResumeId] = useState<number | null>(
    resumeIdParam ? Number(resumeIdParam) : null
  );
  const [title, setTitle] = useState("My ATS Resume");
  const [targetRole, setTargetRole] = useState("Full-Stack Software Engineer");
  const [data, setData] = useState<ResumeStructuredData | null>(null);
  const [versions, setVersions] = useState<VersionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSavedText, setLastSavedText] = useState("All changes saved");
  const [versionsOpen, setVersionsOpen] = useState(false);

  useEffect(() => {
    async function init() {
      if (resumeIdParam) {
        const res = await fetch(`/api/resumes?id=${resumeIdParam}`);
        const d = await res.json();
        if (d.resume) {
          setResumeId(d.resume.id);
          setTitle(d.resume.title);
          setTargetRole(d.resume.targetRole);
          setData(d.resume.structuredData);
          setVersions(d.versions || []);
          setLoading(false);
          if (autoExport) {
            setTimeout(() => window.print(), 600);
          }
          return;
        }
      }

      // Load primary resume or create one automatically
      const listRes = await fetch("/api/resumes");
      const listData = await listRes.json();
      if (listData.resumes?.[0]) {
        const first = listData.resumes[0];
        const res = await fetch(`/api/resumes?id=${first.id}`);
        const d = await res.json();
        setResumeId(first.id);
        setTitle(first.title);
        setTargetRole(first.targetRole);
        setData(d.resume.structuredData);
        setVersions(d.versions || []);
      } else {
        const createRes = await fetch("/api/resumes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "Career X ATS Resume" }),
        });
        const created = await createRes.json();
        if (created.resume) {
          setResumeId(created.resume.id);
          setTitle(created.resume.title);
          setTargetRole(created.resume.targetRole);
          setData(created.resume.structuredData);
        }
      }
      setLoading(false);
    }
    init();
  }, [resumeIdParam, autoExport]);

  // Debounced Autosave
  useEffect(() => {
    if (!resumeId || !data || loading) return;
    const handle = setTimeout(async () => {
      setLastSavedText("Autosaving...");
      await fetch("/api/resumes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: resumeId,
          title,
          targetRole,
          structuredData: data,
        }),
      });
      setLastSavedText("Autosaved");
    }, 1000);
    return () => clearTimeout(handle);
  }, [data, title, targetRole, resumeId, loading]);

  async function saveCheckpointSnapshot() {
    if (!resumeId || !data) return;
    setSaving(true);
    try {
      const res = await fetch("/api/resumes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: resumeId,
          title,
          targetRole,
          structuredData: data,
          saveVersionSnapshot: true,
        }),
      });
      if (res.ok) {
        toast({ title: "Saved version checkpoint!" });
        const refreshed = await fetch(`/api/resumes?id=${resumeId}`).then((r) => r.json());
        setVersions(refreshed.versions || []);
      }
    } finally {
      setSaving(false);
    }
  }

  function moveItem<T>(arr: T[], index: number, dir: -1 | 1): T[] {
    const next = [...arr];
    const target = index + dir;
    if (target < 0 || target >= next.length) return next;
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  }

  if (loading || !data) {
    return <Skeleton className="h-[600px] w-full" />;
  }

  const fontClass =
    data.settings.font === "serif"
      ? "font-serif"
      : data.settings.font === "mono"
        ? "font-mono"
        : "font-sans";

  const spacingClass =
    data.settings.spacing === "compact"
      ? "space-y-2.5 text-[11px]"
      : data.settings.spacing === "relaxed"
        ? "space-y-5 text-xs"
        : "space-y-3.5 text-xs";

  return (
    <div className="space-y-5">
      <Breadcrumbs
        items={[
          { label: "Resume Studio", href: "/dashboard/resume" },
          { label: "ATS Resume Builder" },
        ]}
      />

      {/* Top Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 py-1.5 text-sm font-semibold"
          />
          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" /> {lastSavedText}
          </span>
        </div>

        {/* Template, Font, Spacing & Export Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={data.settings.template}
            onChange={(e) =>
              setData({
                ...data,
                settings: {
                  ...data.settings,
                  template: e.target.value as "modern" | "classic" | "compact",
                },
              })
            }
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5"
          >
            <option value="modern">Modern ATS</option>
            <option value="classic">Executive Classic</option>
            <option value="compact">Compact Engineering</option>
          </select>

          <select
            value={data.settings.font}
            onChange={(e) =>
              setData({
                ...data,
                settings: {
                  ...data.settings,
                  font: e.target.value as "sans" | "serif" | "mono",
                },
              })
            }
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5"
          >
            <option value="sans">Sans-Serif</option>
            <option value="serif">Classic Serif</option>
            <option value="mono">Technical Mono</option>
          </select>

          <select
            value={data.settings.spacing}
            onChange={(e) =>
              setData({
                ...data,
                settings: {
                  ...data.settings,
                  spacing: e.target.value as "compact" | "normal" | "relaxed",
                },
              })
            }
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5"
          >
            <option value="compact">Compact Spacing</option>
            <option value="normal">Standard Spacing</option>
            <option value="relaxed">Relaxed Spacing</option>
          </select>

          <button
            type="button"
            onClick={() => setVersionsOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 font-medium"
          >
            <History className="w-3.5 h-3.5" /> Versions ({versions.length})
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={saveCheckpointSnapshot}
            className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 font-medium"
          >
            <Save className="w-3.5 h-3.5" /> Save Version
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-1.5 font-semibold text-white"
          >
            <Printer className="w-3.5 h-3.5" /> Export PDF
          </button>
        </div>
      </div>

      {/* Split Editor + Live ATS Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: STRUCTURED EDITOR */}
        <div className="xl:col-span-6 space-y-5">
          {/* 1. Personal Info & Links */}
          <Card className="p-5 space-y-3 text-xs">
            <h2 className="text-sm font-semibold">Personal Information & Links</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  ["fullName", "Full Name"],
                  ["email", "Email"],
                  ["phone", "Phone"],
                  ["location", "Location"],
                  ["linkedin", "LinkedIn URL"],
                  ["github", "GitHub URL"],
                  ["portfolio", "Portfolio URL"],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="block text-zinc-500 mb-1">{label}</label>
                  <input
                    type="text"
                    value={data.personal[field]}
                    onChange={(e) =>
                      setData({
                        ...data,
                        personal: { ...data.personal, [field]: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5"
                  />
                </div>
              ))}
            </div>
          </Card>

          {/* 2. Summary */}
          <Card className="p-5 space-y-2 text-xs">
            <h2 className="text-sm font-semibold">Professional Summary</h2>
            <textarea
              rows={3}
              value={data.summary}
              onChange={(e) => setData({ ...data, summary: e.target.value })}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2.5"
            />
          </Card>

          {/* 3. Skills */}
          <Card className="p-5 space-y-2 text-xs">
            <h2 className="text-sm font-semibold">Technical & Core Skills (comma-separated)</h2>
            <input
              type="text"
              value={data.skills.join(", ")}
              onChange={(e) =>
                setData({
                  ...data,
                  skills: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
            />
          </Card>

          {/* 4. Experience (Add / Remove / Reorder) */}
          <Card className="p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Experience & Internships</h2>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    experience: [
                      ...data.experience,
                      {
                        id: `exp-${Date.now()}`,
                        company: "Company Name",
                        role: "Software Engineering Intern",
                        duration: "Summer 2025",
                        location: "Remote",
                        bullets: ["Engineered key feature improving user speed by 25%."],
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 dark:bg-white px-2.5 py-1 font-medium text-white dark:text-zinc-900"
              >
                <Plus className="w-3 h-3" /> Add Role
              </button>
            </div>

            {data.experience.map((exp, idx) => (
              <div
                key={exp.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Role #{idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setData({ ...data, experience: moveItem(data.experience, idx, -1) })
                      }
                      className="p-1 text-zinc-400 hover:text-zinc-700"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setData({ ...data, experience: moveItem(data.experience, idx, 1) })
                      }
                      className="p-1 text-zinc-400 hover:text-zinc-700"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setData({
                          ...data,
                          experience: data.experience.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1 text-zinc-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={exp.role}
                    onChange={(e) => {
                      const next = [...data.experience];
                      next[idx] = { ...exp, role: e.target.value };
                      setData({ ...data, experience: next });
                    }}
                    placeholder="Role Title"
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) => {
                      const next = [...data.experience];
                      next[idx] = { ...exp, company: e.target.value };
                      setData({ ...data, experience: next });
                    }}
                    placeholder="Company"
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={exp.duration}
                    onChange={(e) => {
                      const next = [...data.experience];
                      next[idx] = { ...exp, duration: e.target.value };
                      setData({ ...data, experience: next });
                    }}
                    placeholder="Dates"
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={exp.location}
                    onChange={(e) => {
                      const next = [...data.experience];
                      next[idx] = { ...exp, location: e.target.value };
                      setData({ ...data, experience: next });
                    }}
                    placeholder="Location"
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1.5"
                  />
                </div>
                <textarea
                  rows={3}
                  value={exp.bullets.join("\n")}
                  onChange={(e) => {
                    const next = [...data.experience];
                    next[idx] = {
                      ...exp,
                      bullets: e.target.value.split("\n").filter((l) => l.trim().length > 0),
                    };
                    setData({ ...data, experience: next });
                  }}
                  placeholder="One achievement bullet per line..."
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent p-2"
                />
              </div>
            ))}
          </Card>

          {/* 5. Projects */}
          <Card className="p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Projects</h2>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    projects: [
                      ...data.projects,
                      {
                        id: `proj-${Date.now()}`,
                        name: "Project Title",
                        techStack: "TypeScript, PostgreSQL",
                        link: "github.com/username/repo",
                        bullets: ["Built end-to-end architecture with automated tests."],
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 dark:bg-white px-2.5 py-1 font-medium text-white dark:text-zinc-900"
              >
                <Plus className="w-3 h-3" /> Add Project
              </button>
            </div>

            {data.projects.map((proj, idx) => (
              <div
                key={proj.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2"
              >
                <div className="flex justify-between">
                  <span className="font-semibold">Project #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setData({
                        ...data,
                        projects: data.projects.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-zinc-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={proj.name}
                    onChange={(e) => {
                      const next = [...data.projects];
                      next[idx] = { ...proj, name: e.target.value };
                      setData({ ...data, projects: next });
                    }}
                    placeholder="Project Name"
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={proj.techStack}
                    onChange={(e) => {
                      const next = [...data.projects];
                      next[idx] = { ...proj, techStack: e.target.value };
                      setData({ ...data, projects: next });
                    }}
                    placeholder="Tech Stack"
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1.5"
                  />
                </div>
                <textarea
                  rows={2}
                  value={proj.bullets.join("\n")}
                  onChange={(e) => {
                    const next = [...data.projects];
                    next[idx] = {
                      ...proj,
                      bullets: e.target.value.split("\n").filter((l) => l.trim().length > 0),
                    };
                    setData({ ...data, projects: next });
                  }}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent p-2"
                />
              </div>
            ))}
          </Card>

          {/* 6. Education, Certifications, Achievements & Languages */}
          <Card className="p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Education, Certifications & Achievements</h2>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    education: [
                      ...data.education,
                      {
                        id: `edu-${Date.now()}`,
                        institution: "University",
                        degree: "B.S. in Computer Science",
                        specialization: "",
                        year: "2026",
                        gpa: "",
                      },
                    ],
                  })
                }
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-2 py-1"
              >
                + Education
              </button>
            </div>

            {data.education.map((edu, idx) => (
              <div key={edu.id} className="grid grid-cols-2 gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-2">
                <input
                  type="text"
                  value={edu.institution}
                  onChange={(e) => {
                    const next = [...data.education];
                    next[idx] = { ...edu, institution: e.target.value };
                    setData({ ...data, education: next });
                  }}
                  placeholder="University / College"
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={edu.degree}
                  onChange={(e) => {
                    const next = [...data.education];
                    next[idx] = { ...edu, degree: e.target.value };
                    setData({ ...data, education: next });
                  }}
                  placeholder="Degree"
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={edu.year}
                  onChange={(e) => {
                    const next = [...data.education];
                    next[idx] = { ...edu, year: e.target.value };
                    setData({ ...data, education: next });
                  }}
                  placeholder="Graduation Year"
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={edu.gpa}
                  onChange={(e) => {
                    const next = [...data.education];
                    next[idx] = { ...edu, gpa: e.target.value };
                    setData({ ...data, education: next });
                  }}
                  placeholder="GPA"
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1.5"
                />
              </div>
            ))}

            <div>
              <label className="block text-zinc-500 mb-1">Certifications (comma-separated)</label>
              <input
                type="text"
                value={data.certifications.join(", ")}
                onChange={(e) =>
                  setData({
                    ...data,
                    certifications: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1.5"
              />
            </div>

            <div>
              <label className="block text-zinc-500 mb-1">Achievements / Honors (comma-separated)</label>
              <input
                type="text"
                value={data.achievements.join(", ")}
                onChange={(e) =>
                  setData({
                    ...data,
                    achievements: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1.5"
              />
            </div>

            <div>
              <label className="block text-zinc-500 mb-1">Languages (comma-separated)</label>
              <input
                type="text"
                value={data.languages.join(", ")}
                onChange={(e) =>
                  setData({
                    ...data,
                    languages: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-2.5 py-1.5"
              />
            </div>
          </Card>
        </div>

        {/* RIGHT: LIVE ATS-FRIENDLY PRINTABLE RESUME SHEET */}
        <div className="xl:col-span-6 sticky top-20">
          <div
            id="resume-print-sheet"
            className={`rounded-2xl border border-zinc-200 bg-white text-zinc-900 p-8 shadow-lg ${fontClass} ${spacingClass}`}
          >
            {/* Header */}
            <div
              className={`pb-3 ${
                data.settings.template === "classic"
                  ? "text-center border-b-2 border-zinc-900"
                  : "border-b border-zinc-300"
              }`}
            >
              <h1 className="text-xl font-bold tracking-tight text-zinc-950">
                {data.personal.fullName || "Your Name"}
              </h1>
              <p className="mt-1 text-[11px] text-zinc-600 flex flex-wrap gap-x-2 gap-y-0.5">
                {[
                  data.personal.location,
                  data.personal.email,
                  data.personal.phone,
                  data.personal.linkedin,
                  data.personal.github,
                  data.personal.portfolio,
                ]
                  .filter(Boolean)
                  .join(" • ")}
              </p>
            </div>

            {/* Summary */}
            {data.summary && (
              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-900 mb-1">
                  Summary
                </h2>
                <p className="text-zinc-700 leading-relaxed">{data.summary}</p>
              </div>
            )}

            {/* Skills */}
            {data.skills.length > 0 && (
              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-900 mb-1">
                  Technical Skills
                </h2>
                <p className="text-zinc-800">{data.skills.join(" • ")}</p>
              </div>
            )}

            {/* Experience */}
            {data.experience.length > 0 && (
              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-900 mb-1.5">
                  Experience
                </h2>
                <div className="space-y-3">
                  {data.experience.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex justify-between font-semibold text-zinc-900">
                        <span>
                          {exp.role} — {exp.company}
                        </span>
                        <span className="text-[11px] text-zinc-600 font-normal">
                          {exp.duration} {exp.location ? `| ${exp.location}` : ""}
                        </span>
                      </div>
                      <ul className="list-disc pl-4 mt-1 space-y-0.5 text-zinc-700">
                        {exp.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Projects */}
            {data.projects.length > 0 && (
              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-900 mb-1.5">
                  Selected Projects
                </h2>
                <div className="space-y-2.5">
                  {data.projects.map((p) => (
                    <div key={p.id}>
                      <div className="flex justify-between font-semibold text-zinc-900">
                        <span>
                          {p.name}{" "}
                          {p.techStack && (
                            <span className="font-normal text-zinc-600">({p.techStack})</span>
                          )}
                        </span>
                        {p.link && (
                          <span className="text-[11px] font-normal text-zinc-500">{p.link}</span>
                        )}
                      </div>
                      <ul className="list-disc pl-4 mt-1 space-y-0.5 text-zinc-700">
                        {p.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Education */}
            {data.education.length > 0 && (
              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-900 mb-1">
                  Education
                </h2>
                {data.education.map((ed) => (
                  <div key={ed.id} className="flex justify-between text-zinc-800">
                    <span>
                      <strong>{ed.institution}</strong> — {ed.degree}{" "}
                      {ed.gpa ? `(GPA: ${ed.gpa})` : ""}
                    </span>
                    <span className="text-zinc-600">{ed.year}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Certifications / Achievements / Languages */}
            {(data.certifications.length > 0 ||
              data.achievements.length > 0 ||
              data.languages.length > 0) && (
              <div className="space-y-1 text-zinc-700">
                {data.certifications.length > 0 && (
                  <p>
                    <strong className="text-zinc-900">Certifications:</strong>{" "}
                    {data.certifications.join(", ")}
                  </p>
                )}
                {data.achievements.length > 0 && (
                  <p>
                    <strong className="text-zinc-900">Honors & Achievements:</strong>{" "}
                    {data.achievements.join(", ")}
                  </p>
                )}
                {data.languages.length > 0 && (
                  <p>
                    <strong className="text-zinc-900">Languages:</strong>{" "}
                    {data.languages.join(", ")}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Version Snapshots Modal */}
      <Modal
        open={versionsOpen}
        onClose={() => setVersionsOpen(false)}
        title="Saved Resume Versions"
        description="Restore any previous version snapshot into the editor."
      >
        <div className="space-y-2 text-xs">
          {versions.length === 0 ? (
            <p className="text-zinc-500">No snapshots saved yet.</p>
          ) : (
            versions.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 p-3"
              >
                <div>
                  <p className="font-semibold">
                    v{v.versionNumber} — {v.label}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {new Date(v.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setData(v.structuredData);
                    setVersionsOpen(false);
                    toast({ title: `Restored v${v.versionNumber}` });
                  }}
                  className="rounded-lg bg-zinc-900 dark:bg-white px-3 py-1.5 font-medium text-white dark:text-zinc-900"
                >
                  Restore
                </button>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}

export default function ResumeBuilderPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[600px] w-full" />}>
      <ResumeBuilderInner />
    </Suspense>
  );
}
