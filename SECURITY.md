# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `1.x` (`main`) | :white_check_mark: Supported |

## Built-In Security Architecture

Career X is designed with defense-in-depth defaults:

1. **Password Storage:** Passwords are never stored in plaintext or fast hashes; `src/lib/auth.ts` uses `crypto.scrypt` with unique 16-byte cryptographic random salts and timing-safe comparison (`crypto.timingSafeEqual`).
2. **Database-Backed Sessions:** Raw 256-bit session tokens are transmitted solely via `HttpOnly`, `SameSite=Lax` cookies, while only SHA-256 hashes (`token_hash`) are stored in PostgreSQL (`sessions` table). Password resets immediately revoke active sessions.
3. **Owner-Only Access Control:** Server layouts (`src/app/dashboard/layout.tsx`) redirect unauthenticated visitors before rendering private workspaces, and every API handler enforces `user_id` ownership predicates in Drizzle ORM queries.
4. **Parameterized SQL:** All database interactions go through Drizzle ORM parameterized queries, preventing SQL injection.
5. **Secret Isolation:** Third-party LLM or OAuth keys (`OPENAI_API_KEY`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_SECRET`) are read strictly inside server-side Route Handlers via `process.env` and are never exposed in client bundles (`NEXT_PUBLIC_*` is never used for secrets).
6. **File Upload Validation:** Resume uploads validate file extensions (`.pdf`, `.docx`, `.txt`), enforce a strict 5 MB payload cap, and parse text in memory without executing uploaded binaries.

## Reporting a Vulnerability

Please **do not** open public GitHub issues for sensitive security vulnerabilities.  
Instead, open a private GitHub Security Advisory on the repository's **Security → Advisories** tab with reproduction steps and impact details.
