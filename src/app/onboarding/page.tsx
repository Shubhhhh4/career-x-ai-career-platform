"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Upload,
  Loader2,
  Plus,
  X,
  Sparkles,
} from "lucide-react";
import { CareerXLogo, Card, ProgressBar, Badge } from "@/components/ui/primitives";
import { ThemeToggleButton, useToast } from "@/components/providers/app-providers";

const STATUS_OPTIONS = [
  { id: "student", label: "College Student", desc: "Currently pursuing an undergraduate or graduate degree" },
  { id: "fresher", label: "Recent Graduate / Fresher", desc: "Graduated and seeking first full-time engineering/tech role" },
  { id: "job_seeker", label: "Internship / Entry-Level Seeker", desc: "Actively interviewing for internships or junior positions" },
  { id: "employed", label: "Early-Career Professional", desc: "Working and leveling up for next career milestone" },
  { id: "career_switcher", label: "Career Switcher", desc: "Transitioning into tech, data, design, or product from another field" },
];

const INTEREST_OPTIONS = [
  "AI/ML",
  "Software Engineering",
  "Data & Analytics",
  "Cybersecurity",
  "Cloud & DevOps",
  "Product Management",
  "UI/UX Design",
  "FinTech & Systems",
];

const SUGGESTED_SKILLS = [
  "TypeScript",
  "JavaScript",
  "Python",
  "React",
  "Next.js",
  "Node.js",
  "SQL",
  "PostgreSQL",
  "Git",
  "Docker",
  "Linux",
  "AWS",
  "Figma",
  "UI/UX Design",
  "Machine Learning",
  "Problem Solving",
  "Communication",
];

export default function OnboardingPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [loadingInit, setLoadingInit] = useState(true);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(1);

  // Step 1: Personal
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  // Step 2: Education
  const [institution, setInstitution] = useState("");
  const [degree, setDegree] = useState("B.S. in Computer Science");
  const [specialization, setSpecialization] = useState("");
  const [graduationYear, setGraduationYear] = useState("2026");

  // Step 3: Status
  const [currentStatus, setCurrentStatus] = useState("student");

  // Step 4: Skills
  const [skills, setSkills] = useState<{ skillName: string; proficiency: string; category: string }[]>([
    { skillName: "Python", proficiency: "intermediate", category: "technical" },
    { skillName: "Git", proficiency: "intermediate", category: "tools" },
  ]);
  const [customSkill, setCustomSkill] = useState("");
  const [customProficiency, setCustomProficiency] = useState("intermediate");

  // Step 5: Interests & Goals
  const [interests, setInterests] = useState<string[]>(["Software Engineering", "AI/ML"]);
  const [targetRole, setTargetRole] = useState("Full-Stack Software Engineer");
  const [targetRoleSlug, setTargetRoleSlug] = useState("full-stack-software-engineer");
  const [preferredIndustries, setPreferredIndustries] = useState("Technology & SaaS, AI");
  const [learningStyle, setLearningStyle] = useState("hands-on");
  const [careerGoals, setCareerGoals] = useState("");
  const [availableRoles, setAvailableRoles] = useState<{ slug: string; title: string; category: string }[]>([]);

  // Step 6: Optional Resume Upload
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadedResumeName, setUploadedResumeName] = useState("");

  useEffect(() => {
    fetch("/api/onboarding")
      .then(async (r) => {
        if (r.status === 401) {
          router.replace("/login?next=/onboarding");
          return;
        }
        const d = await r.json();
        if (d.user) {
          setName(d.user.name || "");
          if (d.user.onboardingStep && d.user.onboardingStep <= 6 && !d.user.onboardingCompleted) {
            setStep(d.user.onboardingStep);
          }
          if (d.user.profile) {
            setLocation(d.user.profile.location || "");
            setAvatarUrl(d.user.profile.avatarUrl || "");
            setCurrentStatus(d.user.profile.currentStatus || "student");
            setTargetRole(d.user.profile.targetRole || "Full-Stack Software Engineer");
            setTargetRoleSlug(d.user.profile.targetRoleSlug || "full-stack-software-engineer");
            if (d.user.profile.interests?.length) setInterests(d.user.profile.interests);
            if (d.user.profile.careerGoals) setCareerGoals(d.user.profile.careerGoals);
            if (d.user.profile.learningStyle) setLearningStyle(d.user.profile.learningStyle);
          }
        }
        if (d.education) {
          setInstitution(d.education.institution || "");
          setDegree(d.education.degree || "B.S. in Computer Science");
          setSpecialization(d.education.specialization || "");
          if (d.education.graduationYear) setGraduationYear(String(d.education.graduationYear));
        }
        if (d.skills?.length > 0) {
          setSkills(
            d.skills.map((s: { skillName: string; proficiency: string; category: string }) => ({
              skillName: s.skillName,
              proficiency: s.proficiency,
              category: s.category,
            }))
          );
        }
        if (d.availableRoles) setAvailableRoles(d.availableRoles);
      })
      .finally(() => setLoadingInit(false));
  }, [router]);

  async function persistStep(nextStep: number, complete = false) {
    setSaving(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: nextStep,
          complete,
          name,
          location,
          avatarUrl,
          currentStatus,
          education: {
            institution,
            degree,
            specialization,
            graduationYear,
          },
          skills,
          interests,
          targetRole,
          targetRoleSlug,
          preferredRoles: [targetRole],
          preferredIndustries: preferredIndustries
            .split(",")
            .map((i) => i.trim())
            .filter(Boolean),
          learningStyle,
          careerGoals,
          graduationYear,
        }),
      });
      if (!res.ok) {
        toast({ title: "Could not save progress", variant: "error" });
        return;
      }
      if (complete) {
        toast({
          title: "Career X Workspace Ready!",
          description: "Your personalized roadmap and skill-gap analysis are live.",
        });
        router.push("/dashboard");
      } else {
        setStep(nextStep);
      }
    } finally {
      setSaving(false);
    }
  }

  function addSkillChip(skillName: string, proficiency = "intermediate") {
    if (!skillName.trim()) return;
    if (skills.some((s) => s.skillName.toLowerCase() === skillName.trim().toLowerCase())) return;
    setSkills([...skills, { skillName: skillName.trim(), proficiency, category: "technical" }]);
    setCustomSkill("");
  }

  async function handleResumeUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingResume(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("targetRole", targetRole);
      const res = await fetch("/api/resumes/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Resume upload notice", description: data.error, variant: "error" });
      } else {
        setUploadedResumeName(file.name);
        toast({
          title: "Resume parsed & analyzed!",
          description: `Extracted ${data.resume?.extractedSkills?.length || 0} skills automatically.`,
        });
      }
    } catch {
      toast({ title: "Upload failed", variant: "error" });
    } finally {
      setUploadingResume(false);
    }
  }

  if (loadingInit) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] dark:bg-[#09090B]">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#09090B]">
      <header className="flex items-center justify-between px-6 py-4 max-w-5xl w-full mx-auto">
        <CareerXLogo href="/" />
        <div className="flex items-center gap-3">
          <span className="text-xs text-zinc-500">Step {step} of 6</span>
          <ThemeToggleButton compact />
        </div>
      </header>

      <div className="flex-1 flex flex-col items-center px-4 py-6 max-w-2xl w-full mx-auto">
        <ProgressBar value={(step / 6) * 100} className="mb-8" />

        <Card className="w-full p-6 sm:p-8">
          {/* STEP 1: PERSONAL */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <Badge variant="indigo">Step 1 • Personal Profile</Badge>
                <h1 className="mt-2 text-xl font-semibold">Let&apos;s personalize your workspace</h1>
                <p className="text-xs text-zinc-500 mt-1">
                  Your progress saves automatically at every step.
                </p>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">Full name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">City / Country (or Remote preference)</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Austin, TX • Open to Remote"
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Optional Avatar URL</label>
                  <input
                    type="url"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://... (leave blank for clean initials)"
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: EDUCATION */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <Badge variant="indigo">Step 2 • Education</Badge>
                <h1 className="mt-2 text-xl font-semibold">Your academic background</h1>
                <p className="text-xs text-zinc-500 mt-1">
                  Helps calibrate internships, graduate cohorts, and entry-level roles.
                </p>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">College / University</label>
                  <input
                    type="text"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="e.g., Georgia Institute of Technology"
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1.5">Degree</label>
                    <input
                      type="text"
                      value={degree}
                      onChange={(e) => setDegree(e.target.value)}
                      placeholder="B.S. / B.Tech / M.S."
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1.5">Graduation Year</label>
                    <input
                      type="number"
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      placeholder="2026"
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Major / Specialization</label>
                  <input
                    type="text"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder="e.g., Computer Science & Artificial Intelligence"
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: STATUS */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <Badge variant="indigo">Step 3 • Current Stage</Badge>
                <h1 className="mt-2 text-xl font-semibold">Where are you in your journey?</h1>
              </div>
              <div className="space-y-2.5">
                {STATUS_OPTIONS.map((opt) => {
                  const selected = currentStatus === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCurrentStatus(opt.id)}
                      className={`w-full text-left rounded-xl border p-4 transition-all ${
                        selected
                          ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-500/10"
                          : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{opt.label}</span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: SKILLS */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <Badge variant="indigo">Step 4 • Skills & Proficiency</Badge>
                <h1 className="mt-2 text-xl font-semibold">What skills do you already have?</h1>
                <p className="text-xs text-zinc-500 mt-1">
                  Select or add skills and set honest proficiency levels for accurate gap scoring.
                </p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkillChip(customSkill, customProficiency);
                    }
                  }}
                  placeholder="Add skill (e.g., Java, C++, Tableau)..."
                  className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
                />
                <select
                  value={customProficiency}
                  onChange={(e) => setCustomProficiency(e.target.value)}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-2 text-xs"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="expert">Expert</option>
                </select>
                <button
                  type="button"
                  onClick={() => addSkillChip(customSkill, customProficiency)}
                  className="inline-flex items-center gap-1 rounded-xl bg-zinc-900 dark:bg-white px-3 py-2 text-xs font-medium text-white dark:text-zinc-900"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_SKILLS.map((sg) => {
                  const active = skills.some((s) => s.skillName.toLowerCase() === sg.toLowerCase());
                  return (
                    <button
                      key={sg}
                      type="button"
                      onClick={() => addSkillChip(sg)}
                      disabled={active}
                      className={`rounded-lg px-2.5 py-1 text-xs border transition-colors ${
                        active
                          ? "border-indigo-300 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30"
                          : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      }`}
                    >
                      + {sg}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {skills.map((sk, i) => (
                  <div
                    key={sk.skillName}
                    className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2"
                  >
                    <span className="text-xs font-medium">{sk.skillName}</span>
                    <div className="flex items-center gap-2">
                      <select
                        value={sk.proficiency}
                        onChange={(e) => {
                          const next = [...skills];
                          next[i] = { ...next[i], proficiency: e.target.value };
                          setSkills(next);
                        }}
                        className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent px-2 py-1 text-xs"
                      >
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                        <option value="expert">Expert</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setSkills(skills.filter((_, idx) => idx !== i))}
                        className="text-zinc-400 hover:text-rose-500"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 5: INTERESTS & CAREER GOALS */}
          {step === 5 && (
            <div className="space-y-5">
              <div>
                <Badge variant="indigo">Step 5 • Interests & Target Role</Badge>
                <h1 className="mt-2 text-xl font-semibold">Define your target direction</h1>
              </div>

              <div>
                <label className="block text-xs font-medium mb-2">Core Interests</label>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((interest) => {
                    const selected = interests.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() =>
                          setInterests(
                            selected
                              ? interests.filter((x) => x !== interest)
                              : [...interests, interest]
                          )
                        }
                        className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                            : "border-zinc-200 dark:border-zinc-800"
                        }`}
                      >
                        {interest}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5">Primary Target Career Role</label>
                <select
                  value={targetRoleSlug}
                  onChange={(e) => {
                    const slug = e.target.value;
                    setTargetRoleSlug(slug);
                    const found = availableRoles.find((r) => r.slug === slug);
                    if (found) setTargetRole(found.title);
                  }}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm"
                >
                  {availableRoles.map((r) => (
                    <option key={r.slug} value={r.slug}>
                      {r.title} ({r.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">Preferred Industries</label>
                  <input
                    type="text"
                    value={preferredIndustries}
                    onChange={(e) => setPreferredIndustries(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Preferred Learning Style</label>
                  <select
                    value={learningStyle}
                    onChange={(e) => setLearningStyle(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
                  >
                    <option value="hands-on">Project-Based & Hands-On Labs</option>
                    <option value="structured">Structured Courses & Documentation</option>
                    <option value="mixed">Balanced Theory + Capstone Projects</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5">6–12 Month Career Goal</label>
                <textarea
                  rows={2}
                  value={careerGoals}
                  onChange={(e) => setCareerGoals(e.target.value)}
                  placeholder="e.g., Ship 2 production portfolio projects and land a Summer/New-Grad SWE offer."
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs"
                />
              </div>
            </div>
          )}

          {/* STEP 6: OPTIONAL RESUME + COMPLETION */}
          {step === 6 && (
            <div className="space-y-5">
              <div>
                <Badge variant="emerald">Final Step • Resume & Launch</Badge>
                <h1 className="mt-2 text-xl font-semibold">Upload a resume or launch right in</h1>
                <p className="text-xs text-zinc-500 mt-1">
                  Optional: upload a PDF, DOCX, or TXT resume now to auto-extract skills and score
                  ATS readability—or skip and build one inside Resume Studio.
                </p>
              </div>

              <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-200 dark:border-zinc-800 p-8 cursor-pointer hover:border-indigo-400 transition-colors">
                <Upload className="w-7 h-7 text-indigo-600 mb-2" />
                <span className="text-xs font-semibold">
                  {uploadingResume
                    ? "Parsing & scoring resume..."
                    : uploadedResumeName
                      ? `Uploaded: ${uploadedResumeName}`
                      : "Click to upload PDF, DOCX, or TXT (Max 5 MB)"}
                </span>
                <span className="text-[11px] text-zinc-500 mt-1">
                  Or skip this step and launch your roadmap immediately
                </span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={handleResumeUpload}
                  className="hidden"
                />
              </label>

              <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-500/25 bg-indigo-50/40 dark:bg-indigo-500/10 p-4 space-y-1.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-indigo-700 dark:text-indigo-300">
                  <Sparkles className="w-4 h-4" /> Ready to generate for {name || "you"}:
                </div>
                <p className="text-zinc-600 dark:text-zinc-300">
                  • Target Track: <strong>{targetRole}</strong> • <strong>{skills.length}</strong>{" "}
                  logged skills • Custom phased AI roadmap
                </p>
              </div>
            </div>
          )}

          {/* WIZARD FOOTER CONTROLS */}
          <div className="mt-8 pt-5 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            ) : (
              <div />
            )}

            {step < 6 ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => persistStep(step + 1, false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white px-5 py-2.5 text-xs font-medium text-white dark:text-zinc-900 hover:opacity-90 disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save & Continue"}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving || uploadingResume}
                onClick={() => persistStep(6, true)}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-6 py-2.5 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Building Workspace...
                  </>
                ) : (
                  <>
                    Complete & Open Dashboard <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
