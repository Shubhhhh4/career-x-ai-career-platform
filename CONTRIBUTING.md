# Contributing to Career X

Thank you for your interest in contributing to **Career X** (`career-x-ai-career-platform`)!

## 1. Local Development Quickstart

1. **Fork and clone** the repository:
   ```bash
   git clone https://github.com/your-username/career-x-ai-career-platform.git
   cd career-x-ai-career-platform
   npm install
   ```

2. **Start PostgreSQL** (via Docker Compose or local PostgreSQL 15+):
   ```bash
   cp .env.example .env
   docker compose up -d db
   npx drizzle-kit push
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```

## 2. Core Engineering Standards

- **Strict Functionality Rule:** Every clickable button, tab, filter, modal, and form must perform real persisted work. Never introduce decorative/dead buttons or simulated fake states.
- **Ethical AI & Resume Integrity:** Resume tailoring and analysis must never invent fake degrees, work history, or skills. Always surface transparent guidance disclaimers.
- **Owner-Only Authorization:** Every authenticated API route in `src/app/api/**` must resolve `getCurrentUser()` and scope database reads/mutations by `eq(table.userId, user.id)`.
- **Theme Parity:** Verify UI changes across both **Light** (`#FAFAFA` / `#FFFFFF`) and **Dark** (`#09090B` / `#111113`) themes as well as mobile (`375px`) and desktop (`1280px+`) viewports.

## 3. Pre-PR Validation Sequence

Before opening a Pull Request, run all checks from the repository root:

```bash
npx next typegen
npm exec tsc -- --noEmit --pretty false
npm run lint
npm run build
```

With the server running on port `3000`, run the end-to-end verification suite:

```bash
node scripts/verify-e2e.mjs
```

## 4. Commit Convention

Use clear, imperative commit prefixes:
- `feat:` — New user-facing workflow or API capability
- `fix:` — Bug fix or edge-case handling
- `ui:` — Design system, responsiveness, or accessibility polish
- `db:` — Drizzle schema or seed updates
- `docs:` — Documentation, architecture diagrams, or README updates
- `ci:` — GitHub Actions or Docker improvements
