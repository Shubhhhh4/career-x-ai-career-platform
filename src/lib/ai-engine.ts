import type {
  ResumeStructuredData,
  ResumeSuggestionItem,
  InterviewQuestionItem,
  InterviewAnswerEvaluation,
} from "@/db/schema";
import { DEFAULT_SKILLS_LIST } from "./catalog-data";

export interface UserCareerContext {
  userName: string;
  currentStatus: string;
  targetRole: string;
  skills: { name: string; proficiency: string; score: number }[];
  missingSkillsForTarget: string[];
  roadmapProgress: number;
  resumeScore: number;
  applicationsCount: number;
  educationSummary: string;
}

export function getActiveAIProviderLabel(): {
  isCloudLLM: boolean;
  providerName: string;
} {
  if (process.env.OPENAI_API_KEY) {
    return { isCloudLLM: true, providerName: "OpenAI GPT-4o-mini" };
  }
  if (process.env.GEMINI_API_KEY) {
    return { isCloudLLM: true, providerName: "Google Gemini 2.0 Flash" };
  }
  return {
    isCloudLLM: false,
    providerName: "Career X Context Engine (Local Rule & Graph Intelligence — set OPENAI_API_KEY for cloud LLM)",
  };
}

export async function generateMentorResponse(
  message: string,
  history: { role: string; content: string }[],
  ctx: UserCareerContext
): Promise<{ reply: string; provider: string }> {
  const systemPrompt = `You are Career X AI Mentor, a concise, pragmatic, senior career strategist for students, freshers, and engineers.
User Profile Context:
- Name: ${ctx.userName}
- Current Status: ${ctx.currentStatus}
- Education: ${ctx.educationSummary || "Not specified yet"}
- Target Career Goal: ${ctx.targetRole}
- Current Skills: ${ctx.skills.map((s) => `${s.name} (${s.proficiency})`).join(", ") || "None added yet"}
- Priority Skill Gaps for Target Role: ${ctx.missingSkillsForTarget.join(", ") || "Minimal gaps"}
- Active Roadmap Progress: ${ctx.roadmapProgress}%
- Primary Resume Analysis Score: ${ctx.resumeScore || "Not analyzed yet"}/100
- Tracked Job Applications: ${ctx.applicationsCount}

Rules:
- Give concrete, structured, actionable steps tailored directly to their real profile above.
- Never fabricate qualifications or guarantee hiring outcomes.
- Use clean markdown headings and bullet points.`;

  if (process.env.OPENAI_API_KEY) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.5,
          messages: [
            { role: "system", content: systemPrompt },
            ...history.slice(-8).map((m) => ({
              role: m.role === "assistant" ? "assistant" : "user",
              content: m.content,
            })),
            { role: "user", content: message },
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data.choices?.[0]?.message?.content;
        if (text) return { reply: text, provider: "openai-gpt-4o-mini" };
      }
    } catch {
      // Fall back cleanly to Career X local intelligence engine
    }
  }

  if (process.env.GEMINI_API_KEY) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [{ text: `${systemPrompt}\n\nUser Question: ${message}` }],
              },
            ],
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return { reply: text, provider: "google-gemini" };
      }
    } catch {
      // Fall back cleanly
    }
  }

  // Context-aware deterministic Career X Intelligence Engine using user's actual DB data
  const q = message.toLowerCase();
  const topSkills = ctx.skills.slice(0, 5).map((s) => s.name);
  const skillListText = topSkills.length > 0 ? topSkills.join(", ") : "foundational skills (add skills in Skill Analysis for sharper precision)";
  const gapsText =
    ctx.missingSkillsForTarget.length > 0
      ? ctx.missingSkillsForTarget.join(", ")
      : "advanced production architecture & quantified project metrics";

  if (q.includes("90-day") || q.includes("roadmap") || q.includes("plan")) {
    return {
      provider: "career-x-context-engine",
      reply: `### Personalized 90-Day Execution Plan for **${ctx.targetRole}**

Based on your current profile (**${ctx.currentStatus}**) and verified strengths in **${skillListText}**, here is a focused 3-phase plan to close your priority gaps (**${gapsText}**):

#### Days 1–30: Close Core Technical Gaps
- **Primary Focus:** Dedicate 6–8 hours/week to **${ctx.missingSkillsForTarget[0] || "Database & API Depth"}** and **${ctx.missingSkillsForTarget[1] || "Automated Testing"}**.
- **Action inside Career X:** Open **Skill Analysis → Add Missing Skills to Roadmap** so each milestone is tracked weekly (you are currently at **${ctx.roadmapProgress}%** roadmap completion).
- **Deliverable:** Build a focused micro-implementation demonstrating clean architecture and error handling.

#### Days 31–60: Ship a Role-Aligned Flagship Project
- **Primary Focus:** Combine **${topSkills.slice(0, 3).join(" + ") || "your core stack"}** with **${ctx.missingSkillsForTarget[0] || "containerized deployment"}**.
- **Action:** Pick a capstone in **Projects**, document architecture decisions, schema diagrams, and benchmark numbers in its GitHub README.
- **Resume Sync:** Update your primary resume (current score: **${ctx.resumeScore ? `${ctx.resumeScore}/100` : "unscored — run Resume Analyzer"}**) with quantified latency, test coverage, or user workflow metrics.

#### Days 61–90: Targeted Applications & Mock Loops
- **Application Cadence:** Submit 5–8 high-match applications/week (you currently track **${ctx.applicationsCount}** applications) tailoring keywords cleanly without inflating credentials.
- **Interview Readiness:** Run 2 timed sessions/week in **Interview Prep** covering both Technical depth and STAR behavioral stories.`,
    };
  }

  if (q.includes("backend")) {
    return {
      provider: "career-x-context-engine",
      reply: `### Transition Blueprint: Becoming a **Backend Systems Engineer**

Looking at your current skill profile (**${skillListText}**), here is how to build credible backend engineering signal:

1. **Relational Databases & Query Mastery (Highest ROI)**
   - Move beyond basic CRUD: practice composite indexes, ACID transactions, \`EXPLAIN ANALYZE\`, and schema migrations in PostgreSQL.
2. **API Reliability & Security**
   - Build services with input validation, session/token auth, rate limiting, idempotency keys, and structured JSON logging.
3. **Asynchronous Processing & Containers**
   - Package your API + database via Docker Compose and implement background workers with retries.
4. **Recommended Career X Next Step**
   - Visit **Career Explorer → Backend Systems Engineer** and click **Start Roadmap**, or build the *Distributed Webhook & Retry Delivery Engine* in **Projects**.`,
    };
  }

  if (q.includes("gap") || q.includes("skill")) {
    return {
      provider: "career-x-context-engine",
      reply: `### Skill-Gap Diagnosis for **${ctx.targetRole}**

- **Your Verified Strengths (${ctx.skills.length} logged):** ${skillListText}
- **Priority Missing / Partial Skills:** ${gapsText}

#### Recommended Priority Order
1. **${ctx.missingSkillsForTarget[0] || "PostgreSQL & Data Modeling"}** — High hiring-rubric weight; appears in >75% of ${ctx.targetRole} screenings.
2. **${ctx.missingSkillsForTarget[1] || "Docker & CI/CD"}** — Proves you can ship reproducible software beyond localhost.
3. **${ctx.missingSkillsForTarget[2] || "System Design Fundamentals"}** — Differentiates strong entry-level candidates during technical discussions.

> **Tip:** Head to **Skill Analysis** to inspect exact target proficiency bars and push missing skills straight into your **My Roadmap** checklist.`,
    };
  }

  if (q.includes("resume") || q.includes("cv") || q.includes("ats")) {
    return {
      provider: "career-x-context-engine",
      reply: `### Resume Optimization Guidance for **${ctx.userName}**

Your primary resume currently scores **${ctx.resumeScore ? `${ctx.resumeScore}/100` : "Not analyzed yet"}** for **${ctx.targetRole}**.

#### 4 High-Impact Upgrades
1. **Lead Every Bullet with Strong Engineering Verbs + Outcomes:** Replace passive phrases (*"Worked on APIs"*) with concrete scope and results (*"Designed 8 REST endpoints in TypeScript & PostgreSQL, cutting query time by 35%"*).
2. **Surface Matched Stack Explicitly:** Ensure **${topSkills.slice(0, 4).join(", ") || "your verified technical skills"}** appear both in your Skills section and inside Experience/Project bullets.
3. **Address Missing Keywords Honestly:** Recruiters for **${ctx.targetRole}** look for **${gapsText}**. Build a small lab or feature using them first, then add them truthfully.
4. **Single-Column ATS Clarity:** Use **Resume Studio → Builder** or **Tailor** to preview clean ATS-readable hierarchy and export to PDF.`,
    };
  }

  if (q.includes("interview") || q.includes("prepare")) {
    return {
      provider: "career-x-context-engine",
      reply: `### Interview Preparation Gameplan for **${ctx.targetRole}**

With **${ctx.applicationsCount}** tracked application(s) and your background in **${skillListText}**, split your prep across three pillars:

1. **Technical Deep-Dive on Your Own Projects (40% of time)**
   - Be ready to explain *why* you chose your database schema, how authentication works end-to-end, and one production bug or bottleneck you debugged.
2. **Problem Solving & Live Coding / SQL (35% of time)**
   - Verbalize brute-force tradeoffs first, confirm edge cases (empty inputs, duplicates, nulls), then write clean modular code.
3. **Structured Behavioral Stories — STAR Method (25% of time)**
   - Prepare 4 crisp 90-second stories: *a tight deadline*, *a technical disagreement*, *learning an unfamiliar tool fast*, and *shipping measurable user value*.

Open **Interview Prep** in the sidebar to practice role-specific questions and get instant structured rubric feedback.`,
    };
  }

  // Career fit / general strategic advice
  return {
    provider: "career-x-context-engine",
    reply: `### Career Fit & Strategic Guidance for **${ctx.userName}**

Based on your current profile (**${ctx.currentStatus}**, target goal: **${ctx.targetRole}**) and logged skills (**${skillListText}**):

#### 1. Strongest Career Alignments
- **Primary Track — ${ctx.targetRole}:** Strong alignment with your existing foundation. Closing **${gapsText}** will substantially lift your readiness score.
- **Adjacent High-Match Tracks:** Explore **Full-Stack Software Engineer**, **Backend Systems Engineer**, and **Data Analyst & BI Specialist** inside **Career Explorer → Compare Roles** to weigh learning timelines vs. salary ranges.

#### 2. Highest-Leverage Next 3 Actions This Week
- **Complete your next Roadmap task** (currently at **${ctx.roadmapProgress}%** progress).
- **Run Resume Studio → Analyzer** against a target job description to tighten bullet quantification.
- **Practice 3 mock questions** in **Interview Prep** tailored to **${ctx.targetRole}**.

Ask me anything specific—such as *"Create a 90-day plan"*, *"Analyze my skill gaps"*, *"Review my resume strategy"*, or *"Quiz me for an upcoming interview"*!`,
  };
}

export function parseResumeTextToStructured(
  rawText: string,
  fallbackName: string,
  fallbackEmail: string
): {
  structuredData: ResumeStructuredData;
  extractedSkills: string[];
  completenessScore: number;
} {
  const cleanText = rawText.replace(/\r\n/g, "\n").trim();
  const lines = cleanText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const emailMatch = cleanText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = cleanText.match(/(\+?\d[\d\s().-]{7,}\d)/);
  const linkedinMatch = cleanText.match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = cleanText.match(/github\.com\/[a-zA-Z0-9_-]+/i);

  const lowerText = cleanText.toLowerCase();
  const extractedSkills: string[] = [];
  for (const s of DEFAULT_SKILLS_LIST) {
    const escaped = s.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, "i");
    if (regex.test(lowerText)) {
      extractedSkills.push(s.name);
    }
  }

  // Extract bullet-like lines for experience/projects
  const bulletLines = lines
    .filter((l) => /^[-•*▪]/.test(l) || (l.length > 45 && l.length < 220 && /\b(built|developed|designed|implemented|analyzed|created|led|optimized|engineered|automated)\b/i.test(l)))
    .map((l) => l.replace(/^[-•*▪]\s*/, "").trim());

  const eduLines = lines.filter((l) =>
    /\b(university|college|institute|b\.?s\.?|b\.?tech|m\.?s\.?|bachelor|master|computer science|engineering)\b/i.test(l)
  );

  const certLines = lines.filter((l) =>
    /\b(certified|certification|aws|comptia|coursera|udemy|certificate)\b/i.test(l)
  );

  const guessedName =
    lines[0] && lines[0].length < 50 && !lines[0].includes("@") ? lines[0] : fallbackName;

  const summaryCandidate =
    lines.find((l) => l.length >= 70 && l.length <= 340 && !l.includes("@")) ||
    "Motivated early-career professional focused on building reliable software systems and measurable product impact.";

  const structuredData: ResumeStructuredData = {
    personal: {
      fullName: guessedName || fallbackName,
      email: emailMatch?.[0] || fallbackEmail,
      phone: phoneMatch?.[0]?.trim() || "",
      location: "",
      linkedin: linkedinMatch?.[0] || "",
      github: githubMatch?.[0] || "",
      portfolio: "",
    },
    summary: summaryCandidate,
    education:
      eduLines.length > 0
        ? [
            {
              id: "edu-parsed-1",
              institution: eduLines[0].slice(0, 90),
              degree: eduLines[1]?.slice(0, 80) || "Degree Program",
              specialization: "",
              year: cleanText.match(/\b20\d{2}\b/)?.[0] || "",
              gpa: cleanText.match(/\b[34]\.\d{1,2}\b/)?.[0] || "",
            },
          ]
        : [],
    experience:
      bulletLines.length > 0
        ? [
            {
              id: "exp-parsed-1",
              company: "Extracted Experience",
              role: "Technical Role / Internship",
              duration: "Recent",
              location: "",
              bullets: bulletLines.slice(0, 4),
            },
          ]
        : [],
    skills: extractedSkills,
    projects:
      bulletLines.length > 4
        ? [
            {
              id: "proj-parsed-1",
              name: "Extracted Technical Project",
              techStack: extractedSkills.slice(0, 4).join(", "),
              link: githubMatch?.[0] || "",
              bullets: bulletLines.slice(4, 7),
            },
          ]
        : [],
    certifications: certLines.slice(0, 3),
    achievements: [],
    languages: ["English"],
    settings: {
      template: "modern",
      font: "sans",
      spacing: "normal",
    },
  };

  let completeness = 30;
  if (structuredData.personal.email) completeness += 12;
  if (structuredData.personal.phone || structuredData.personal.linkedin) completeness += 10;
  if (extractedSkills.length >= 4) completeness += 18;
  if (structuredData.education.length > 0) completeness += 12;
  if (structuredData.experience.length > 0 || structuredData.projects.length > 0) completeness += 18;

  return {
    structuredData,
    extractedSkills,
    completenessScore: Math.min(98, completeness),
  };
}

const STRONG_ACTION_VERBS = [
  "architected",
  "engineered",
  "built",
  "developed",
  "designed",
  "implemented",
  "optimized",
  "reduced",
  "increased",
  "automated",
  "shipped",
  "led",
  "migrated",
  "deployed",
  "analyzed",
];

export function analyzeResumeAgainstTarget(
  structured: ResumeStructuredData,
  rawText: string,
  targetJobTitle: string,
  jobDescription: string
) {
  const combinedResumeText = [
    structured.summary,
    structured.skills.join(" "),
    ...structured.experience.flatMap((e) => [e.role, e.company, ...e.bullets]),
    ...structured.projects.flatMap((p) => [p.name, p.techStack, ...p.bullets]),
    ...structured.education.map((ed) => `${ed.institution} ${ed.degree} ${ed.specialization}`),
    rawText,
  ]
    .join("\n")
    .toLowerCase();

  // Determine target keywords from jobDescription + catalog skills
  const targetKeywords = new Set<string>();
  const jdSource = `${targetJobTitle} ${jobDescription}`.toLowerCase();

  for (const s of DEFAULT_SKILLS_LIST) {
    if (jdSource.includes(s.name.toLowerCase())) {
      targetKeywords.add(s.name);
    }
  }

  // Fallback core keywords if JD was short
  if (targetKeywords.size < 4) {
    const t = targetJobTitle.toLowerCase();
    if (t.includes("data") || t.includes("ai") || t.includes("ml")) {
      ["Python", "SQL", "Statistics", "Machine Learning", "Data Visualization"].forEach((k) =>
        targetKeywords.add(k)
      );
    } else if (t.includes("security") || t.includes("cyber")) {
      ["Linux", "Network Security", "OWASP & AppSec", "Python", "Docker"].forEach((k) =>
        targetKeywords.add(k)
      );
    } else if (t.includes("cloud") || t.includes("devops")) {
      ["Linux", "Docker", "AWS", "CI/CD", "Terraform"].forEach((k) => targetKeywords.add(k));
    } else if (t.includes("product") && !t.includes("design")) {
      ["Product Strategy", "User Research", "SQL", "Communication", "Problem Solving"].forEach((k) =>
        targetKeywords.add(k)
      );
    } else if (t.includes("design") || t.includes("ux")) {
      ["Figma", "UI/UX Design", "Design Systems", "User Research", "HTML/CSS"].forEach((k) =>
        targetKeywords.add(k)
      );
    } else {
      ["TypeScript", "React", "Node.js", "PostgreSQL", "Git", "Docker"].forEach((k) =>
        targetKeywords.add(k)
      );
    }
  }

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of targetKeywords) {
    if (combinedResumeText.includes(kw.toLowerCase())) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  const allBullets = [
    ...structured.experience.flatMap((e) => e.bullets),
    ...structured.projects.flatMap((p) => p.bullets),
  ].filter(Boolean);

  const weakBullets: { original: string; issue: string; improved: string }[] = [];
  let quantifiedCount = 0;
  let strongVerbCount = 0;

  for (const b of allBullets) {
    const trimmed = b.trim();
    const hasNumber = /\d+%|\d+x|\d+\+|\b\d{2,}\b/i.test(trimmed);
    const firstWord = trimmed.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "") || "";
    const hasStrongVerb = STRONG_ACTION_VERBS.includes(firstWord);

    if (hasNumber) quantifiedCount++;
    if (hasStrongVerb) strongVerbCount++;

    if (!hasNumber || !hasStrongVerb || trimmed.length < 55) {
      const issue = !hasStrongVerb
        ? "Starts with a weak or passive verb instead of an engineering action verb."
        : !hasNumber
          ? "Missing concrete scope or measurable outcome (latency, users, test coverage, or volume)."
          : "Bullet is brief; add technical stack context and outcome.";

      const cleanedCore = trimmed.replace(/^(worked on|helped with|responsible for|made|did)\s+/i, "");
      const improved = hasStrongVerb
        ? `${trimmed.replace(/\.$/, "")}, improving workflow reliability and measurable delivery speed.`
        : `Engineered ${cleanedCore.charAt(0).toLowerCase() + cleanedCore.slice(1).replace(/\.$/, "")} with automated validation and clear performance benchmarks.`;

      if (weakBullets.length < 4) {
        weakBullets.push({ original: trimmed, issue, improved });
      }
    }
  }

  const totalKeywords = Math.max(1, matchedKeywords.length + missingKeywords.length);
  const skillsScore = Math.min(98, Math.max(35, Math.round((matchedKeywords.length / totalKeywords) * 100)));
  const atsReadabilityScore =
    (structured.personal.email ? 25 : 10) +
    (structured.summary.length >= 50 ? 20 : 10) +
    (structured.education.length > 0 ? 20 : 8) +
    (structured.skills.length >= 4 ? 20 : 10) +
    (allBullets.length >= 3 ? 13 : 5);
  const formattingScore = Math.min(
    96,
    72 +
      (structured.personal.linkedin || structured.personal.github ? 10 : 0) +
      (allBullets.every((b) => b.length <= 240) ? 10 : 2)
  );
  const experienceScore =
    structured.experience.length > 0
      ? Math.min(95, 62 + quantifiedCount * 8 + strongVerbCount * 5)
      : 45;
  const projectsScore =
    structured.projects.length > 0 ? Math.min(96, 68 + structured.projects.length * 12) : 48;
  const educationScore = structured.education.length > 0 ? 90 : 52;
  const grammarScore = Math.min(96, 82 + (weakBullets.length === 0 ? 12 : Math.max(0, 10 - weakBullets.length * 2)));

  const overallScore = Math.round(
    skillsScore * 0.25 +
      atsReadabilityScore * 0.2 +
      experienceScore * 0.2 +
      projectsScore * 0.15 +
      formattingScore * 0.1 +
      grammarScore * 0.1
  );

  const suggestions: ResumeSuggestionItem[] = [];

  if (structured.summary.length < 90 || !structured.summary.toLowerCase().includes(targetJobTitle.split(" ")[0].toLowerCase())) {
    const existingSkillsPreview = structured.skills.slice(0, 4).join(", ") || "software development";
    suggestions.push({
      id: "sug-summary",
      section: "summary",
      title: `Align Summary Toward ${targetJobTitle}`,
      before: structured.summary,
      after: `Results-driven candidate targeting ${targetJobTitle} opportunities, bringing hands-on proficiency in ${existingSkillsPreview} and a track record of shipping clean, maintainable solutions.`,
      reason: "Directly connects your existing verified skills to the target role title without inventing experience.",
    });
  }

  if (weakBullets[0]) {
    suggestions.push({
      id: "sug-bullet-1",
      section: "bullets",
      title: "Strengthen Action Verb & Outcome Clarity",
      before: weakBullets[0].original,
      after: weakBullets[0].improved,
      reason: weakBullets[0].issue,
    });
  }

  if (missingKeywords.length > 0) {
    suggestions.push({
      id: "sug-keywords",
      section: "skills",
      title: "Review Missing Target Keywords (Add Only If Proficient)",
      after: missingKeywords.slice(0, 5).join(", "),
      reason: `These keywords appear in ${targetJobTitle} requirements but were not detected in your resume. Only add skills you genuinely know; add unfamiliar ones to your Roadmap instead.`,
    });
  }

  return {
    overallScore,
    atsReadabilityScore,
    formattingScore,
    skillsScore,
    experienceScore,
    projectsScore,
    educationScore,
    grammarScore,
    matchedKeywords,
    missingKeywords,
    weakBullets,
    suggestions,
  };
}

// Non-fabricating tailoring helper (Section 22: Never invent qualifications, experience, projects, or achievements)
export function buildTailoredResumeDraft(
  base: ResumeStructuredData,
  userVerifiedSkills: string[],
  targetJobTitle: string,
  jobDescription: string
): {
  tailored: ResumeStructuredData;
  matchedFromProfile: string[];
  stillMissing: string[];
  changeNotes: string[];
} {
  const analysis = analyzeResumeAgainstTarget(base, "", targetJobTitle, jobDescription);
  const jdLower = `${targetJobTitle} ${jobDescription}`.toLowerCase();

  // Check if user already has verified skills in their Career X profile that they forgot to list on this resume!
  const resumeSkillSet = new Set(base.skills.map((s) => s.toLowerCase()));
  const surfacedProfileSkills: string[] = [];

  for (const uSkill of userVerifiedSkills) {
    if (!resumeSkillSet.has(uSkill.toLowerCase()) && jdLower.includes(uSkill.toLowerCase())) {
      surfacedProfileSkills.push(uSkill);
    }
  }

  // Reorder existing resume skills so job-matched skills come first
  const matchedSet = new Set(analysis.matchedKeywords.map((k) => k.toLowerCase()));
  const prioritizedSkills = [
    ...base.skills.filter((s) => matchedSet.has(s.toLowerCase())),
    ...surfacedProfileSkills,
    ...base.skills.filter((s) => !matchedSet.has(s.toLowerCase())),
  ];

  const topMatched = prioritizedSkills.slice(0, 4).join(", ") || "core technical skills";
  const tailoredSummary = `Focused candidate applying for ${targetJobTitle}, combining verified hands-on experience in ${topMatched} with disciplined problem solving and collaborative delivery.`;

  const changeNotes: string[] = [
    `Re-ordered your existing skills so ${targetJobTitle} matches appear first for rapid recruiter & ATS scanning.`,
    `Refined professional summary around your verified stack (${topMatched}) without fabricating any unverified credentials.`,
  ];

  if (surfacedProfileSkills.length > 0) {
    changeNotes.push(
      `Added ${surfacedProfileSkills.join(", ")} from your verified Career X Skill Profile (previously omitted on this resume).`
    );
  }

  const tailored: ResumeStructuredData = {
    ...base,
    summary: tailoredSummary,
    skills: Array.from(new Set(prioritizedSkills)),
  };

  return {
    tailored,
    matchedFromProfile: [...analysis.matchedKeywords, ...surfacedProfileSkills],
    stillMissing: analysis.missingKeywords.filter(
      (m) => !surfacedProfileSkills.some((s) => s.toLowerCase() === m.toLowerCase())
    ),
    changeNotes,
  };
}

export function generateInterviewQuestions(
  targetRole: string,
  difficulty: string,
  category: string
): InterviewQuestionItem[] {
  const roleLower = targetRole.toLowerCase();
  const pool: InterviewQuestionItem[] = [];

  // Role-aligned Technical Questions
  if (roleLower.includes("data") || roleLower.includes("ai") || roleLower.includes("ml")) {
    pool.push(
      {
        id: "q-tech-1",
        type: "Technical",
        question: `For a ${targetRole} role (${difficulty}): How would you diagnose a sudden 15% drop in model precision or dashboard conversion rate in production?`,
        hint: "Cover data pipeline integrity first, schema/null drift, segment slicing, and rollout timelines.",
        keyPoints: ["Data quality check", "Cohort/segment breakdown", "Upstream schema changes", "Statistical significance"],
      },
      {
        id: "q-code-1",
        type: "Coding",
        question: "Write or explain a SQL query using window functions to find each user's first and second purchase timestamps and calculate days-to-repeat.",
        hint: "Use ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at) inside a CTE.",
        keyPoints: ["CTE structure", "ROW_NUMBER or LEAD", "PARTITION BY user_id", "Date difference handling"],
      }
    );
  } else if (roleLower.includes("security") || roleLower.includes("cyber")) {
    pool.push(
      {
        id: "q-tech-1",
        type: "Technical",
        question: `As a ${targetRole} (${difficulty}), walk through how you detect, contain, and remediate a suspected SQL Injection or leaked API token incident.`,
        hint: "Discuss verification, credential rotation, parameterized queries, log scoping, and postmortem.",
        keyPoints: ["Containment & token revocation", "Parameterized queries", "Blast-radius log audit", "Prevention guardrails"],
      },
      {
        id: "q-code-1",
        type: "Coding",
        question: "Outline logic (or pseudocode/Python) to detect brute-force credential stuffing across streaming authentication logs within a 5-minute sliding window.",
        hint: "Track failed attempts per IP/account tuple using sliding timestamps and alert thresholds.",
        keyPoints: ["Sliding window state", "IP + username grouping", "Rate threshold", "False-positive handling"],
      }
    );
  } else if (roleLower.includes("product") && !roleLower.includes("design")) {
    pool.push(
      {
        id: "q-tech-1",
        type: "Technical",
        question: `Product Execution (${difficulty}): Activation on our onboarding flow dropped from 62% to 48% after last Tuesday's release. Walk through your investigation.`,
        hint: "Check instrumentation bugs first, slice by device/browser/channel, review release diff, form hypotheses.",
        keyPoints: ["Telemetry sanity check", "Platform/cohort segmentation", "Release correlation", "Prioritized fix"],
      },
      {
        id: "q-code-1",
        type: "Technical",
        question: "How would you prioritize 3 competing items with 1 engineering squad: a top enterprise customer request, onboarding debt, and an AI experiment?",
        hint: "Define your explicit goal/North Star first, use RICE/impact-effort tradeoffs, and align stakeholders.",
        keyPoints: [" Tie to North Star metric", "Quantify reach & effort", "Risk mitigation", "Stakeholder communication"],
      }
    );
  } else {
    pool.push(
      {
        id: "q-tech-1",
        type: "Technical",
        question: `System & API Design (${difficulty} — ${targetRole}): How do you design a resilient job application or checkout submission API so double-clicks never create duplicate database records?`,
        hint: "Mention unique database constraints, idempotency keys, transactions, and client-side disabled states.",
        keyPoints: ["Unique DB constraint", "Idempotency key", "ACID transaction", "Graceful HTTP status codes"],
      },
      {
        id: "q-code-1",
        type: "Coding",
        question: "Coding & Complexity: Given an array of task intervals [start, end], explain or code how to merge overlapping intervals and state time/space complexity.",
        hint: "Sort intervals by start time O(n log n), then iterate once merging overlapping ranges.",
        keyPoints: ["Sort by start ascending", "Linear merge pass", "O(n log n) time complexity", "Edge cases (empty/single)"],
      }
    );
  }

  // Behavioral & HR Questions
  pool.push(
    {
      id: "q-beh-1",
      type: "Behavioral",
      question: "Tell me about a technically ambiguous project or tight deadline where requirements changed mid-way. What specific actions did you take?",
      hint: "Structure with STAR: Situation, Task, your specific Actions, and quantified Result.",
      keyPoints: ["Clear Situation context", "Specific personal ownership", "Tradeoff communication", "Concrete outcome"],
    },
    {
      id: "q-hr-1",
      type: "HR",
      question: `Why are you targeting ${targetRole} right now, and what makes your learning trajectory stand out over your first 90 days on a team?`,
      hint: "Connect shipped evidence (projects/internships) to fast ramp-up and collaborative habits.",
      keyPoints: ["Role motivation", "Evidence from shipped work", "90-day ownership mindset", "Team collaboration"],
    }
  );

  if (category !== "Mixed") {
    const filtered = pool.filter((q) => q.type.toLowerCase() === category.toLowerCase());
    if (filtered.length > 0) return filtered;
  }

  return pool;
}

export function evaluateInterviewAnswer(
  question: InterviewQuestionItem,
  answer: string
): InterviewAnswerEvaluation {
  const trimmed = answer.trim();
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const lower = trimmed.toLowerCase();

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  let score = 45;

  if (wordCount >= 45) {
    score += 18;
    strengths.push("Provided substantive detail and structured context rather than a surface-level one-liner.");
  } else {
    weaknesses.push("Response is quite brief (under 45 words); interviewers look for concrete reasoning, tradeoffs, and examples.");
  }

  // Check coverage of question keyPoints
  let matchedPoints = 0;
  for (const kp of question.keyPoints) {
    const tokens = kp.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
    if (tokens.some((tok) => lower.includes(tok))) {
      matchedPoints++;
    }
  }

  if (matchedPoints >= 2) {
    score += 20;
    strengths.push(`Addressed key rubric concepts (${question.keyPoints.slice(0, 2).join(", ")}).`);
  } else {
    weaknesses.push(`Explicitly incorporate core technical/rubric anchors such as: ${question.keyPoints.join(", ")}.`);
  }

  const hasMetricsOrComplexity = /\d+%|\d+ms|o\(n|time complexity|index|transaction|result|outcome|reduced|improved/i.test(trimmed);
  if (hasMetricsOrComplexity) {
    score += 12;
    strengths.push("Included concrete metrics, algorithmic complexity, or measurable engineering outcomes.");
  } else {
    weaknesses.push("Add measurable outcomes (e.g., latency impact, Big-O complexity, or quantified STAR result).");
  }

  if (strengths.length === 0) {
    strengths.push("Clear starting intuition on the problem prompt.");
  }

  const finalScore = Math.min(96, Math.max(25, score));

  const improvedExample =
    question.type === "Behavioral" || question.type === "HR"
      ? `STAR Example Structure: "During my recent project [Situation], our API schema changed 4 days before demo [Task]. I isolated the data adapter layer, wrote automated validation tests for the new contract, and aligned daily with my teammate on scope [Action]. As a result, we shipped on schedule with zero regressions and cut manual QA time by 40% [Result]."`
      : `Strong Rubric Structure: Start by stating assumptions and edge cases, walk through ${question.keyPoints.join(" → ")}, explain failure/concurrency tradeoffs, and state time/space or operational impact clearly.`;

  return {
    questionId: question.id,
    answer: trimmed,
    score: finalScore,
    strengths,
    weaknesses,
    improvedExample,
    submittedAt: new Date().toISOString(),
  };
}
