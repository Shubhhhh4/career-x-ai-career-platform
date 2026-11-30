import { db } from "@/db";
import {
  skills,
  careerRoles,
  careerSkills,
  jobs,
  projects,
  users,
  profiles,
  education,
  userSkills,
  roadmaps,
  roadmapItems,
  resumes,
  resumeAnalysis,
  jobApplications,
  notifications,
  userPreferences,
} from "@/db/schema";
import {
  DEFAULT_SKILLS_LIST,
  SEED_CAREER_ROLES,
  SEED_JOBS,
  SEED_PROJECTS,
} from "./catalog-data";
import { slugify } from "./utils";
import { hashPassword } from "./auth";
import { count, eq } from "drizzle-orm";

let seedPromise: Promise<void> | null = null;

export async function ensureCatalogSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    try {
      const [{ value: roleCount }] = await db.select({ value: count() }).from(careerRoles);
      if (Number(roleCount) > 0) {
        return;
      }

      // 1. Seed skills
      const skillIdByName = new Map<string, number>();
      for (const item of DEFAULT_SKILLS_LIST) {
        const slug = slugify(item.name);
        const inserted = await db
          .insert(skills)
          .values({
            name: item.name,
            slug,
            category: item.category,
            domain: item.domain,
          })
          .onConflictDoNothing()
          .returning();

        if (inserted[0]) {
          skillIdByName.set(item.name.toLowerCase(), inserted[0].id);
        }
      }

      // Refresh map in case of partial conflicts
      const allSkills = await db.select().from(skills);
      for (const s of allSkills) {
        skillIdByName.set(s.name.toLowerCase(), s.id);
      }

      // 2. Seed career roles + career skills
      for (const role of SEED_CAREER_ROLES) {
        const [insertedRole] = await db
          .insert(careerRoles)
          .values({
            slug: role.slug,
            title: role.title,
            category: role.category,
            industry: role.industry,
            experienceLevel: role.experienceLevel,
            summary: role.summary,
            overview: role.overview,
            responsibilities: role.responsibilities,
            tools: role.tools,
            educationPath: role.educationPath,
            entryOpportunities: role.entryOpportunities,
            progression: role.progression,
            salaryMin: role.salaryMin,
            salaryMax: role.salaryMax,
            salaryCurrency: "USD",
            salarySource: role.salarySource,
            growthOutlook: role.growthOutlook,
            growthSource: role.growthSource,
            demandLevel: role.demandLevel,
            difficulty: role.difficulty,
            timelineMonths: role.timelineMonths,
            resources: role.resources,
            roadmapTemplate: role.roadmapTemplate,
            isTrending: role.isTrending,
          })
          .onConflictDoNothing()
          .returning();

        if (insertedRole) {
          for (const req of role.requiredSkills) {
            await db.insert(careerSkills).values({
              careerRoleId: insertedRole.id,
              skillId: skillIdByName.get(req.name.toLowerCase()) ?? null,
              skillName: req.name,
              category: req.category,
              importance: "required",
              targetLevel: req.targetLevel,
              learningHours: req.hours,
              recommendedResource: req.resource,
            });
          }
          for (const nice of role.niceToHaveSkills) {
            await db.insert(careerSkills).values({
              careerRoleId: insertedRole.id,
              skillId: skillIdByName.get(nice.name.toLowerCase()) ?? null,
              skillName: nice.name,
              category: nice.category,
              importance: "nice_to_have",
              targetLevel: nice.targetLevel,
              learningHours: nice.hours,
              recommendedResource: nice.resource,
            });
          }
        }
      }

      // 3. Seed curated sample jobs
      const [{ value: jobCount }] = await db.select({ value: count() }).from(jobs);
      if (Number(jobCount) === 0) {
        for (const j of SEED_JOBS) {
          await db
            .insert(jobs)
            .values({
              slug: j.slug,
              title: j.title,
              company: j.company,
              companyLogo: j.companyLogo,
              location: j.location,
              workMode: j.workMode,
              jobType: j.jobType,
              experienceLevel: j.experienceLevel,
              salaryMin: j.salaryMin,
              salaryMax: j.salaryMax,
              salaryLabel: j.salaryLabel,
              sourceLabel: j.sourceLabel,
              isLiveListing: j.isLiveListing,
              externalUrl: j.externalUrl,
              description: j.description,
              responsibilities: j.responsibilities,
              requiredSkills: j.requiredSkills,
              benefits: j.benefits,
              deadline: j.deadline,
              postedLabel: j.postedLabel,
            })
            .onConflictDoNothing();
        }
      }

      // 4. Seed portfolio projects
      const [{ value: projCount }] = await db.select({ value: count() }).from(projects);
      if (Number(projCount) === 0) {
        for (const p of SEED_PROJECTS) {
          await db
            .insert(projects)
            .values({
              slug: p.slug,
              title: p.title,
              domain: p.domain,
              difficulty: p.difficulty,
              estimatedHours: p.estimatedHours,
              summary: p.summary,
              problemStatement: p.problemStatement,
              keyFeatures: p.keyFeatures,
              architecture: p.architecture,
              techStack: p.techStack,
              skillsCovered: p.skillsCovered,
              milestones: p.milestones,
              schemaAndApi: p.schemaAndApi,
              githubStructure: p.githubStructure,
              outcomes: p.outcomes,
              targetRoles: p.targetRoles,
            })
            .onConflictDoNothing();
        }
      }
    } catch (err) {
      seedPromise = null;
      throw err;
    }
  })();

  return seedPromise;
}

export async function ensureDemoStudentAccount() {
  await ensureCatalogSeeded();
  const demoEmail = "alex.rivera@careerx.dev";
  const existing = await db.select().from(users).where(eq(users.email, demoEmail)).limit(1);
  if (existing[0]) {
    return existing[0];
  }

  const passwordHash = await hashPassword("CareerXDemo!2026");
  const [user] = await db
    .insert(users)
    .values({
      name: "Alex Rivera",
      email: demoEmail,
      passwordHash,
      emailVerified: true,
      onboardingCompleted: true,
      onboardingStep: 6,
    })
    .returning();

  await db.insert(profiles).values({
    userId: user.id,
    location: "Austin, TX",
    bio: "Final-year Computer Science undergraduate focused on full-stack TypeScript systems, cloud infrastructure, and applied AI tools.",
    currentStatus: "student",
    targetRole: "Full-Stack Software Engineer",
    targetRoleSlug: "full-stack-software-engineer",
    preferredRoles: ["Full-Stack Software Engineer", "Backend Systems Engineer", "AI / Machine Learning Engineer"],
    preferredIndustries: ["Technology & SaaS", "Developer Tools", "Artificial Intelligence"],
    interests: ["Software", "AI/ML", "Cloud", "Product"],
    careerGoals: "Land a high-impact Full-Stack or Backend Software Engineering role upon graduating in 2026.",
    learningStyle: "hands-on",
    experienceSummary: "Software Engineering Intern at CampusLab (Summer 2025); Built 3 full-stack TypeScript & PostgreSQL apps.",
    linkedinUrl: "https://linkedin.com/in/alex-rivera-dev",
    githubUrl: "https://github.com/alex-rivera-dev",
    portfolioUrl: "https://alexrivera.dev",
    phone: "+1 (512) 555-0194",
    graduationYear: 2026,
  });

  await db.insert(userPreferences).values({
    userId: user.id,
    theme: "light",
    profileVisibility: "private",
    resumePrivacy: "private",
    aiContextEnabled: true,
  });

  await db.insert(education).values({
    userId: user.id,
    institution: "University of Texas at Austin",
    degree: "B.S. in Computer Science",
    specialization: "Systems & Distributed Computing",
    graduationYear: 2026,
    gpa: "3.82 / 4.0",
    isCurrent: true,
  });

  const starterSkills = [
    { name: "TypeScript", category: "technical", proficiency: "advanced", score: 80 },
    { name: "React", category: "technical", proficiency: "advanced", score: 78 },
    { name: "Python", category: "technical", proficiency: "intermediate", score: 65 },
    { name: "SQL", category: "technical", proficiency: "intermediate", score: 62 },
    { name: "Git", category: "tools", proficiency: "advanced", score: 82 },
    { name: "Node.js", category: "technical", proficiency: "intermediate", score: 60 },
    { name: "Problem Solving", category: "soft", proficiency: "advanced", score: 76 },
    { name: "Communication", category: "soft", proficiency: "advanced", score: 78 },
  ];

  for (const s of starterSkills) {
    await db.insert(userSkills).values({
      userId: user.id,
      skillName: s.name,
      category: s.category,
      proficiency: s.proficiency,
      score: s.score,
    });
  }

  const [roadmap] = await db
    .insert(roadmaps)
    .values({
      userId: user.id,
      title: "Full-Stack Software Engineer 90-Day Plan",
      targetRole: "Full-Stack Software Engineer",
      targetRoleSlug: "full-stack-software-engineer",
      status: "active",
      progressPercent: 40,
      estimatedWeeks: 12,
    })
    .returning();

  const items = [
    {
      phase: "Foundation",
      title: "Master Strict TypeScript Generics & Async Patterns",
      description: "Eliminate implicit any, practice discriminated unions, and build typed API clients.",
      skillTag: "TypeScript",
      estimatedHours: 16,
      completed: true,
      sortOrder: 1,
      resourceUrl: "https://www.typescriptlang.org/docs/",
    },
    {
      phase: "Core Skills",
      title: "Next.js App Router & Accessible UI Systems",
      description: "Ship server/client boundaries, optimistic forms, and keyboard navigation.",
      skillTag: "React",
      estimatedHours: 22,
      completed: true,
      sortOrder: 2,
      resourceUrl: "https://nextjs.org/learn",
    },
    {
      phase: "Core Skills",
      title: "PostgreSQL Indexing, Joins & Drizzle Transactions",
      description: "Close relational database skill gap with query plan analysis and schema migrations.",
      skillTag: "PostgreSQL",
      estimatedHours: 24,
      completed: false,
      sortOrder: 3,
      resourceUrl: "https://pgexercises.com/",
    },
    {
      phase: "Applied Projects",
      title: "Containerize Full-Stack Capstone with Docker & CI",
      description: "Package web + DB workflow with multi-stage Dockerfile and automated GitHub Actions checks.",
      skillTag: "Docker",
      estimatedHours: 20,
      completed: false,
      sortOrder: 4,
      resourceUrl: "https://docs.docker.com/get-started/",
    },
    {
      phase: "Interview & Readiness",
      title: "System Design Basics & 40 Core Coding Patterns",
      description: "Practice caching, pagination, rate limiting, and graph/tree interview questions.",
      skillTag: "System Design",
      estimatedHours: 24,
      completed: false,
      sortOrder: 5,
      resourceUrl: "https://github.com/donnemartin/system-design-primer",
    },
  ];

  for (const item of items) {
    await db.insert(roadmapItems).values({
      roadmapId: roadmap.id,
      userId: user.id,
      phase: item.phase,
      title: item.title,
      description: item.description,
      skillTag: item.skillTag,
      resourceUrl: item.resourceUrl,
      estimatedHours: item.estimatedHours,
      sortOrder: item.sortOrder,
      completed: item.completed,
      completedAt: item.completed ? new Date() : null,
    });
  }

  const structuredData = {
    personal: {
      fullName: "Alex Rivera",
      email: demoEmail,
      phone: "+1 (512) 555-0194",
      location: "Austin, TX",
      linkedin: "linkedin.com/in/alex-rivera-dev",
      github: "github.com/alex-rivera-dev",
      portfolio: "alexrivera.dev",
    },
    summary:
      "Final-year Computer Science student with hands-on internship experience building full-stack TypeScript, React, and SQL web applications. Passionate about clean developer tooling, accessible interfaces, and reliable backend APIs.",
    education: [
      {
        id: "edu-1",
        institution: "University of Texas at Austin",
        degree: "B.S. in Computer Science",
        specialization: "Systems & Distributed Computing",
        year: "2022 – 2026",
        gpa: "3.82 / 4.0",
      },
    ],
    experience: [
      {
        id: "exp-1",
        company: "CampusLab Research Systems",
        role: "Software Engineering Intern",
        duration: "May 2025 – Aug 2025",
        location: "Austin, TX",
        bullets: [
          "Built equipment reservation dashboard in React and TypeScript serving 1,400+ engineering students, reducing booking conflicts by 42%.",
          "Implemented REST endpoints in Node.js and SQL with role-based permissions and automated email reminders.",
        ],
      },
    ],
    skills: ["TypeScript", "React", "Next.js", "Node.js", "Python", "SQL", "Git", "Tailwind CSS"],
    projects: [
      {
        id: "proj-1",
        name: "PulseStatus — Open Uptime & Incident Monitor",
        techStack: "Next.js, TypeScript, PostgreSQL, Tailwind CSS",
        link: "github.com/alex-rivera-dev/pulsestatus",
        bullets: [
          "Engineered scheduled HTTP health checks tracking P95 response latency across 50+ endpoints.",
          "Designed normalized PostgreSQL schema with indexed time-range queries for sub-40ms dashboard loads.",
        ],
      },
    ],
    certifications: ["AWS Cloud Practitioner Essentials (Coursework)"],
    achievements: ["Dean's Honors List (4 semesters)", "Top 5 Finalist — Longhorn Hackathon 2025"],
    languages: ["English (Native)", "Spanish (Conversational)"],
    settings: {
      template: "modern" as const,
      font: "sans" as const,
      spacing: "normal" as const,
    },
  };

  const [resume] = await db
    .insert(resumes)
    .values({
      userId: user.id,
      title: "Alex Rivera — Full-Stack SWE Resume v1",
      targetRole: "Full-Stack Software Engineer",
      fileName: "Alex_Rivera_Resume_2026.pdf",
      fileType: "builder",
      rawText: `${structuredData.personal.fullName}\n${structuredData.summary}\nSkills: ${structuredData.skills.join(", ")}\n${structuredData.experience[0].bullets.join("\n")}`,
      structuredData,
      extractedSkills: structuredData.skills,
      completenessScore: 88,
      latestAnalysisScore: 81,
      isPrimary: true,
    })
    .returning();

  await db.insert(resumeAnalysis).values({
    resumeId: resume.id,
    userId: user.id,
    targetJobTitle: "Full-Stack Software Engineer",
    jobDescription: "TypeScript, React, Next.js, Node.js, PostgreSQL, Docker, CI/CD, testing.",
    overallScore: 81,
    atsReadabilityScore: 88,
    formattingScore: 90,
    skillsScore: 76,
    experienceScore: 80,
    projectsScore: 84,
    educationScore: 92,
    grammarScore: 89,
    matchedKeywords: ["TypeScript", "React", "Next.js", "Node.js", "SQL", "PostgreSQL"],
    missingKeywords: ["Docker", "CI/CD", "Integration Testing"],
    weakBullets: [
      {
        original: "Implemented REST endpoints in Node.js and SQL with role-based permissions and automated email reminders.",
        issue: "Strong technical context, but adding latency or reliability metrics will sharpen impact.",
        improved:
          "Architected 12 RBAC-protected Node.js and SQL REST endpoints handling 8,000+ weekly requests with automated transactional reminders.",
      },
    ],
    suggestions: [
      {
        id: "sug-1",
        section: "skills",
        title: "Highlight PostgreSQL & Container Tooling",
        after: "PostgreSQL, Docker, GitHub Actions CI",
        reason: "Full-Stack job descriptions frequently screen for explicit relational DB and container workflow familiarity.",
      },
      {
        id: "sug-2",
        section: "summary",
        title: "Sharpen Quantified Engineering Summary",
        before: structuredData.summary,
        after:
          "Final-year UT Austin CS student (3.82 GPA) with Software Engineering internship experience shipping full-stack TypeScript, React/Next.js, and PostgreSQL applications for 1,400+ active users.",
        reason: "Surfaces institution, quantified user scale, and core stack in the first 3 seconds of recruiter scan.",
      },
    ],
    appliedSuggestionIds: [],
  });

  const allJobs = await db.select().from(jobs).limit(2);
  if (allJobs[0]) {
    await db.insert(jobApplications).values({
      userId: user.id,
      jobId: allJobs[0].id,
      jobTitle: allJobs[0].title,
      company: allJobs[0].company,
      location: allJobs[0].location,
      jobType: allJobs[0].jobType,
      status: "Interview",
      applicationMode: "internal",
      resumeId: resume.id,
      applicantName: "Alex Rivera",
      applicantEmail: demoEmail,
      notes: "Completed online TypeScript assessment; 45-min technical interview scheduled.",
      interviewDate: "2026-05-18",
      history: [
        { status: "Applied", note: "Submitted via Career X internal flow", timestamp: new Date(Date.now() - 86400000 * 4).toISOString() },
        { status: "Interview", note: "Advanced to technical screen", timestamp: new Date(Date.now() - 86400000 * 1).toISOString() },
      ],
    });
  }

  await db.insert(notifications).values([
    {
      userId: user.id,
      type: "roadmap",
      title: "2 of 5 Roadmap Milestones Completed",
      message: "You finished 'Next.js App Router & Accessible UI Systems'. Next up: PostgreSQL Indexing & Transactions.",
      link: "/dashboard/roadmap",
      isRead: false,
    },
    {
      userId: user.id,
      type: "application",
      title: "Upcoming Interview: Veridian Cloud Labs",
      message: "Your Junior Full-Stack Engineer application is in Interview stage. Launch a mock session in Interview Prep.",
      link: "/dashboard/interview-prep",
      isRead: false,
    },
  ]);

  return user;
}
