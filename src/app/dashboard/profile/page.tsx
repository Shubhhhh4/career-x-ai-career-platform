"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Save,
  Upload,
  Plus,
  X,
  FileText,
  Loader2,
} from "lucide-react";
import {
  Card,
  Badge,
  Skeleton,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";

interface SkillEntry {
  id: number;
  skillName: string;
  proficiency: string;
}

export default function ProfilePage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const [currentStatus, setCurrentStatus] = useState("student");
  const [targetRole, setTargetRole] = useState("");
  const [careerGoals, setCareerGoals] = useState("");
  const [experienceSummary, setExperienceSummary] = useState("");
  const [interests, setInterests] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");

  // Education
  const [institution, setInstitution] = useState("");
  const [degree, setDegree] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [graduationYear, setGraduationYear] = useState("");

  // Skills & Resumes
  const [skills, setSkills] = useState<SkillEntry[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [resumes, setResumes] = useState<{ id: number; title: string; isPrimary: boolean }[]>([]);
  const [roles, setRoles] = useState<{ title: string; slug: string }[]>([]);

  async function loadProfile() {
    const res = await fetch("/api/profile");
    const d = await res.json();
    if (d.user) {
      setName(d.user.name || "");
      setEmail(d.user.email || "");
      if (d.user.profile) {
        const p = d.user.profile;
        setLocation(p.location || "");
        setAvatarUrl(p.avatarUrl || "");
        setBio(p.bio || "");
        setCurrentStatus(p.currentStatus || "student");
        setTargetRole(p.targetRole || "");
        setCareerGoals(p.careerGoals || "");
        setExperienceSummary(p.experienceSummary || "");
        setInterests((p.interests || []).join(", "));
        setLinkedinUrl(p.linkedinUrl || "");
        setGithubUrl(p.githubUrl || "");
        setPortfolioUrl(p.portfolioUrl || "");
        if (p.graduationYear) setGraduationYear(String(p.graduationYear));
      }
    }
    if (d.education?.[0]) {
      setInstitution(d.education[0].institution || "");
      setDegree(d.education[0].degree || "");
      setSpecialization(d.education[0].specialization || "");
      if (d.education[0].graduationYear) {
        setGraduationYear(String(d.education[0].graduationYear));
      }
    }
    setSkills(d.skills || []);
    setResumes(d.resumes || []);
    setRoles(d.availableRoles || []);
    setLoading(false);
  }

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setName(d.user.name || "");
          setEmail(d.user.email || "");
          if (d.user.profile) {
            const p = d.user.profile;
            setLocation(p.location || "");
            setAvatarUrl(p.avatarUrl || "");
            setBio(p.bio || "");
            setCurrentStatus(p.currentStatus || "student");
            setTargetRole(p.targetRole || "");
            setCareerGoals(p.careerGoals || "");
            setExperienceSummary(p.experienceSummary || "");
            setInterests((p.interests || []).join(", "));
            setLinkedinUrl(p.linkedinUrl || "");
            setGithubUrl(p.githubUrl || "");
            setPortfolioUrl(p.portfolioUrl || "");
            if (p.graduationYear) setGraduationYear(String(p.graduationYear));
          }
        }
        if (d.education?.[0]) {
          setInstitution(d.education[0].institution || "");
          setDegree(d.education[0].degree || "");
          setSpecialization(d.education[0].specialization || "");
          if (d.education[0].graduationYear) {
            setGraduationYear(String(d.education[0].graduationYear));
          }
        }
        setSkills(d.skills || []);
        setResumes(d.resumes || []);
        setRoles(d.availableRoles || []);
      })
      .finally(() => setLoading(false));
  }, []);

  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      toast({ title: "Please choose an image under 1.5 MB", variant: "error" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          location,
          avatarUrl,
          bio,
          currentStatus,
          targetRole,
          careerGoals,
          experienceSummary,
          interests: interests
            .split(",")
            .map((i) => i.trim())
            .filter(Boolean),
          linkedinUrl,
          githubUrl,
          portfolioUrl,
          graduationYear,
          education: {
            institution,
            degree,
            specialization,
            graduationYear,
          },
        }),
      });
      if (res.ok) {
        toast({ title: "Profile saved successfully!" });
      }
    } finally {
      setSaving(false);
    }
  }

  async function addQuickSkill() {
    if (!newSkill.trim()) return;
    const res = await fetch("/api/skills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        skillName: newSkill.trim(),
        category: "technical",
        proficiency: "intermediate",
      }),
    });
    if (res.ok) {
      setNewSkill("");
      loadProfile();
      toast({ title: "Skill added to profile" });
    }
  }

  async function removeQuickSkill(id: number) {
    await fetch(`/api/skills?id=${id}`, { method: "DELETE" });
    setSkills((prev) => prev.filter((s) => s.id !== id));
  }

  if (loading) {
    return <Skeleton className="h-[520px] w-full" />;
  }

  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <form onSubmit={handleSaveProfile} className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Career Profile</h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Manage your personal background, academic credentials, skills, goals, and resume links.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 dark:bg-white px-5 py-2.5 text-xs font-semibold text-white dark:text-zinc-900"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save Profile
        </button>
      </div>

      {/* Avatar & Identity Card */}
      <Card className="p-6 space-y-5 text-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white overflow-hidden">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt={name} className="w-full h-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <div className="space-y-1.5">
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2 font-medium cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800">
              <Upload className="w-3.5 h-3.5 text-indigo-600" /> Upload Avatar Photo
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
            <p className="text-[11px] text-zinc-400">JPG or PNG under 1.5 MB</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block font-medium mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Email (Account)</label>
            <input
              type="email"
              disabled
              value={email}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/60 px-3 py-2 text-zinc-500"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City, State / Country"
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
            />
          </div>
        </div>

        <div>
          <label className="block font-medium mb-1">Bio / Headline</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3"
          />
        </div>
      </Card>

      {/* Education & Career Target */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <Card className="p-6 space-y-3">
          <h2 className="text-sm font-semibold">Education</h2>
          <div>
            <label className="block font-medium mb-1">College / University</label>
            <input
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Degree</label>
              <input
                type="text"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Graduation Year</label>
              <input
                type="number"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Specialization</label>
            <input
              type="text"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
            />
          </div>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="text-sm font-semibold">Career Goals & Experience</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Target Role</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
              >
                {roles.map((r) => (
                  <option key={r.slug} value={r.title}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Current Status</label>
              <select
                value={currentStatus}
                onChange={(e) => setCurrentStatus(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
              >
                <option value="student">Student</option>
                <option value="fresher">Fresher / Graduate</option>
                <option value="job_seeker">Job / Internship Seeker</option>
                <option value="employed">Employed</option>
                <option value="career_switcher">Career Switcher</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Interests (comma-separated)</label>
            <input
              type="text"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Experience & Projects Summary</label>
            <textarea
              rows={2}
              value={experienceSummary}
              onChange={(e) => setExperienceSummary(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2.5"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Career Goal</label>
            <input
              type="text"
              value={careerGoals}
              onChange={(e) => setCareerGoals(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
            />
          </div>
        </Card>
      </div>

      {/* Skills + Links & Primary Resume */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <Card className="p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Skills ({skills.length})</h2>
            <Link
              href="/dashboard/skills"
              className="text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Proficiency matrix →
            </Link>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addQuickSkill();
                }
              }}
              placeholder="Add skill..."
              className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
            />
            <button
              type="button"
              onClick={addQuickSkill}
              className="inline-flex items-center gap-1 rounded-xl bg-zinc-900 dark:bg-white px-3 py-2 font-medium text-white dark:text-zinc-900"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {skills.map((s) => (
              <Badge key={s.id} variant="neutral" className="pr-1.5">
                {s.skillName}
                <button
                  type="button"
                  onClick={() => removeQuickSkill(s.id)}
                  className="ml-1 text-zinc-400 hover:text-rose-500"
                >
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            ))}
          </div>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="text-sm font-semibold">Portfolio Links & Active Resume</h2>
          <div className="space-y-2.5">
            <input
              type="text"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="LinkedIn URL"
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
            />
            <input
              type="text"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="GitHub URL"
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
            />
            <input
              type="text"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="Personal Website / Portfolio"
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
            />
          </div>

          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
              <FileText className="w-3.5 h-3.5 text-indigo-500" />
              {resumes.find((r) => r.isPrimary)?.title ||
                resumes[0]?.title ||
                "No resume uploaded yet"}
            </span>
            <Link
              href="/dashboard/resume"
              className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Manage Resumes
            </Link>
          </div>
        </Card>
      </div>
    </form>
  );
}
