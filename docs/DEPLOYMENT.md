# Career X — Deployment Guide

Career X can be deployed to any Node.js + PostgreSQL hosting environment.

---

## Option A: Vercel + Neon / Supabase PostgreSQL (Recommended Serverless)

1. **Create a Managed PostgreSQL Database:**
   - Provision a free PostgreSQL 16 database on [Neon](https://neon.tech) or [Supabase](https://supabase.com) and copy your pooled connection string (`DATABASE_URL`).

2. **Push the Database Schema:**
   ```bash
   DATABASE_URL="postgresql://user:pass@ep-host.neon.tech/neondb?sslmode=require" npx drizzle-kit push
   ```

3. **Import Repository into Vercel:**
   - Push `career-x-ai-career-platform` to GitHub and import the repository in Vercel.
   - Add Environment Variables in Vercel Project Settings:
     - `DATABASE_URL` *(Required)*
     - `OPENAI_API_KEY` or `GEMINI_API_KEY` *(Optional — enables cloud LLM mentor)*
     - `HTTPS=true` *(Recommended in HTTPS production so session cookies set `Secure`)*

4. **Deploy:**
   - Vercel automatically runs `npm run build` and deploys all App Router pages and API routes.
   - Verify `/api/health` returns `{"ok":true}`.

---

## Option B: Railway or Render (Integrated Web + PostgreSQL)

1. Create a new project in **Railway** or **Render** and attach a **PostgreSQL** plugin/database.
2. Connect your GitHub repository (`career-x-ai-career-platform`).
3. Set the **Build Command**:
   ```bash
   npm ci && npx drizzle-kit push && npm run build
   ```
4. Set the **Start Command**:
   ```bash
   npm run start
   ```
5. Link `DATABASE_URL` to the managed PostgreSQL service and configure `/api/health` as the platform healthcheck path.

---

## Option C: Self-Hosted Docker Compose

Run both PostgreSQL 16 and the production Next.js container on any Linux VM:

```bash
cp .env.example .env
docker compose --profile fullstack up -d --build
```

The container automatically pushes Drizzle schema updates on startup and exposes Career X on `http://localhost:3000`.
