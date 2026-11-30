# Career X — System Architecture

## 1. High-Level Topology

```mermaid
flowchart TB
  subgraph Client["Browser Client (React 19 + Tailwind CSS v4)"]
    LP["Public Landing & Auth (/ , /login , /signup)"]
    ONB["Persisted 6-Step Onboarding (/onboarding)"]
    WS["Protected Workspace (/dashboard/**)"]
  end

  subgraph Server["Next.js 16 App Router Server"]
    RSC["Server Layouts & Route Guards"]
    API["16 Authenticated REST Route Groups (/api/**)"]
    AUTH["Session & Scrypt Security Layer (src/lib/auth.ts)"]
    AIE["AI Engine & Ethical Resume Analyzer (src/lib/ai-engine.ts)"]
    PARSE["Document Parser (unpdf + mammoth)"]
  end

  subgraph Data["Persistence & Optional Cloud Providers"]
    PG[("PostgreSQL 16 (25 Drizzle ORM Tables)")]
    LLM["Optional Cloud LLMs (OpenAI GPT-4o-mini / Gemini 2.0)"]
  end

  LP --> API
  ONB --> API
  WS --> RSC
  WS --> API
  RSC --> AUTH
  API --> AUTH
  API --> AIE
  API --> PARSE
  AUTH --> PG
  API --> PG
  AIE -. "When API Key Configured" .-> LLM
```

---

## 2. Core Design Decisions

### A. Server-Verified Cookie Sessions Over Stateless JWTs
Rather than storing non-revocable JWTs in `localStorage`, Career X issues 256-bit random tokens in `HttpOnly`, `SameSite=Lax` cookies (`careerx_session`) and persists only SHA-256 hashes in the `sessions` table. This enables:
- Immediate revocation of compromised or stale devices in **Settings → Security & Sessions**.
- Automatic invalidation of active sessions upon password reset or account deletion.
- Zero XSS token exfiltration surface.

### B. Hybrid AI Engine (`src/lib/ai-engine.ts`)
Career X never blocks local evaluation or open-source cloning behind mandatory paid API keys:
1. If `OPENAI_API_KEY` or `GEMINI_API_KEY` is configured in `.env`, `/api/mentor` securely proxies requests server-side with the user's verified database profile (respecting the `ai_context_enabled` privacy toggle).
2. If no external key is present, Career X transparently runs its deterministic **Profile-Grounded Context Engine**, synthesizing responses directly from the user's real `user_skills`, `career_skills` gaps, `roadmaps` progress, `resumes` score, and `job_applications` count.

### C. Ethical Resume Tailoring Guardrails
In `buildTailoredResumeDraft()` (`src/lib/ai-engine.ts`), tailoring a resume for a target job description **never** invents unverified skills, degrees, or work bullets:
- It cross-references target job keywords against both the base `resumes.structured_data` **and** the user's verified `user_skills` table.
- Verified skills that were previously omitted from the resume are surfaced, and matched skills are prioritized at the top.
- Keywords required by the job that the user does **not** possess are explicitly isolated in `stillMissing` with a prompt to learn them via **My Roadmap**.

---

## 3. Relational Database Schema (`src/db/schema.ts`)

All 25 PostgreSQL tables enforce primary keys, foreign-key `ON DELETE CASCADE` / `SET NULL` integrity, and lookup indexes:

| Domain | Tables | Key Relationships |
| :--- | :--- | :--- |
| **Identity & Preferences** | `users`, `sessions`, `profiles`, `education`, `user_preferences` | `1:1` `users → profiles`, `1:1` `users → user_preferences`, `1:N` `users → sessions`, `1:N` `users → education` |
| **Skills & Career Graph** | `skills`, `user_skills`, `career_roles`, `career_skills`, `career_recommendations` | `1:N` `career_roles → career_skills`, `1:N` `users → user_skills` |
| **Roadmaps** | `roadmaps`, `roadmap_items` | `1:N` `roadmaps → roadmap_items` (ordered by `sort_order`, recalculates `progress_percent`) |
| **Jobs & Applications** | `jobs`, `saved_jobs`, `job_applications` | `1:N` `users → job_applications` (7 statuses + JSONB audit `history` + duplicate guard) |
| **Resume Studio** | `resumes`, `resume_versions`, `resume_analysis` | `1:N` `resumes → resume_versions`, `1:N` `resumes → resume_analysis` |
| **Projects & Bookmarks** | `projects`, `saved_projects`, `saved_careers_resources` | Tracks saved careers, external resources, and milestone progress per project |
| **AI & Notifications** | `chat_sessions`, `chat_messages`, `interview_sessions`, `notifications` | `1:N` `chat_sessions → chat_messages`, rubric-scored `interview_sessions`, event-driven `notifications` |
