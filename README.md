<div align="center">

# Career X

### **Build a career that moves you forward.**

AI-powered career development, skill-gap intelligence, personalized roadmaps, ethical resume studio, job readiness, and mock interview platform for students, graduates, freshers, and career switchers.

[![Next.js 16](https://img.shields.io/badge/Next.js-16.4-000000?logo=next.js)](https://nextjs.org/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45-C5F74F?logo=drizzle&logoColor=black)](https://orm.drizzle.team/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981.svg)](./LICENSE)

[**Features**](#2-feature-modules) • [**Screenshots**](#3-product-preview--screenshots) • [**Quickstart**](#4-local-installation--database-setup) • [**Architecture**](./docs/ARCHITECTURE.md) • [**API Docs**](./docs/API_REFERENCE.md) • [**Deployment**](./docs/DEPLOYMENT.md)

</div>

---

## 1. Why Career X?

Early-career candidates juggle scattered spreadsheets, static resume templates, generic chatbots, and opaque job boards. **Career X** (`career-x-ai-career-platform`) connects every step of career readiness inside a single minimal, high-craft full-stack workspace inspired by Linear, Craft, Vercel, Stripe, and Notion:

- **Zero Fabricated Claims:** Resume tailoring strictly reorganizes and sharpens your verified Career X skills and existing experience—never inventing fake credentials or guaranteeing ATS selection.
- **Transparent Data Provenance:** Career compensation ranges cite U.S. BLS Occupational Outlook benchmarks and marked market estimates; sample job listings are explicitly badged as `Curated Sample Listings` unless a live job provider key is configured.
- **100% Real Relational Persistence:** Every account, session, onboarding step, skill score, roadmap milestone, resume snapshot, Kanban application, chat session, and mock interview round is persisted in **PostgreSQL via Drizzle ORM** with strict owner-only authorization.

---

## 2. Feature Modules

| Module | Route | Capabilities |
| :--- | :--- | :--- |
| **Landing & Interactive Preview** | `/` | Hero, 4-tab live workspace preview, 6 capability pillars, featured career paths, 4-step workflow, FAQ accordion, Light/Dark toggle |
| **Authentication & Recovery** | `/signup`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email` | `crypto.scrypt` password hashing, strength meter, `HttpOnly` DB sessions, tokenized password recovery, email verification, 1-click **Demo Student Account** |
| **Persisted 6-Step Onboarding** | `/onboarding` | Step-by-step autosave across personal info, education, career stage, skill proficiencies, interests, target role & optional PDF/DOCX upload |
| **Executive Dashboard** | `/dashboard` | Weighted Career Readiness Score, profile completion, dynamic career match rankings, skill-gap snapshot, roadmap checklist & quick actions |
| **Career Explorer & Comparison** | `/dashboard/career-explorer`, `/dashboard/careers/[slug]` | 10+ tracks across 6 domains, U.S. BLS salary/outlook citations, side-by-side **2–3 Role Comparison**, resource bookmarks & 1-click Roadmap start |
| **Skills & Gap Matrix** | `/dashboard/skills` | Technical/Tools/Domain/Soft skill CRUD, Recharts proficiency vs. target chart, Mastered/Partial/Missing priority breakdown & 1-click Roadmap sync |
| **Personalized Roadmap** | `/dashboard/roadmap` | Phased milestones (`Foundation` → `Interview & Readiness`), completion toggles, custom task CRUD, pause/resume/restart & role regeneration |
| **Job Search & Apply Workflow** | `/dashboard/jobs`, `/dashboard/jobs/[id]` | Search, filters, sorting, pagination, skill-match scoring, external portal detection & 4-step internal Apply modal with duplicate prevention |
| **Application Tracker** | `/dashboard/applications` | **Kanban** & **List** views across 7 stages (`Saved`, `Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`, `Withdrawn`), interview dates & audit history |
| **Resume Studio** | `/dashboard/resume`, `/upload`, `/analysis`, `/builder` | Server-side PDF (`unpdf`) & DOCX (`mammoth`) parsing, 7-score ATS & bullet analyzer, ethical Before/After tailoring, live 3-template Builder & PDF export |
| **AI Career Mentor** | `/dashboard/mentor` | Profile-grounded chat sessions (`OPENAI_API_KEY` / `GEMINI_API_KEY` + deterministic Career X Context Engine fallback), suggested prompts, stop/retry/copy & feedback |
| **Mock Interview Studio** | `/dashboard/interview-prep` | Role-aligned Technical, Coding/SQL, Behavioral (STAR), and HR practice sessions with instant rubric scores, strengths, weaknesses & sample frameworks |
| **Portfolio Projects** | `/dashboard/projects` | Capstones across Full-Stack, Backend, AI/ML, Analytics, Security & Cloud with architecture specs, interactive milestones & GitHub directory blueprints |
| **Saved, Alerts, Profile & Settings** | `/dashboard/saved`, `/notifications`, `/profile`, `/settings` | 4-tab unified bookmarks, event-driven notifications, avatar upload, Light/Dark/System theme persistence, privacy controls, session revocation & confirmed account deletion |

---

## 3. Product Preview & Screenshots

### Landing Hero & Interactive Workspace Preview
![Career X Landing Hero](./docs/screenshots/01-landing-hero.svg)

### Personalized Dashboard (Dark Theme)
![Career X Dashboard Overview](./docs/screenshots/02-dashboard-overview.svg)

### Recharts Skill-Gap Matrix & 1-Click Roadmap Sync
![Career X Skill Gap Matrix](./docs/screenshots/03-skill-gap-matrix.svg)

### 7-Stage Kanban Application Tracker
![Career X Kanban Tracker](./docs/screenshots/04-kanban-applications.svg)

### Split Live ATS Resume Builder & Ethical Tailoring
![Career X Resume Studio](./docs/screenshots/05-resume-builder-ats.svg)

*(Vector UI previews live in [`docs/screenshots/`](./docs/screenshots) and can be swapped with high-DPI PNG captures at any time.)*

---

## 4. Local Installation & Database Setup

### Prerequisites
- **Node.js** `>= 20` and `npm`
- **PostgreSQL** `>= 15` (installed locally **or** via Docker Compose)

### Step-by-Step Setup

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/your-username/career-x-ai-career-platform.git
   cd career-x-ai-career-platform
   npm install
   ```

2. **Create your `.env` file from the template:**
   ```bash
   cp .env.example .env
   ```

3. **Start PostgreSQL** *(skip if you already have a local PostgreSQL instance running on port `5432`)*:
   ```bash
   docker compose up -d db
   ```

4. **Push the 25-table Drizzle ORM schema to PostgreSQL:**
   ```bash
   npx drizzle-kit push
   ```
   *(Catalog skills, career paths, curated sample jobs, and portfolio projects seed idempotently on first request.)*

5. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open **[http://localhost:3000](http://localhost:3000)** — create a new account or click **"Sign in with Demo Student Account (Alex Rivera)"** on `/login` for instant recruiter walkthrough access.

---

## 5. Environment Variables

Copy [`.env.example`](./.env.example) to `.env`. Only `DATABASE_URL` is required to run every feature locally:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `DATABASE_URL` | **Yes** | PostgreSQL connection string (`postgresql://postgres:postgres@127.0.0.1:5432/app_db`) |
| `OPENAI_API_KEY` | Optional | Enables OpenAI `gpt-4o-mini` inside `/api/mentor` (falls back cleanly to Career X Context Engine) |
| `GEMINI_API_KEY` | Optional | Enables Google `gemini-2.0-flash` inside `/api/mentor` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional | Enables Google OAuth Sign-In button on `/login` and `/signup` |
| `SMTP_HOST` / `RESEND_API_KEY` | Optional | Transactional email delivery (local mode surfaces tokenized reset/verify URLs transparently) |
| `JSEARCH_API_KEY` / `ADZUNA_APP_KEY` | Optional | Live external job feed ingestion (local mode clearly badges `Curated Sample Listings`) |

---

## 6. Repository Architecture

```text
career-x-ai-career-platform/
├── .github/
│   ├── ISSUE_TEMPLATE/          # Bug report & feature proposal templates
│   ├── workflows/ci.yml         # GitHub Actions CI (Postgres 16 + Lint + TSC + Build + E2E)
│   ├── dependabot.yml           # Automated weekly dependency security PRs
│   └── PULL_REQUEST_TEMPLATE.md # PR verification checklist
├── docs/
│   ├── screenshots/             # Renderable SVG product UI previews
│   ├── API_REFERENCE.md         # Full 16-route REST API specification
│   ├── ARCHITECTURE.md          # System Mermaid diagram, security & 25-table ER design
│   └── DEPLOYMENT.md            # Vercel + Neon, Railway, Render & Docker guides
├── scripts/
│   └── verify-e2e.mjs           # Automated 14-workflow full-stack integration test suite
├── src/
│   ├── app/
│   │   ├── api/                 # 16 authenticated Route Handler groups
│   │   ├── dashboard/           # Protected multi-page application workspace
│   │   ├── onboarding/          # Persisted 6-step onboarding wizard
│   │   ├── login/ signup/ ...   # Auth, password recovery & email verification pages
│   │   ├── globals.css          # Tailwind CSS v4 tokens & @media print PDF sheet rules
│   │   ├── icon.svg             # Vector CX brand icon
│   │   └── page.tsx             # Marketing landing page
│   ├── components/
│   │   ├── landing/             # Interactive landing showcase & preview tabs
│   │   ├── layout/              # Collapsible sidebar, mobile drawer & top header
│   │   ├── providers/           # Persistent Light/Dark/System theme & toast viewport
│   │   └── ui/                  # Cards, badges, modals, breadcrumbs, pagination, skeletons
│   ├── db/
│   │   ├── index.ts             # Pooled PostgreSQL Drizzle client
│   │   └── schema.ts            # 25 PostgreSQL tables with FKs, indexes & JSONB types
│   └── lib/
│       ├── ai-engine.ts         # Cloud LLM proxy + deterministic Career X Context Engine
│       ├── auth.ts              # Scrypt hashing, SHA-256 cookie sessions & rate limiting
│       ├── catalog-data.ts      # Sourced BLS careers, skills, sample jobs & projects
│       ├── ensure-seed.ts       # Idempotent catalog & demo student bootstrapper
│       └── utils.ts             # Skill-match scoring, password strength & formatters
├── Dockerfile                   # Multi-stage non-root production Node 22 Alpine image
├── docker-compose.yml           # Local PostgreSQL 16 + optional containerized web service
├── drizzle.config.ts            # Dynamic env-driven Drizzle Kit configuration
├── CHANGELOG.md                 # Release notes
├── CONTRIBUTING.md              # Contribution & validation workflow
├── LICENSE                      # MIT License
└── SECURITY.md                  # Security architecture & disclosure policy
```

---

## 7. Quality Checks & End-to-End Verification

Run the full static and build validation pipeline locally:

```bash
npx next typegen
npm exec tsc -- --noEmit --pretty false
npm run lint
npm run build
```

With the server running (`npm run start` or `npm run dev`), execute the 14-step full-stack E2E integration suite:

```bash
node scripts/verify-e2e.mjs
```

---

## 8. Uploading / Pushing to GitHub

This project is pre-initialized as a clean Git repository on branch `main` with `.env`, `node_modules/`, and `.next/` strictly ignored. To push to your GitHub account:

```bash
git remote add origin https://github.com/<your-username>/career-x-ai-career-platform.git
git branch -M main
git push -u origin main
```

---

## 9. Documentation Index

- [**System Architecture & Database Schema**](./docs/ARCHITECTURE.md)
- [**REST API Reference**](./docs/API_REFERENCE.md)
- [**Cloud & Docker Deployment Guide**](./docs/DEPLOYMENT.md)
- [**Contributing Guidelines**](./CONTRIBUTING.md)
- [**Security Policy**](./SECURITY.md)
- [**Changelog**](./CHANGELOG.md)

---

## License

Distributed under the [MIT License](./LICENSE).
