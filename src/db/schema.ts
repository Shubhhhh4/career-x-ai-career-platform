import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// 1. USERS
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    verificationToken: text("verification_token"),
    resetToken: text("reset_token"),
    resetTokenExpiresAt: timestamp("reset_token_expires_at"),
    googleId: text("google_id"),
    role: text("role").default("user").notNull(),
    onboardingCompleted: boolean("onboarding_completed").default(false).notNull(),
    onboardingStep: integer("onboarding_step").default(1).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("users_email_idx").on(table.email)]
);

// 2. SESSIONS
export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    rememberMe: boolean("remember_me").default(false).notNull(),
    userAgent: text("user_agent"),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_idx").on(table.tokenHash),
    index("sessions_user_id_idx").on(table.userId),
  ]
);

// 3. PROFILES
export const profiles = pgTable(
  "profiles",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    location: text("location").default(""),
    avatarUrl: text("avatar_url").default(""),
    bio: text("bio").default(""),
    currentStatus: text("current_status").default("student").notNull(),
    targetRole: text("target_role").default("Full-Stack Software Engineer"),
    targetRoleSlug: text("target_role_slug").default("full-stack-software-engineer"),
    preferredRoles: jsonb("preferred_roles").$type<string[]>().default([]).notNull(),
    preferredIndustries: jsonb("preferred_industries").$type<string[]>().default([]).notNull(),
    interests: jsonb("interests").$type<string[]>().default([]).notNull(),
    careerGoals: text("career_goals").default(""),
    learningStyle: text("learning_style").default("hands-on"),
    experienceSummary: text("experience_summary").default(""),
    linkedinUrl: text("linkedin_url").default(""),
    githubUrl: text("github_url").default(""),
    portfolioUrl: text("portfolio_url").default(""),
    phone: text("phone").default(""),
    graduationYear: integer("graduation_year"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("profiles_user_id_idx").on(table.userId)]
);

// 4. EDUCATION
export const education = pgTable(
  "education",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    institution: text("institution").notNull(),
    degree: text("degree").notNull(),
    specialization: text("specialization").default(""),
    graduationYear: integer("graduation_year"),
    gpa: text("gpa").default(""),
    isCurrent: boolean("is_current").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("education_user_id_idx").on(table.userId)]
);

// 5. SKILLS CATALOG
export const skills = pgTable(
  "skills",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    category: text("category").default("technical").notNull(), // technical | soft | tools | domain
    domain: text("domain").default("Software Engineering"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("skills_slug_idx").on(table.slug),
    uniqueIndex("skills_name_idx").on(table.name),
  ]
);

// 6. USER SKILLS
export const userSkills = pgTable(
  "user_skills",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    skillId: integer("skill_id").references(() => skills.id, { onDelete: "set null" }),
    skillName: text("skill_name").notNull(),
    category: text("category").default("technical").notNull(),
    proficiency: text("proficiency").default("intermediate").notNull(), // beginner | intermediate | advanced | expert
    score: integer("score").default(55).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("user_skills_user_id_idx").on(table.userId)]
);

// 7. CAREER ROLES
export interface CareerResourceItem {
  title: string;
  provider: string;
  type: string;
  url: string;
  duration: string;
}

export const careerRoles = pgTable(
  "career_roles",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    category: text("category").notNull(), // Software Engineering | Data & AI | Cybersecurity | Cloud & DevOps | Business & Product | Design
    industry: text("industry").default("Technology").notNull(),
    experienceLevel: text("experience_level").default("Entry-Level / Fresher").notNull(),
    summary: text("summary").notNull(),
    overview: text("overview").notNull(),
    responsibilities: jsonb("responsibilities").$type<string[]>().default([]).notNull(),
    tools: jsonb("tools").$type<string[]>().default([]).notNull(),
    educationPath: text("education_path").notNull(),
    entryOpportunities: jsonb("entry_opportunities").$type<string[]>().default([]).notNull(),
    progression: jsonb("progression").$type<string[]>().default([]).notNull(),
    salaryMin: integer("salary_min").notNull(),
    salaryMax: integer("salary_max").notNull(),
    salaryCurrency: text("salary_currency").default("USD").notNull(),
    salarySource: text("salary_source").notNull(),
    growthOutlook: text("growth_outlook").notNull(),
    growthSource: text("growth_source").notNull(),
    demandLevel: text("demand_level").default("High").notNull(),
    difficulty: text("difficulty").default("Moderate").notNull(),
    timelineMonths: integer("timeline_months").default(6).notNull(),
    resources: jsonb("resources").$type<CareerResourceItem[]>().default([]).notNull(),
    roadmapTemplate: jsonb("roadmap_template")
      .$type<{ phase: string; title: string; description: string; skillTag: string; estimatedHours: number; resourceUrl: string }[]>()
      .default([])
      .notNull(),
    isTrending: boolean("is_trending").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("career_roles_slug_idx").on(table.slug)]
);

// 8. CAREER SKILLS
export const careerSkills = pgTable(
  "career_skills",
  {
    id: serial("id").primaryKey(),
    careerRoleId: integer("career_role_id")
      .notNull()
      .references(() => careerRoles.id, { onDelete: "cascade" }),
    skillId: integer("skill_id").references(() => skills.id, { onDelete: "set null" }),
    skillName: text("skill_name").notNull(),
    category: text("category").default("technical").notNull(),
    importance: text("importance").default("required").notNull(), // required | nice_to_have
    targetLevel: integer("target_level").default(75).notNull(),
    learningHours: integer("learning_hours").default(24).notNull(),
    recommendedResource: text("recommended_resource").default(""),
  },
  (table) => [index("career_skills_role_id_idx").on(table.careerRoleId)]
);

// 9. CAREER RECOMMENDATIONS
export const careerRecommendations = pgTable(
  "career_recommendations",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    careerRoleId: integer("career_role_id")
      .notNull()
      .references(() => careerRoles.id, { onDelete: "cascade" }),
    matchScore: integer("match_score").notNull(),
    reasoning: text("reasoning").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("career_recommendations_user_idx").on(table.userId)]
);

// 10. ROADMAPS
export const roadmaps = pgTable(
  "roadmaps",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    targetRole: text("target_role").notNull(),
    targetRoleSlug: text("target_role_slug").notNull(),
    status: text("status").default("active").notNull(), // active | paused | completed
    progressPercent: integer("progress_percent").default(0).notNull(),
    estimatedWeeks: integer("estimated_weeks").default(12).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("roadmaps_user_id_idx").on(table.userId)]
);

// 11. ROADMAP ITEMS
export const roadmapItems = pgTable(
  "roadmap_items",
  {
    id: serial("id").primaryKey(),
    roadmapId: integer("roadmap_id")
      .notNull()
      .references(() => roadmaps.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    phase: text("phase").default("Core Skills").notNull(),
    title: text("title").notNull(),
    description: text("description").default("").notNull(),
    skillTag: text("skill_tag").default("General").notNull(),
    resourceUrl: text("resource_url").default(""),
    estimatedHours: integer("estimated_hours").default(10).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    completed: boolean("completed").default(false).notNull(),
    completedAt: timestamp("completed_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("roadmap_items_roadmap_idx").on(table.roadmapId),
    index("roadmap_items_user_idx").on(table.userId),
  ]
);

// 12. JOBS
export const jobs = pgTable(
  "jobs",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    company: text("company").notNull(),
    companyLogo: text("company_logo").default("").notNull(),
    location: text("location").notNull(),
    workMode: text("work_mode").default("hybrid").notNull(), // remote | hybrid | onsite
    jobType: text("job_type").default("full-time").notNull(), // internship | full-time | part-time
    experienceLevel: text("experience_level").default("Entry-Level (0-2 yrs)").notNull(),
    salaryMin: integer("salary_min").notNull(),
    salaryMax: integer("salary_max").notNull(),
    salaryLabel: text("salary_label").notNull(),
    sourceLabel: text("source_label").default("Sample Curated Listing").notNull(),
    isLiveListing: boolean("is_live_listing").default(false).notNull(),
    externalUrl: text("external_url").default(""),
    description: text("description").notNull(),
    responsibilities: jsonb("responsibilities").$type<string[]>().default([]).notNull(),
    requiredSkills: jsonb("required_skills").$type<string[]>().default([]).notNull(),
    benefits: jsonb("benefits").$type<string[]>().default([]).notNull(),
    deadline: text("deadline"),
    postedLabel: text("posted_label").default("Sample Listing").notNull(),
    postedAt: timestamp("posted_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("jobs_slug_idx").on(table.slug)]
);

// 13. SAVED JOBS
export const savedJobs = pgTable(
  "saved_jobs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    jobId: integer("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("saved_jobs_user_idx").on(table.userId)]
);

// 14. RESUMES (defined before job_applications so FK works cleanly)
export interface ResumeStructuredData {
  personal: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    github: string;
    portfolio: string;
  };
  summary: string;
  education: {
    id: string;
    institution: string;
    degree: string;
    specialization: string;
    year: string;
    gpa: string;
  }[];
  experience: {
    id: string;
    company: string;
    role: string;
    duration: string;
    location: string;
    bullets: string[];
  }[];
  skills: string[];
  projects: {
    id: string;
    name: string;
    techStack: string;
    link: string;
    bullets: string[];
  }[];
  certifications: string[];
  achievements: string[];
  languages: string[];
  settings: {
    template: "modern" | "classic" | "compact";
    font: "sans" | "serif" | "mono";
    spacing: "compact" | "normal" | "relaxed";
  };
}

export const resumes = pgTable(
  "resumes",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    targetRole: text("target_role").default("Software Engineer").notNull(),
    fileName: text("file_name").default(""),
    fileType: text("file_type").default("builder").notNull(), // pdf | docx | txt | builder | tailored
    fileSize: integer("file_size").default(0).notNull(),
    rawText: text("raw_text").default("").notNull(),
    structuredData: jsonb("structured_data").$type<ResumeStructuredData>().notNull(),
    extractedSkills: jsonb("extracted_skills").$type<string[]>().default([]).notNull(),
    completenessScore: integer("completeness_score").default(65).notNull(),
    latestAnalysisScore: integer("latest_analysis_score").default(0).notNull(),
    isPrimary: boolean("is_primary").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("resumes_user_id_idx").on(table.userId)]
);

// 15. JOB APPLICATIONS
export interface ApplicationHistoryEntry {
  status: string;
  note: string;
  timestamp: string;
}

export const jobApplications = pgTable(
  "job_applications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    jobId: integer("job_id").references(() => jobs.id, { onDelete: "set null" }),
    jobTitle: text("job_title").notNull(),
    company: text("company").notNull(),
    location: text("location").default("Remote").notNull(),
    jobType: text("job_type").default("full-time").notNull(),
    status: text("status").default("Applied").notNull(), // Saved | Applied | Assessment | Interview | Offer | Rejected | Withdrawn
    applicationMode: text("application_mode").default("internal").notNull(), // internal | external | manual
    resumeId: integer("resume_id").references(() => resumes.id, { onDelete: "set null" }),
    applicantName: text("applicant_name").default(""),
    applicantEmail: text("applicant_email").default(""),
    applicantPhone: text("applicant_phone").default(""),
    linkedinUrl: text("linkedin_url").default(""),
    portfolioUrl: text("portfolio_url").default(""),
    coverLetter: text("cover_letter").default(""),
    notes: text("notes").default(""),
    interviewDate: text("interview_date").default(""),
    history: jsonb("history").$type<ApplicationHistoryEntry[]>().default([]).notNull(),
    appliedAt: timestamp("applied_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("job_applications_user_idx").on(table.userId)]
);

// 16. RESUME VERSIONS
export const resumeVersions = pgTable(
  "resume_versions",
  {
    id: serial("id").primaryKey(),
    resumeId: integer("resume_id")
      .notNull()
      .references(() => resumes.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").default(1).notNull(),
    label: text("label").notNull(),
    targetJobTitle: text("target_job_title").default(""),
    structuredData: jsonb("structured_data").$type<ResumeStructuredData>().notNull(),
    rawText: text("raw_text").default("").notNull(),
    changeSummary: text("change_summary").default(""),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("resume_versions_resume_idx").on(table.resumeId)]
);

// 17. RESUME ANALYSIS
export interface ResumeSuggestionItem {
  id: string;
  section: "summary" | "bullets" | "skills" | "formatting";
  title: string;
  before?: string;
  after: string;
  reason: string;
}

export const resumeAnalysis = pgTable(
  "resume_analysis",
  {
    id: serial("id").primaryKey(),
    resumeId: integer("resume_id")
      .notNull()
      .references(() => resumes.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetJobTitle: text("target_job_title").default("").notNull(),
    jobDescription: text("job_description").default("").notNull(),
    overallScore: integer("overall_score").notNull(),
    atsReadabilityScore: integer("ats_readability_score").notNull(),
    formattingScore: integer("formatting_score").notNull(),
    skillsScore: integer("skills_score").notNull(),
    experienceScore: integer("experience_score").notNull(),
    projectsScore: integer("projects_score").notNull(),
    educationScore: integer("education_score").default(80).notNull(),
    grammarScore: integer("grammar_score").notNull(),
    matchedKeywords: jsonb("matched_keywords").$type<string[]>().default([]).notNull(),
    missingKeywords: jsonb("missing_keywords").$type<string[]>().default([]).notNull(),
    weakBullets: jsonb("weak_bullets")
      .$type<{ original: string; issue: string; improved: string }[]>()
      .default([])
      .notNull(),
    suggestions: jsonb("suggestions").$type<ResumeSuggestionItem[]>().default([]).notNull(),
    appliedSuggestionIds: jsonb("applied_suggestion_ids").$type<string[]>().default([]).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("resume_analysis_resume_idx").on(table.resumeId)]
);

// 18. PROJECTS
export const projects = pgTable(
  "projects",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    domain: text("domain").notNull(), // Web | Backend | AI/ML | Analytics | Cybersecurity | Cloud | Full-Stack
    difficulty: text("difficulty").notNull(), // Beginner | Intermediate | Advanced
    estimatedHours: integer("estimated_hours").notNull(),
    summary: text("summary").notNull(),
    problemStatement: text("problem_statement").notNull(),
    keyFeatures: jsonb("key_features").$type<string[]>().default([]).notNull(),
    architecture: text("architecture").notNull(),
    techStack: jsonb("tech_stack").$type<string[]>().default([]).notNull(),
    skillsCovered: jsonb("skills_covered").$type<string[]>().default([]).notNull(),
    milestones: jsonb("milestones").$type<string[]>().default([]).notNull(),
    schemaAndApi: text("schema_and_api").notNull(),
    githubStructure: text("github_structure").notNull(),
    outcomes: jsonb("outcomes").$type<string[]>().default([]).notNull(),
    targetRoles: jsonb("target_roles").$type<string[]>().default([]).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("projects_slug_idx").on(table.slug)]
);

// 19. SAVED PROJECTS
export const savedProjects = pgTable(
  "saved_projects",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    status: text("status").default("saved").notNull(), // saved | in_progress | completed
    githubRepoUrl: text("github_repo_url").default(""),
    completedMilestones: jsonb("completed_milestones").$type<number[]>().default([]).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("saved_projects_user_idx").on(table.userId)]
);

// 20. SAVED CAREERS & RESOURCES
export const savedCareersResources = pgTable(
  "saved_careers_resources",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    itemType: text("item_type").notNull(), // career | resource
    careerRoleId: integer("career_role_id").references(() => careerRoles.id, {
      onDelete: "cascade",
    }),
    title: text("title").notNull(),
    subtitle: text("subtitle").default(""),
    url: text("url").default(""),
    category: text("category").default(""),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("saved_careers_resources_user_idx").on(table.userId)]
);

// 21. CHAT SESSIONS
export const chatSessions = pgTable(
  "chat_sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").default("New Career Strategy Chat").notNull(),
    contextTopic: text("context_topic").default("general").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("chat_sessions_user_idx").on(table.userId)]
);

// 22. CHAT MESSAGES
export const chatMessages = pgTable(
  "chat_messages",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => chatSessions.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // user | assistant
    content: text("content").notNull(),
    feedback: text("feedback"), // up | down | null
    provider: text("provider").default("career-x-engine"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("chat_messages_session_idx").on(table.sessionId)]
);

// 23. INTERVIEW SESSIONS
export interface InterviewQuestionItem {
  id: string;
  type: "Technical" | "Behavioral" | "HR" | "Coding";
  question: string;
  hint: string;
  keyPoints: string[];
}

export interface InterviewAnswerEvaluation {
  questionId: string;
  answer: string;
  score: number;
  strengths: string[];
  weaknesses: string[];
  improvedExample: string;
  submittedAt: string;
}

export const interviewSessions = pgTable(
  "interview_sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetRole: text("target_role").notNull(),
    difficulty: text("difficulty").default("Entry").notNull(), // Entry | Intermediate | Advanced
    category: text("category").default("Mixed").notNull(), // Technical | Behavioral | HR | Coding | Mixed
    questions: jsonb("questions").$type<InterviewQuestionItem[]>().default([]).notNull(),
    answers: jsonb("answers").$type<InterviewAnswerEvaluation[]>().default([]).notNull(),
    overallScore: integer("overall_score").default(0).notNull(),
    strengths: jsonb("strengths").$type<string[]>().default([]).notNull(),
    weaknesses: jsonb("weaknesses").$type<string[]>().default([]).notNull(),
    studyPlan: jsonb("study_plan").$type<string[]>().default([]).notNull(),
    status: text("status").default("in_progress").notNull(), // in_progress | completed
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("interview_sessions_user_idx").on(table.userId)]
);

// 24. NOTIFICATIONS
export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").default("career").notNull(), // application | roadmap | resume | career | interview | account
    title: text("title").notNull(),
    message: text("message").notNull(),
    link: text("link").default("/dashboard"),
    isRead: boolean("is_read").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("notifications_user_idx").on(table.userId)]
);

// 25. USER PREFERENCES
export const userPreferences = pgTable(
  "user_preferences",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    theme: text("theme").default("light").notNull(), // light | dark | system
    profileVisibility: text("profile_visibility").default("private").notNull(),
    resumePrivacy: text("resume_privacy").default("private").notNull(),
    aiContextEnabled: boolean("ai_context_enabled").default(true).notNull(),
    emailNotifications: boolean("email_notifications").default(true).notNull(),
    careerUpdates: boolean("career_updates").default(true).notNull(),
    applicationReminders: boolean("application_reminders").default(true).notNull(),
    roadmapReminders: boolean("roadmap_reminders").default(true).notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("user_preferences_user_idx").on(table.userId)]
);
