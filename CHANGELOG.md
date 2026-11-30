# Changelog

All notable changes to **Career X** are documented in this file following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.0] - 2026-04-20

### Added
- **Marketing & Product Preview (`/`):** Minimal Craft/Linear-inspired landing page with interactive 4-tab product preview, featured career tracks, 4-step workflow, transparency commitment, and FAQ accordion.
- **Authentication & Recovery (`/signup`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email`):** `crypto.scrypt` password hashing, strength meter, PostgreSQL-backed `HttpOnly` sessions, tokenized password recovery, email verification, and 1-click Demo Student Workspace login.
- **Persisted 6-Step Onboarding (`/onboarding`):** Step-by-step autosaved onboarding across personal details, education, career stage, skill proficiencies, target roles, and optional resume upload, culminating in automatic roadmap generation.
- **Personalized Dashboard (`/dashboard`):** Weighted Career Readiness Score, profile completion, dynamic career match rankings, skill-gap snapshot, roadmap progress, matched jobs, Kanban pipeline counts, and recent notifications.
- **Career Explorer & Comparison (`/dashboard/career-explorer`, `/dashboard/careers/[slug]`):** 10+ deep career tracks across 6 categories with U.S. BLS benchmark citations, side-by-side 2–3 role comparison modal, and 1-click roadmap adoption.
- **Skill-Gap Analyzer (`/dashboard/skills`):** Technical/Tools/Domain/Soft skill inventory, Recharts proficiency vs. target bar chart, Mastered/Partial/Missing priority matrix, and 1-click synchronization to Roadmaps.
- **Career Roadmap (`/dashboard/roadmap`):** Phased milestones, completion toggle, custom milestone CRUD, pause/resume/restart controls, and dynamic role switching.
- **Jobs, Apply Workflow & Kanban Tracker (`/dashboard/jobs`, `/dashboard/jobs/[id]`, `/dashboard/applications`):** Skill-match job sorting, transparent `Curated Sample Listing` badges, internal 4-step apply modal, external portal handling, duplicate-submission prevention, and 7-stage Kanban + List views.
- **Resume Studio (`/dashboard/resume`, `/upload`, `/analysis`, `/builder`):** Server-side PDF (`unpdf`) and DOCX (`mammoth`) parsing, 7-dimension ATS & bullet analyzer, non-fabricating Before/After tailoring, and live 3-template ATS Resume Builder with version snapshots and PDF print export.
- **AI Career Mentor & Mock Interview Prep (`/dashboard/mentor`, `/dashboard/interview-prep`):** Profile-grounded AI Mentor (`OPENAI_API_KEY` / `GEMINI_API_KEY` + deterministic Career X Context Engine fallback) and rubric-based Technical, Coding, Behavioral, and HR mock interviews.
- **Portfolio Projects, Unified Saved Hub, Notifications, Profile & Settings:** Role-aligned project blueprints with milestone checklists, 4-tab Saved manager, event-driven notifications, avatar upload, Light/Dark/System theme persistence, privacy toggles, session management, and confirmed account deletion.
- **GitHub & DevOps Infrastructure:** GitHub Actions CI workflow, multi-stage `Dockerfile`, `docker-compose.yml`, E2E test runner (`scripts/verify-e2e.mjs`), and full architecture/API/deployment docs.
