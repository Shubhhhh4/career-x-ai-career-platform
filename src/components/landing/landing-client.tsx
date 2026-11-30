"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Compass,
  Sparkles,
  BarChart3,
  Route,
  FileText,
  Briefcase,
  Mic,
  CheckCircle2,
  ChevronDown,
  ShieldCheck,
  Layers,
  Code2,
  Cpu,
  Cloud,
  Palette,
  Menu,
  X,
  Download,
} from "lucide-react";
import { CareerXLogo, Badge, Card, ProgressBar } from "@/components/ui/primitives";
import { ThemeToggleButton } from "@/components/providers/app-providers";

interface LandingProps {
  isAuthenticated: boolean;
  userName?: string;
}

const PREVIEW_TABS = [
  { id: "overview", label: "Readiness Overview", icon: BarChart3 },
  { id: "skills", label: "Skill-Gap Matrix", icon: Layers },
  { id: "roadmap", label: "90-Day Roadmap", icon: Route },
  { id: "mentor", label: "AI Career Mentor", icon: Sparkles },
] as const;

const FEATURED_CAREERS = [
  {
    slug: "full-stack-software-engineer",
    title: "Full-Stack Software Engineer",
    category: "Software Engineering",
    salary: "$85k – $138k (BLS Est.)",
    growth: "+17% 10-yr outlook",
    skills: ["TypeScript", "React", "Node.js", "PostgreSQL"],
    icon: Code2,
  },
  {
    slug: "ai-machine-learning-engineer",
    title: "AI / Machine Learning Engineer",
    category: "Data & AI",
    salary: "$98k – $162k (BLS Est.)",
    growth: "+26% 10-yr outlook",
    skills: ["Python", "PyTorch", "SQL", "LLM RAG"],
    icon: Cpu,
  },
  {
    slug: "cybersecurity-soc-analyst",
    title: "Cybersecurity & AppSec Analyst",
    category: "Cybersecurity",
    salary: "$82k – $132k (BLS Est.)",
    growth: "+32% 10-yr outlook",
    skills: ["Linux", "OWASP", "Network Security", "Python"],
    icon: ShieldCheck,
  },
  {
    slug: "cloud-devops-engineer",
    title: "Cloud & DevOps Engineer",
    category: "Cloud & DevOps",
    salary: "$88k – $148k (BLS Est.)",
    growth: "+15% 10-yr outlook",
    skills: ["AWS", "Docker", "Terraform", "CI/CD"],
    icon: Cloud,
  },
  {
    slug: "associate-product-manager",
    title: "Associate Product Manager",
    category: "Business & Product",
    salary: "$82k – $135k (Est.)",
    growth: "+10% 10-yr outlook",
    skills: ["Product Strategy", "User Research", "SQL"],
    icon: Compass,
  },
  {
    slug: "product-ui-ux-designer",
    title: "Product Designer (UI/UX)",
    category: "Design",
    salary: "$74k – $124k (BLS Est.)",
    growth: "+8% 10-yr outlook",
    skills: ["Figma", "Design Systems", "Accessibility"],
    icon: Palette,
  },
];

const FAQS = [
  {
    q: "Who is Career X built for?",
    a: "Career X is built specifically for college students, engineering graduates, freshers, interns, entry-level job seekers, and career switchers who want structured clarity instead of scattered advice.",
  },
  {
    q: "Does Resume Tailoring invent fake experience or guarantee ATS passes?",
    a: "Never. Career X strictly reorganizes and sharpens your verified skills, projects, and accomplishments without fabricating credentials. Resume scores provide transparent readability and keyword-alignment feedback—never false guarantees.",
  },
  {
    q: "How are career match scores and roadmaps personalized?",
    a: "When you log your skills and proficiency levels during onboarding or in Skill Analysis, Career X compares them directly against required and nice-to-have competencies for each role, then builds milestone tasks around your exact gaps.",
  },
  {
    q: "Are job listings live vacancies or curated practice listings?",
    a: "Transparency comes first: unless you configure a live job feed API key in your environment, listings are clearly badged as Curated Sample Listings so you can test skill matching, tailoring, and Kanban tracking honestly.",
  },
];

export function LandingClient({ isAuthenticated, userName }: LandingProps) {
  const [activeTab, setActiveTab] = useState<(typeof PREVIEW_TABS)[number]["id"]>("overview");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-[#09090B]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <CareerXLogo href="/" />
            <nav className="hidden md:flex items-center gap-6 text-sm text-zinc-600 dark:text-zinc-400">
              <a href="#features" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
                Features
              </a>
              <a href="#careers" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
                Career paths
              </a>
              <a href="#how-it-works" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
                How it works
              </a>
              <a href="#about" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
                About
              </a>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-2.5">
            <a
              href="/api/download-source"
              download="career-x-ai-career-platform.zip"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-colors"
              title="Download GitHub-ready project ZIP"
            >
              <Download className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              Download ZIP
            </a>
            <ThemeToggleButton compact />
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:opacity-90 transition-opacity"
              >
                Open Workspace {userName ? `(${userName.split(" ")[0]})` : ""}
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 shadow-xs hover:opacity-90 transition-opacity"
                >
                  Get started
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <ThemeToggleButton compact />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-lg p-2 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm">
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Features
              </a>
              <a href="#careers" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Career paths
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                How it works
              </a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                About
              </a>
              <a
                href="/api/download-source"
                download="career-x-ai-career-platform.zip"
                className="inline-flex items-center gap-1.5 py-1.5 font-medium text-indigo-600 dark:text-indigo-400"
              >
                <Download className="w-4 h-4" /> Download Repository ZIP
              </a>
            </div>
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2">
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className="w-full text-center rounded-xl bg-zinc-900 dark:bg-white py-2.5 text-sm font-medium text-white dark:text-zinc-900"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="flex-1 text-center rounded-xl border border-zinc-200 dark:border-zinc-800 py-2 text-sm font-medium"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    className="flex-1 text-center rounded-xl bg-zinc-900 dark:bg-white py-2 text-sm font-medium text-white dark:text-zinc-900"
                  >
                    Get started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(ellipse_65%_50%_at_50%_-10%,rgba(99,102,241,0.13),transparent)] dark:bg-[radial-gradient(ellipse_65%_50%_at_50%_-10%,rgba(99,102,241,0.20),transparent)]"
          />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="mx-auto max-w-3xl"
            >
              <Badge variant="indigo" className="mb-6 px-3 py-1">
                <Sparkles className="w-3.5 h-3.5" />
                AI Career Intelligence • Built for Students, Graduates & Career Switchers
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-zinc-950 dark:text-white leading-[1.08]">
                Build a career that moves you forward.
              </h1>

              <p className="mt-6 text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl mx-auto">
                Discover your strengths, find the right opportunities, and build your personalized
                career roadmap with AI.
              </p>

              <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <Link
                  href={isAuthenticated ? "/dashboard" : "/signup"}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 dark:bg-white px-6 py-3 text-sm font-medium text-white dark:text-zinc-900 shadow-sm hover:opacity-90 transition-all"
                >
                  Start your journey
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#careers"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-3 text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-colors"
                >
                  <Compass className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Explore careers
                </a>
              </div>
            </motion.div>

            {/* INTERACTIVE PRODUCT PREVIEW */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12 }}
              className="mt-14 mx-auto max-w-5xl text-left"
            >
              <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111113] shadow-xl shadow-zinc-950/5 overflow-hidden">
                {/* Window Chrome + Interactive Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 dark:border-zinc-800 px-4 py-3 bg-zinc-50/70 dark:bg-zinc-900/50">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                    <span className="ml-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      careerx.app/dashboard
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {PREVIEW_TABS.map((t) => {
                      const Icon = t.icon;
                      const active = activeTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setActiveTab(t.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                            active
                              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-xs"
                              : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Preview Body */}
                <div className="p-6 sm:p-8">
                  {activeTab === "overview" && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-5 bg-zinc-50/40 dark:bg-zinc-900/30">
                        <p className="text-xs font-medium text-zinc-500">Career Readiness Score</p>
                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="text-3xl font-semibold text-zinc-900 dark:text-white">82</span>
                          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                            / 100 • Strong Trajectory
                          </span>
                        </div>
                        <ProgressBar value={82} color="emerald" className="mt-3" />
                        <p className="mt-3 text-xs text-zinc-500">
                          Target: Full-Stack Software Engineer
                        </p>
                      </div>

                      <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-5 bg-zinc-50/40 dark:bg-zinc-900/30">
                        <p className="text-xs font-medium text-zinc-500">Top Career Matches</p>
                        <div className="mt-3 space-y-2.5">
                          {[
                            { role: "Full-Stack Software Engineer", pct: "88% Match" },
                            { role: "Frontend & Design Engineer", pct: "84% Match" },
                            { role: "Backend Systems Engineer", pct: "76% Match" },
                          ].map((m) => (
                            <div key={m.role} className="flex items-center justify-between text-xs">
                              <span className="font-medium text-zinc-800 dark:text-zinc-200">
                                {m.role}
                              </span>
                              <Badge variant="indigo">{m.pct}</Badge>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-5 bg-zinc-50/40 dark:bg-zinc-900/30">
                        <p className="text-xs font-medium text-zinc-500">Active Pipeline & Resume</p>
                        <div className="mt-3 space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-zinc-500">ATS Readability Score</span>
                            <span className="font-semibold">88 / 100</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-zinc-500">Roadmap Milestones</span>
                            <span className="font-semibold">3 / 5 Done</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-zinc-500">Tracked Interviews</span>
                            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                              2 Scheduled
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === "skills" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold">Verified Competencies vs. Role Target</h3>
                        {[
                          { s: "TypeScript", u: 82, t: 80, status: "Mastered" },
                          { s: "React & Next.js", u: 80, t: 80, status: "Mastered" },
                          { s: "PostgreSQL & Indexing", u: 55, t: 75, status: "Partial Gap" },
                          { s: "Docker & CI/CD", u: 0, t: 70, status: "Missing — High Priority" },
                        ].map((row) => (
                          <div key={row.s} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-medium">{row.s}</span>
                              <span className="text-zinc-500">{row.status}</span>
                            </div>
                            <ProgressBar
                              value={row.u || 12}
                              color={row.u >= 75 ? "emerald" : row.u > 0 ? "amber" : "indigo"}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col justify-between bg-zinc-50/50 dark:bg-zinc-900/40">
                        <div>
                          <Badge variant="amber">1-Click Gap Synchronization</Badge>
                          <h4 className="text-sm font-semibold mt-3">
                            Turn missing skills directly into weekly milestones
                          </h4>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                            Career X identifies exact proficiency gaps for any target role, estimates
                            realistic study hours, and appends curated modules straight into your roadmap.
                          </p>
                        </div>
                        <Link
                          href={isAuthenticated ? "/dashboard/skills" : "/signup"}
                          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400"
                        >
                          Try Skill-Gap Analyzer <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  )}

                  {activeTab === "roadmap" && (
                    <div className="space-y-3">
                      {[
                        {
                          phase: "Phase 1 • Foundation",
                          title: "Strict TypeScript & Async Architecture",
                          done: true,
                          hrs: "16 hrs",
                        },
                        {
                          phase: "Phase 2 • Core Skills",
                          title: "PostgreSQL Data Modeling, Indexes & Transactions",
                          done: true,
                          hrs: "24 hrs",
                        },
                        {
                          phase: "Phase 3 • Applied Projects",
                          title: "Ship Multi-Tenant Status Monitor with Docker & CI",
                          done: false,
                          hrs: "28 hrs",
                        },
                      ].map((m) => (
                        <div
                          key={m.title}
                          className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-3"
                        >
                          <div className="flex items-center gap-3">
                            <CheckCircle2
                              className={`w-4 h-4 ${
                                m.done ? "text-emerald-500" : "text-zinc-300 dark:text-zinc-700"
                              }`}
                            />
                            <div>
                              <p className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                                {m.phase}
                              </p>
                              <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                                {m.title}
                              </p>
                            </div>
                          </div>
                          <Badge variant={m.done ? "emerald" : "neutral"}>
                            {m.done ? "Completed" : m.hrs}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === "mentor" && (
                    <div className="space-y-3">
                      <div className="rounded-xl bg-zinc-100 dark:bg-zinc-800/70 px-4 py-3 text-xs max-w-md">
                        <span className="font-semibold">You:</span> Create a 90-day plan to close my
                        backend gaps for Full-Stack SWE roles.
                      </div>
                      <div className="rounded-xl border border-indigo-200/70 dark:border-indigo-500/25 bg-indigo-50/40 dark:bg-indigo-500/5 px-4 py-3.5 text-xs space-y-2 leading-relaxed">
                        <p className="font-semibold text-indigo-700 dark:text-indigo-300">
                          Career X AI Mentor • Grounded in your verified profile
                        </p>
                        <p className="text-zinc-700 dark:text-zinc-300">
                          <strong>Days 1–30:</strong> Focus on your two highest-priority gaps—PostgreSQL
                          composite indexing and Docker Compose workflows (6 hrs/wk).{" "}
                          <strong>Days 31–60:</strong> Ship the Webhook Delivery Engine project and sync
                          quantified latency metrics into Resume Studio...
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* CORE PLATFORM CAPABILITIES (8 PILLARS) */}
        <section id="features" className="py-20 border-t border-zinc-200/70 dark:border-zinc-800/70 bg-white dark:bg-[#0D0D10]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <Badge variant="neutral">Unified Career Operating System</Badge>
              <h2 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight">
                Every workflow from self-discovery to signed offer.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
                Stop juggling ten disconnected spreadsheets, static PDFs, and generic chatbots. Career X
                connects your skills, roadmap, resume, projects, and applications in one workspace.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  icon: Compass,
                  title: "Career Discovery & Comparison",
                  desc: "Explore roles across Engineering, Data & AI, Security, Cloud, Product, and Design with sourced salary ranges and side-by-side comparisons.",
                },
                {
                  icon: Layers,
                  title: "Precision Skill-Gap Analysis",
                  desc: "Benchmark your current skill proficiencies against target role requirements and see mastered, partial, and high-priority missing skills.",
                },
                {
                  icon: Route,
                  title: "Dynamic AI Roadmaps",
                  desc: "Generate phased learning milestones with curated resources, estimated completion weeks, custom tasks, and milestone tracking.",
                },
                {
                  icon: FileText,
                  title: "Resume Studio & Ethical Tailoring",
                  desc: "Upload PDF/DOCX resumes, inspect ATS readability & weak bullets, build clean templates, and tailor without inventing fake qualifications.",
                },
                {
                  icon: Briefcase,
                  title: "Job Match & Kanban Tracker",
                  desc: "Rank opportunities by calculated skill match, distinguish internal vs. external portals clearly, and manage every stage in Kanban or List views.",
                },
                {
                  icon: Mic,
                  title: "AI Mentor & Mock Interview Studio",
                  desc: "Get profile-grounded mentorship plus role-specific Technical, Behavioral, HR, and Coding interview drills with structured rubric feedback.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.title} className="p-6 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold">{item.title}</h3>
                    <p className="mt-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {item.desc}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* FEATURED CAREERS */}
        <section id="careers" className="py-20 border-t border-zinc-200/70 dark:border-zinc-800/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <Badge variant="indigo">Featured Career Paths</Badge>
                <h2 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight">
                  Explore high-growth paths calibrated to your skills.
                </h2>
              </div>
              <Link
                href={isAuthenticated ? "/dashboard/career-explorer" : "/signup"}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Explore all 10+ career tracks <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {FEATURED_CAREERS.map((c) => {
                const Icon = c.icon;
                return (
                  <Link
                    key={c.slug}
                    href={isAuthenticated ? `/dashboard/careers/${c.slug}` : `/signup`}
                    className="group block"
                  >
                    <Card className="h-full p-6 transition-all group-hover:-translate-y-0.5 group-hover:border-indigo-300 dark:group-hover:border-indigo-500/40">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                          <Icon className="w-4 h-4" />
                        </span>
                        <Badge variant="neutral">{c.category}</Badge>
                      </div>
                      <h3 className="mt-4 text-base font-semibold group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {c.title}
                      </h3>
                      <div className="mt-2 flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                        <span>{c.salary}</span>
                        <span>•</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                          {c.growth}
                        </span>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {c.skills.map((s) => (
                          <span
                            key={s}
                            className="rounded-md bg-zinc-100 dark:bg-zinc-800/80 px-2 py-0.5 text-[11px] text-zinc-700 dark:text-zinc-300"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="py-20 border-t border-zinc-200/70 dark:border-zinc-800/70 bg-white dark:bg-[#0D0D10]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <Badge variant="neutral">How It Works</Badge>
              <h2 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight">
                From uncertain to interview-ready in four structured steps.
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  step: "01",
                  title: "Map Your Baseline",
                  desc: "Complete guided onboarding with your education, current skills, interests, or existing PDF/DOCX resume.",
                },
                {
                  step: "02",
                  title: "Benchmark Career Fit",
                  desc: "Compare career paths side by side, inspect real skill-gap percentages, and select your target role.",
                },
                {
                  step: "03",
                  title: "Execute Your Roadmap",
                  desc: "Check off weekly skill modules, ship role-aligned portfolio projects, and refine your ATS-friendly resume.",
                },
                {
                  step: "04",
                  title: "Apply & Ace Interviews",
                  desc: "Track applications on a visual Kanban board and practice role-specific technical & STAR behavioral interviews.",
                },
              ].map((s) => (
                <div
                  key={s.step}
                  className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 bg-zinc-50/40 dark:bg-zinc-900/30"
                >
                  <span className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                    STEP {s.step}
                  </span>
                  <h3 className="mt-2 text-base font-semibold">{s.title}</h3>
                  <p className="mt-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ABOUT & TRANSPARENCY COMMITMENT */}
        <section id="about" className="py-20 border-t border-zinc-200/70 dark:border-zinc-800/70">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <Card className="p-8 sm:p-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                <div>
                  <Badge variant="emerald">About Career X</Badge>
                  <h2 className="mt-3 text-2xl font-semibold tracking-tight">
                    Designed with engineering honesty—zero hype, zero fabricated claims.
                  </h2>
                  <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Early-career candidates deserve tools they can trust. Career X clearly cites salary
                    benchmark sources, never fabricates resume credentials during tailoring, separates
                    sample job listings from live external vacancies, and persists every milestone in a
                    real relational database.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { k: "10+", v: "Deep Career Tracks" },
                    { k: "100%", v: "Ethical Resume Tailoring" },
                    { k: "7-Stage", v: "Kanban Job Tracker" },
                    { k: "24/7", v: "Context-Aware AI Mentor" },
                  ].map((stat) => (
                    <div
                      key={stat.v}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 bg-zinc-50/60 dark:bg-zinc-900/40"
                    >
                      <p className="text-2xl font-semibold text-zinc-900 dark:text-white">{stat.k}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{stat.v}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* FAQ ACCORDION */}
        <section className="py-20 border-t border-zinc-200/70 dark:border-zinc-800/70 bg-white dark:bg-[#0D0D10]">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-center">
              Frequently asked questions
            </h2>
            <div className="mt-10 divide-y divide-zinc-200 dark:divide-zinc-800 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#111113] px-6">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between text-left text-sm font-medium text-zinc-900 dark:text-zinc-100"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-zinc-500 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="py-20 border-t border-zinc-200/70 dark:border-zinc-800/70">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
            <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-zinc-900 dark:bg-zinc-900 text-white px-6 py-14 sm:px-12 shadow-xl">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Ready to build your personalized career roadmap?
              </h2>
              <p className="mt-3 text-sm sm:text-base text-zinc-300 max-w-xl mx-auto">
                Create your free Career X workspace in under two minutes or explore immediately with our
                pre-configured student sandbox account.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href={isAuthenticated ? "/dashboard" : "/signup"}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-medium text-zinc-950 hover:bg-zinc-100 transition-colors"
                >
                  {isAuthenticated ? "Return to Dashboard" : "Create free account"}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                {!isAuthenticated && (
                  <Link
                    href="/login"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 px-6 py-3 text-sm font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
                  >
                    Sign in / Try Demo Account
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090B] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="col-span-2 md:col-span-1">
              <CareerXLogo href="/" size="sm" />
              <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                AI-powered career development, skill-gap intelligence, resume studio, and job readiness
                platform.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-200">
                Platform
              </h4>
              <ul className="mt-3 space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                <li><a href="#features" className="hover:text-zinc-900 dark:hover:text-zinc-100">Features</a></li>
                <li><a href="#careers" className="hover:text-zinc-900 dark:hover:text-zinc-100">Career Explorer</a></li>
                <li><a href="#how-it-works" className="hover:text-zinc-900 dark:hover:text-zinc-100">How It Works</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-200">
                Tools
              </h4>
              <ul className="mt-3 space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                <li><Link href="/login" className="hover:text-zinc-900 dark:hover:text-zinc-100">Resume Studio</Link></li>
                <li><Link href="/login" className="hover:text-zinc-900 dark:hover:text-zinc-100">AI Career Mentor</Link></li>
                <li><Link href="/login" className="hover:text-zinc-900 dark:hover:text-zinc-100">Mock Interview Prep</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-200">
                Account
              </h4>
              <ul className="mt-3 space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                <li><Link href="/signup" className="hover:text-zinc-900 dark:hover:text-zinc-100">Get Started</Link></li>
                <li><Link href="/login" className="hover:text-zinc-900 dark:hover:text-zinc-100">Sign In</Link></li>
                <li><Link href="/forgot-password" className="hover:text-zinc-900 dark:hover:text-zinc-100">Reset Password</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-zinc-200/80 dark:border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
            <p>© {new Date().getFullYear()} Career X. Built with Next.js, TypeScript & PostgreSQL.</p>
            <a
              href="/api/download-source"
              download="career-x-ai-career-platform.zip"
              className="inline-flex items-center gap-1.5 font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <Download className="w-3.5 h-3.5" /> Download GitHub Repository (.zip)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
