"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  MapPin,
  Bookmark,
  BookmarkCheck,
  Share2,
  BarChart3,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  Upload,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  Card,
  Badge,
  Breadcrumbs,
  Modal,
  Skeleton,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";

interface JobDetailPayload {
  job: {
    id: number;
    title: string;
    company: string;
    companyLogo: string;
    location: string;
    workMode: string;
    jobType: string;
    experienceLevel: string;
    salaryLabel: string;
    sourceLabel: string;
    isLiveListing: boolean;
    externalUrl: string;
    description: string;
    responsibilities: string[];
    requiredSkills: string[];
    benefits: string[];
    deadline: string | null;
    postedLabel: string;
    matchScore: number | null;
    matchedSkills: string[];
    partialSkills: string[];
    missingSkills: string[];
    isSaved: boolean;
    applicationStatus: string | null;
  };
  userResumes: {
    id: number;
    title: string;
    targetRole: string;
    latestAnalysisScore: number;
    isPrimary: boolean;
  }[];
  userProfile: {
    name: string;
    email: string;
    phone: string;
    linkedinUrl: string;
    portfolioUrl: string;
  } | null;
}

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();

  const [data, setData] = useState<JobDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);

  // Match Analysis Modal
  const [matchModalOpen, setMatchModalOpen] = useState(false);

  // 4-Step Apply Workflow Modal (Section 16)
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyStep, setApplyStep] = useState(1);
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [uploadingNewResume, setUploadingNewResume] = useState(false);

  const [applicantName, setApplicantName] = useState("");
  const [applicantEmail, setApplicantEmail] = useState("");
  const [applicantPhone, setApplicantPhone] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    if (!params.id) return;
    fetch(`/api/jobs?id=${params.id}`)
      .then((r) => r.json())
      .then((d: JobDetailPayload) => {
        setData(d);
        const primary = d.userResumes?.find((r) => r.isPrimary) || d.userResumes?.[0];
        if (primary) setSelectedResumeId(primary.id);
        if (d.userProfile) {
          setApplicantName(d.userProfile.name);
          setApplicantEmail(d.userProfile.email);
          setApplicantPhone(d.userProfile.phone);
          setLinkedinUrl(d.userProfile.linkedinUrl);
          setPortfolioUrl(d.userProfile.portfolioUrl);
        }
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  async function handleSaveToggle() {
    if (!data) return;
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "job", jobId: data.job.id }),
    });
    const out = await res.json();
    if (res.ok) {
      setData({ ...data, job: { ...data.job, isSaved: out.saved } });
      toast({ title: out.saved ? "Saved job listing" : "Removed from Saved Jobs" });
    }
  }

  function handleShare() {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href);
      toast({ title: "Job link copied to clipboard" });
    }
  }

  async function handleInlineResumeUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !data) return;
    setUploadingNewResume(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("targetRole", data.job.title);
      const res = await fetch("/api/resumes/upload", { method: "POST", body: fd });
      const out = await res.json();
      if (res.ok && out.resume) {
        const nextList = [out.resume, ...data.userResumes];
        setData({ ...data, userResumes: nextList });
        setSelectedResumeId(out.resume.id);
        toast({ title: `Uploaded & selected ${file.name}` });
      } else {
        toast({ title: "Resume upload failed", description: out.error, variant: "error" });
      }
    } finally {
      setUploadingNewResume(false);
    }
  }

  async function handleSubmitInternalApplication() {
    if (!data) return;
    setSubmitError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: data.job.id,
          jobTitle: data.job.title,
          company: data.job.company,
          location: data.job.location,
          jobType: data.job.jobType,
          status: "Applied",
          applicationMode: "internal",
          resumeId: selectedResumeId,
          applicantName,
          applicantEmail,
          applicantPhone,
          linkedinUrl,
          portfolioUrl,
          coverLetter,
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        setSubmitError(out.error || "Could not submit application.");
        setSubmitting(false);
        return;
      }
      setSubmittedSuccess(true);
      setData({
        ...data,
        job: { ...data.job, applicationStatus: "Applied" },
      });
      toast({
        title: "Application Saved to Tracker!",
        description: `${data.job.title} at ${data.job.company} is now tracked as Applied.`,
      });
    } catch {
      setSubmitError("Network error submitting application.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleExternalApplyAndTrack() {
    if (!data) return;
    window.open(data.job.externalUrl, "_blank", "noopener,noreferrer");
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId: data.job.id,
        jobTitle: data.job.title,
        company: data.job.company,
        location: data.job.location,
        jobType: data.job.jobType,
        status: "Applied",
        applicationMode: "external",
        notes: `Opened external portal: ${data.job.externalUrl}`,
      }),
    });
    if (res.ok) {
      setData({
        ...data,
        job: { ...data.job, applicationStatus: "Applied" },
      });
      toast({
        title: "External portal opened & logged in Tracker",
        description: "Update status anytime in Applications.",
      });
    }
  }

  if (loading || !data || !data.job) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const { job } = data;
  const isExternal = Boolean(job.externalUrl);

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Find Jobs", href: "/dashboard/jobs" },
          { label: `${job.title} — ${job.company}` },
        ]}
      />

      {/* Job Header Card */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-zinc-900 dark:bg-zinc-800 text-sm font-bold text-white">
              {job.companyLogo || job.company.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="amber">{job.sourceLabel}</Badge>
                <Badge variant="neutral" className="capitalize">
                  {job.jobType}
                </Badge>
                <Badge variant="neutral" className="capitalize">
                  {job.workMode}
                </Badge>
                {job.matchScore !== null && (
                  <Badge variant={job.matchScore >= 70 ? "emerald" : "indigo"}>
                    {job.matchScore}% Skill Match
                  </Badge>
                )}
              </div>
              <h1 className="mt-2.5 text-2xl font-semibold tracking-tight">{job.title}</h1>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 flex flex-wrap items-center gap-2">
                <span className="font-medium text-zinc-900 dark:text-zinc-200">{job.company}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {job.location}
                </span>
                <span>•</span>
                <span>{job.salaryLabel}</span>
              </p>
            </div>
          </div>

          {/* 5 Working Actions: Apply, Save, Share, Analyze Match, Ask AI */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {job.applicationStatus ? (
              <Link
                href="/dashboard/applications"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white"
              >
                <CheckCircle2 className="w-4 h-4" /> Tracked: {job.applicationStatus}
              </Link>
            ) : isExternal ? (
              <button
                type="button"
                onClick={handleExternalApplyAndTrack}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white px-4 py-2.5 text-xs font-semibold text-white dark:text-zinc-900"
              >
                Apply on External Site <ExternalLink className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setApplyStep(1);
                  setSubmittedSuccess(false);
                  setSubmitError("");
                  setApplyOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 text-xs font-semibold text-white shadow-xs"
              >
                Apply via Career X
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveToggle}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              {job.isSaved ? (
                <BookmarkCheck className="w-3.5 h-3.5 text-indigo-600" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
              {job.isSaved ? "Saved" : "Save"}
            </button>

            <button
              type="button"
              onClick={() => setMatchModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <BarChart3 className="w-3.5 h-3.5 text-emerald-600" /> Analyze match
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-2.5 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <Share2 className="w-3.5 h-3.5" /> Share
            </button>

            <Link
              href={`/dashboard/mentor?prompt=${encodeURIComponent(
                `Help me prepare to apply and interview for ${job.title} at ${job.company}`
              )}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/10 px-3.5 py-2.5 text-xs font-medium text-indigo-700 dark:text-indigo-300"
            >
              <Sparkles className="w-3.5 h-3.5" /> Ask AI
            </Link>
          </div>
        </div>

        {isExternal && (
          <p className="mt-4 text-xs text-zinc-500 flex items-center gap-1.5">
            <ExternalLink className="w-3.5 h-3.5" />
            External Company Portal: Clicking &ldquo;Apply on External Site&rdquo; opens{" "}
            <code className="text-[11px]">{job.externalUrl}</code> in a new tab and logs it in your
            Application Tracker.
          </p>
        )}
      </Card>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2 space-y-6">
          <div>
            <h2 className="text-sm font-semibold mb-2">Role Overview</h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {job.description}
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold mb-2.5">Key Responsibilities</h2>
            <ul className="space-y-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              {job.responsibilities.map((r, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-indigo-500 shrink-0" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          {job.benefits.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold mb-2.5">Benefits & Perks</h2>
              <div className="flex flex-wrap gap-2">
                {job.benefits.map((b) => (
                  <Badge key={b} variant="neutral">
                    {b}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold mb-2.5">Required Skills</h2>
            <div className="flex flex-wrap gap-1.5">
              {job.requiredSkills.map((s) => {
                const isMatched = job.matchedSkills.includes(s);
                return (
                  <Badge key={s} variant={isMatched ? "emerald" : "neutral"}>
                    {s} {isMatched ? "✓" : ""}
                  </Badge>
                );
              })}
            </div>
          </div>

          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-500">Experience Level</span>
              <span className="font-medium">{job.experienceLevel}</span>
            </div>
            {job.deadline && (
              <div className="flex justify-between">
                <span className="text-zinc-500">Application Window</span>
                <span className="font-medium">{job.deadline}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-zinc-500">Listing Type</span>
              <span className="font-medium">{job.sourceLabel}</span>
            </div>
          </div>

          <Link
            href={`/dashboard/resume/analysis?jobTitle=${encodeURIComponent(job.title)}`}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 py-2.5 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            Tailor Resume for This Role →
          </Link>
        </Card>
      </div>

      {/* ANALYZE MATCH MODAL */}
      <Modal
        open={matchModalOpen}
        onClose={() => setMatchModalOpen(false)}
        title={`Skill Match Breakdown (${job.matchScore ?? 50}%)`}
        description={`Comparing your logged Career X skills against ${job.title} at ${job.company}.`}
      >
        <div className="space-y-4 text-xs">
          <div>
            <p className="font-semibold text-emerald-600 mb-1.5">
              Matched Skills ({job.matchedSkills.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {job.matchedSkills.length > 0 ? (
                job.matchedSkills.map((s) => (
                  <Badge key={s} variant="emerald">
                    {s}
                  </Badge>
                ))
              ) : (
                <span className="text-zinc-500">None yet</span>
              )}
            </div>
          </div>

          {job.partialSkills.length > 0 && (
            <div>
              <p className="font-semibold text-amber-600 mb-1.5">
                Developing / Partial ({job.partialSkills.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {job.partialSkills.map((s) => (
                  <Badge key={s} variant="amber">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="font-semibold text-rose-600 mb-1.5">
              Missing Skills ({job.missingSkills.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {job.missingSkills.length > 0 ? (
                job.missingSkills.map((s) => (
                  <Badge key={s} variant="rose">
                    {s}
                  </Badge>
                ))
              ) : (
                <Badge variant="emerald">Zero missing skills!</Badge>
              )}
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2">
            <Link
              href="/dashboard/skills"
              className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 font-medium text-white dark:text-zinc-900"
            >
              Update Skills / Add to Roadmap
            </Link>
          </div>
        </div>
      </Modal>

      {/* 4-STEP INTERNAL APPLY WORKFLOW MODAL (Section 16) */}
      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={
          submittedSuccess
            ? "Application Confirmed & Logged"
            : `Apply — ${job.title} (${job.company})`
        }
        description={
          submittedSuccess
            ? undefined
            : `Step ${applyStep} of 4 • Internal Career X Application Workflow`
        }
        maxWidth="max-w-xl"
      >
        {submittedSuccess ? (
          <div className="py-4 text-center space-y-4">
            <CheckCircle2 className="w-11 h-11 text-emerald-500 mx-auto" />
            <div>
              <h3 className="text-base font-semibold">
                Application Saved as &ldquo;Applied&rdquo;
              </h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-md mx-auto">
                Your submission for <strong>{job.title}</strong> at <strong>{job.company}</strong>{" "}
                has been persisted to your Application Tracker with today&apos;s timestamp.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setApplyOpen(false);
                  router.push("/dashboard/applications");
                }}
                className="rounded-xl bg-zinc-900 dark:bg-white px-5 py-2.5 text-xs font-semibold text-white dark:text-zinc-900"
              >
                Open Application Tracker
              </button>
              <button
                type="button"
                onClick={() => setApplyOpen(false)}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-2.5 text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {submitError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {/* STEP 1: JOB REVIEW */}
            {applyStep === 1 && (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-1.5">
                  <p className="font-semibold text-sm">{job.title}</p>
                  <p className="text-zinc-500">
                    {job.company} • {job.location} ({job.workMode}) • {job.salaryLabel}
                  </p>
                  <p className="text-indigo-600 dark:text-indigo-400 font-medium pt-1">
                    Calculated Match: {job.matchScore ?? 60}% • Mode: Internal Career X Submission
                  </p>
                </div>
                <p className="text-zinc-500 leading-relaxed">
                  Note: Because this is a {job.sourceLabel}, submitting saves a verified application
                  record inside your Career X Application Tracker for full pipeline management.
                </p>
              </div>
            )}

            {/* STEP 2: RESUME SELECTION */}
            {applyStep === 2 && (
              <div className="space-y-3 text-xs">
                <p className="font-medium">Select a resume from Resume Studio or upload a new file:</p>
                {data.userResumes.length > 0 ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {data.userResumes.map((r) => (
                      <label
                        key={r.id}
                        className={`flex items-center justify-between rounded-xl border p-3 cursor-pointer ${
                          selectedResumeId === r.id
                            ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-500/10"
                            : "border-zinc-200 dark:border-zinc-800"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="radio"
                            name="resumeSelect"
                            checked={selectedResumeId === r.id}
                            onChange={() => setSelectedResumeId(r.id)}
                          />
                          <div>
                            <p className="font-semibold">{r.title}</p>
                            <p className="text-[11px] text-zinc-500">
                              Target: {r.targetRole}
                            </p>
                          </div>
                        </div>
                        {r.latestAnalysisScore > 0 && (
                          <Badge variant="emerald">{r.latestAnalysisScore}/100</Badge>
                        )}
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="text-zinc-500">No saved resumes yet—upload one below or build one in Resume Studio.</p>
                )}

                <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 p-3 cursor-pointer hover:border-indigo-400">
                  <Upload className="w-4 h-4 text-indigo-600" />
                  <span className="font-medium">
                    {uploadingNewResume ? "Uploading & parsing..." : "Upload new PDF/DOCX resume"}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={handleInlineResumeUpload}
                    className="hidden"
                  />
                </label>
              </div>
            )}

            {/* STEP 3: APPLICANT INFORMATION */}
            {applyStep === 3 && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={applicantName}
                      onChange={(e) => setApplicantName(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Email *</label>
                    <input
                      type="email"
                      required
                      value={applicantEmail}
                      onChange={(e) => setApplicantEmail(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-medium mb-1">Phone</label>
                    <input
                      type="text"
                      value={applicantPhone}
                      onChange={(e) => setApplicantPhone(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">LinkedIn URL</label>
                    <input
                      type="text"
                      value={linkedinUrl}
                      onChange={(e) => setLinkedinUrl(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Portfolio / GitHub</label>
                    <input
                      type="text"
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-medium mb-1">Cover Note (Optional)</label>
                  <textarea
                    rows={3}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Briefly highlight why your projects and skills align with this team..."
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
                  />
                </div>
              </div>
            )}

            {/* STEP 4: FINAL REVIEW & SUBMIT */}
            {applyStep === 4 && (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Target Role:</span>
                  <span className="font-semibold">{job.title} @ {job.company}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Applicant:</span>
                  <span className="font-medium">{applicantName} ({applicantEmail})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Selected Resume:</span>
                  <span className="font-medium">
                    {data.userResumes.find((r) => r.id === selectedResumeId)?.title ||
                      "Profile Application Only"}
                  </span>
                </div>
                {coverLetter && (
                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                    <span className="text-zinc-500 block mb-1">Cover Note:</span>
                    <p className="text-zinc-700 dark:text-zinc-300 line-clamp-3">{coverLetter}</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-zinc-200 dark:border-zinc-800">
              {applyStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setApplyStep(applyStep - 1)}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-2 text-xs font-medium"
                >
                  Back
                </button>
              ) : (
                <div />
              )}

              {applyStep < 4 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (applyStep === 3 && (!applicantName.trim() || !applicantEmail.trim())) {
                      setSubmitError("Name and email are required.");
                      return;
                    }
                    setSubmitError("");
                    setApplyStep(applyStep + 1);
                  }}
                  className="rounded-xl bg-zinc-900 dark:bg-white px-5 py-2 text-xs font-semibold text-white dark:text-zinc-900"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitInternalApplication}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm & Submit Application
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
