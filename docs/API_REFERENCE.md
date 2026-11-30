# Career X — REST API Reference

All endpoints live under `src/app/api/**` and return JSON responses (`Content-Type: application/json`). Protected endpoints require a valid `careerx_session` `HttpOnly` cookie and enforce owner-only authorization (`401 Unauthorized` when unauthenticated).

---

## 1. Health & Authentication

### `GET /api/health`
Verifies PostgreSQL connectivity (`SELECT 1`).
- **Response `200`:** `{ "ok": true }`

### `POST /api/auth/signup`
Creates a new user account, hashes the password via `crypto.scrypt`, initializes `profiles` and `user_preferences`, and sets the session cookie.
- **Body:** `{ "name": string, "email": string, "password": string, "confirmPassword": string, "termsAccepted": boolean }`
- **Responses:** `200` (created), `400` (validation error), `409` (email exists), `429` (rate limited).

### `POST /api/auth/login`
Authenticates credentials or provisions the instant Demo Student Workspace (`{ "demo": true }`).
- **Body:** `{ "email": string, "password": string, "rememberMe"?: boolean }` or `{ "demo": true }`
- **Responses:** `200` (`{ "ok": true, "redirectTo": "/dashboard" }`), `401` (invalid credentials).

### `POST /api/auth/logout`
Deletes the active session hash from PostgreSQL and clears the session cookie.

### `GET /api/auth/me`
Returns current authentication state, unread notification count, OAuth availability, and active AI provider metadata.

### `POST /api/auth/forgot-password` & `POST /api/auth/reset-password`
Generates 1-hour cryptographic reset tokens and updates password hashes while revoking stale sessions.

### `POST /api/auth/verify-email`
Confirms email verification tokens or generates a fresh verification token (`{ "resend": true }`).

---

## 2. Onboarding & Dashboard

### `GET /api/onboarding` • `POST /api/onboarding`
Loads or persists step-by-step onboarding progress (`step: 1..6`). Passing `"complete": true` marks onboarding finished and auto-generates the user's initial personalized `roadmaps` + `roadmap_items`.

### `GET /api/dashboard`
Computes the weighted **Career Readiness Score**, profile completion percentage, top 4 career matches, skill-gap summary, active roadmap items, top matched jobs, primary resume score, application stage counts, and recent notifications.

---

## 3. Careers, Skills & Roadmaps

### `GET /api/careers`
Lists career tracks with optional `?category=` and `?q=` filters, dynamically calculating `matchScore`, `matchedSkills`, and `missingSkills` for signed-in users.

### `GET /api/careers/[slug]`
Returns full career details, responsibilities, progression ladder, sourced salary/growth benchmarks, personalized skill-gap breakdown, aligned sample jobs, and aligned portfolio projects.

### `GET /api/skills` • `POST /api/skills` • `DELETE /api/skills?id=`
- `GET ?roleSlug=`: Returns user skills, skill catalog, and target role `gapAnalysis` (`mastered`, `partial`, `missing`, `priority`, `learningHours`).
- `POST`:
  - Default: Upserts a user skill (`{ "skillName", "category", "proficiency" }`).
  - `action: "set_target_role"`: Updates primary target career role.
  - `action: "add_gaps_to_roadmap"`: Appends missing/partial skills directly into the user's active roadmap.

### `GET /api/roadmap` • `POST /api/roadmap` • `PATCH /api/roadmap` • `DELETE /api/roadmap?itemId=`
Generates role-specific personalized roadmaps (`action: "generate"`), creates custom tasks, toggles completion timestamps, recalculates `progressPercent`, and pauses/resumes/restarts roadmaps.

---

## 4. Jobs & Kanban Application Tracker

### `GET /api/jobs`
Supports `?q=`, `?jobType=`, `?workMode=`, `?minSalary=`, `?sort=match|salary|recent`, `?page=`, `?pageSize=`, or single-job lookup via `?id=`.

### `GET /api/applications` • `POST /api/applications` • `PATCH /api/applications` • `DELETE /api/applications?id=`
Manages all 7 application stages (`Saved`, `Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`, `Withdrawn`), enforces duplicate-application prevention (`409 Conflict`), and records timestamped stage transition history.

---

## 5. Resume Studio

### `GET /api/resumes` • `POST /api/resumes` • `PATCH /api/resumes` • `DELETE /api/resumes?id=`
Manages structured ATS resumes, primary resume selection, duplication, autosaving, and version snapshots (`saveVersionSnapshot: true`).

### `POST /api/resumes/upload`
`multipart/form-data` endpoint (`file`, `targetRole`). Parses `.pdf` (`unpdf`), `.docx` (`mammoth`), and `.txt` files up to 5 MB, extracts skills into `user_skills`, and stores an initial `resume_analysis`.

### `POST /api/resumes/analyze`
Supports three actions:
- `"analyze"`: Computes 7 sub-scores, matched/missing keywords, weak bullets, and actionable suggestions.
- `"apply_suggestion"`: Applies a single approved suggestion to the structured resume.
- `"tailor_preview"` & `"save_tailored"`: Generates and persists non-fabricating tailored resume versions.

---

## 6. AI Mentor, Interview Prep, Projects, Saved, Notifications, Profile & Settings

- `/api/mentor` (`GET, POST, PATCH, DELETE`): Chat session management, context-grounded responses, and message thumbs-up/down feedback.
- `/api/interview-prep` (`GET, POST`): Generates Technical/Coding/Behavioral/HR question sets and evaluates submitted answers with rubric scores, strengths, weaknesses, and improved examples.
- `/api/projects` (`GET, POST`): Lists portfolio capstones by domain/difficulty and schedules projects into **My Roadmap**.
- `/api/saved` (`GET, POST, DELETE`): Unified bookmarking across Careers, Jobs, Projects (with milestone checklists), and Learning Resources.
- `/api/notifications` (`GET, PATCH, DELETE`): Marks individual or all event notifications read and deletes notifications.
- `/api/profile` (`GET, PATCH`) & `/api/settings` (`GET, PATCH, DELETE`): Updates profile/education/avatar, theme & AI privacy preferences, password rotation, multi-device session revocation, and confirmed (`?confirm=DELETE`) account removal.
