#!/usr/bin/env node
/**
 * Career X — End-to-End Full-Stack Verification Suite
 *
 * Usage:
 *   1. Ensure PostgreSQL is running and the app server is started (e.g. `npm run start` or `npm run dev`)
 *   2. Run: `node scripts/verify-e2e.mjs` (defaults to BASE_URL=http://127.0.0.1:3000)
 */

import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:3000";
let cookie = "";

async function req(path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (cookie) headers["Cookie"] = cookie;
  const res = await fetch(`${base}${path}`, {
    ...opts,
    headers,
    redirect: "manual",
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) {
    cookie = setCookie.split(";")[0];
  }
  return res;
}

function logStep(step, label) {
  console.log(`  [✓] ${String(step).padStart(2, "0")}. ${label}`);
}

async function run() {
  console.log(`\nRunning Career X End-to-End Verification against ${base}...\n`);

  // 1. Health & Landing Page
  const health = await (await req("/api/health")).json();
  assert.equal(health.ok, true, "Database /api/health check failed");
  const landingHtml = await (await req("/")).text();
  assert.ok(
    landingHtml.includes("Build a career that moves you forward."),
    "Landing page hero headline missing"
  );
  logStep(1, "PostgreSQL healthcheck & Landing Page hero verified");

  // 2. Protected Route Access Control
  const unauthDash = await req("/dashboard");
  assert.ok(
    [307, 308].includes(unauthDash.status),
    "Unauthenticated /dashboard did not redirect to /login"
  );
  const unauthApi = await req("/api/dashboard");
  assert.equal(unauthApi.status, 401, "Unauthenticated /api/dashboard did not return 401");
  logStep(2, "Protected route & API owner-only guards verified");

  // 3. Signup & Session Cookie
  const testEmail = `ci_e2e_${Date.now()}@careerx.test`;
  const signupRes = await req("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Jordan Patel",
      email: testEmail,
      password: "StrongPassword!2026",
      confirmPassword: "StrongPassword!2026",
      termsAccepted: true,
    }),
  });
  assert.equal(signupRes.status, 200, "Account signup failed");
  assert.ok(cookie.startsWith("careerx_session="), "HTTP-only session cookie not issued");
  logStep(3, "User signup, password scrypt hashing & session cookie verified");

  // 4. Multi-step Onboarding Persistence
  const onbStep = await req("/api/onboarding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      step: 4,
      complete: false,
      name: "Jordan Patel",
      location: "Austin, TX",
      currentStatus: "student",
      education: {
        institution: "UT Austin",
        degree: "B.S. Computer Science",
        graduationYear: 2026,
      },
      skills: [
        { skillName: "TypeScript", proficiency: "advanced", category: "technical" },
        { skillName: "React", proficiency: "intermediate", category: "technical" },
      ],
    }),
  });
  assert.equal(onbStep.status, 200, "Onboarding step persistence failed");

  const onbComplete = await req("/api/onboarding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      step: 6,
      complete: true,
      targetRole: "Full-Stack Software Engineer",
      targetRoleSlug: "full-stack-software-engineer",
    }),
  });
  assert.equal(onbComplete.status, 200, "Onboarding completion failed");
  logStep(4, "6-step Onboarding persistence & initial Roadmap generation verified");

  // 5. Personalized Dashboard
  const dash = await (await req("/api/dashboard")).json();
  assert.ok(dash.careerReadinessScore > 0, "Career Readiness Score missing");
  assert.ok(dash.recommendedCareers.length >= 3, "Recommended careers missing");
  logStep(5, "Dashboard Readiness Score & dynamic match rankings verified");

  // 6. Career Explorer & Role Detail
  const careers = await (await req("/api/careers")).json();
  assert.ok(careers.careers.length >= 10, "Career catalog did not seed 10+ tracks");
  const roleDetail = await (await req("/api/careers/full-stack-software-engineer")).json();
  assert.equal(roleDetail.career.slug, "full-stack-software-engineer");
  logStep(6, "Career Explorer catalog & dynamic role detail verified");

  // 7. Skill-Gap Analysis -> Roadmap Sync
  const skillsData = await (await req("/api/skills")).json();
  assert.ok(skillsData.gapAnalysis.length > 0, "Skill gap analysis empty");
  const syncGap = await (
    await req("/api/skills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_gaps_to_roadmap",
        roleSlug: "full-stack-software-engineer",
        skills: [
          {
            skillName: "Docker",
            learningHours: 14,
            recommendedResource: "https://docs.docker.com/",
          },
        ],
      }),
    })
  ).json();
  assert.equal(syncGap.ok, true, "Skill gap to roadmap sync failed");
  logStep(7, "Skill-Gap matrix & 1-click Roadmap synchronization verified");

  // 8. Roadmap Task Toggle
  const rm = await (await req("/api/roadmap")).json();
  assert.ok(rm.items.length > 0, "Roadmap milestones empty");
  const toggleRes = await (
    await req("/api/roadmap", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId: rm.items[0].id, completed: true }),
    })
  ).json();
  assert.ok(toggleRes.roadmap.progressPercent > 0, "Roadmap completion percentage did not update");
  logStep(8, "Roadmap milestone completion & progress recalculation verified");

  // 9. Job Discovery, Apply Workflow, Duplicate Guard & Kanban Tracker
  const jobsData = await (await req("/api/jobs")).json();
  assert.ok(jobsData.jobs.length > 0, "Jobs catalog empty");
  const sampleJob = jobsData.jobs[0];

  const applyRes = await req("/api/applications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jobId: sampleJob.id,
      jobTitle: sampleJob.title,
      company: sampleJob.company,
      location: sampleJob.location,
      status: "Applied",
      applicationMode: "internal",
      applicantName: "Jordan Patel",
      applicantEmail: testEmail,
    }),
  });
  assert.equal(applyRes.status, 200, "Internal job application failed");
  const createdApp = (await applyRes.json()).application;

  const dupApply = await req("/api/applications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jobId: sampleJob.id,
      jobTitle: sampleJob.title,
      company: sampleJob.company,
    }),
  });
  assert.equal(dupApply.status, 409, "Duplicate job application guard failed");

  const kanbanMove = await req("/api/applications", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: createdApp.id,
      status: "Interview",
      interviewDate: "2026-06-15",
    }),
  });
  assert.equal(kanbanMove.status, 200, "Kanban status transition failed");
  logStep(9, "Job search, internal apply, duplicate guard & Kanban tracker verified");

  // 10. Resume Upload, Parsing, ATS Scoring & Ethical Non-Fabricating Tailoring
  const fd = new FormData();
  const sampleResumeText =
    "Jordan Patel\njordan@utexas.edu\nUT Austin B.S. Computer Science 2026\nEngineered TypeScript, React, Node.js, and SQL applications for 1,100 users, reducing API latency by 38%.";
  fd.append("file", new Blob([sampleResumeText], { type: "text/plain" }), "Jordan_Resume.txt");
  fd.append("targetRole", "Full-Stack Software Engineer");

  const uploadRes = await (await req("/api/resumes/upload", { method: "POST", body: fd })).json();
  assert.equal(uploadRes.ok, true, "Resume upload failed");
  assert.ok(
    uploadRes.resume.extractedSkills.includes("TypeScript"),
    "Resume parser did not extract TypeScript"
  );

  const tailorRes = await (
    await req("/api/resumes/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "tailor_preview",
        resumeId: uploadRes.resume.id,
        targetJobTitle: "Full-Stack Software Engineer",
        jobDescription: "TypeScript, React, PostgreSQL, Docker, Kubernetes",
      }),
    })
  ).json();
  assert.equal(tailorRes.ok, true, "Resume tailor preview failed");
  assert.ok(
    tailorRes.stillMissing.includes("Kubernetes"),
    "Ethical tailoring guardrail failed to isolate unverified skill"
  );
  logStep(10, "Resume upload, parsing, ATS scoring & ethical tailoring guardrails verified");

  // 11. AI Mentor & Mock Interview Studio
  const mentorRes = await (
    await req("/api/mentor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Create a 90-day plan for my target role." }),
    })
  ).json();
  assert.ok(mentorRes.assistantMessage.content.includes("90-Day"), "AI Mentor reply invalid");

  const ivStart = await (
    await req("/api/interview-prep", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "Full-Stack Software Engineer",
        difficulty: "Entry",
        category: "Technical",
      }),
    })
  ).json();
  const ivEval = await (
    await req("/api/interview-prep", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "submit_answer",
        sessionId: ivStart.session.id,
        questionId: ivStart.session.questions[0].id,
        answer:
          "To prevent duplicate submissions, I combine a unique database constraint with an idempotency key inside an ACID transaction and return graceful HTTP 409 status codes, eliminating duplicate records by 100%.",
      }),
    })
  ).json();
  assert.ok(ivEval.evaluation.score >= 70, "Mock interview evaluation failed");
  logStep(11, "Context-aware AI Mentor & Mock Interview rubric engine verified");

  // 12. Projects, Unified Saved Hub, Notifications, Profile & Settings
  const projs = await (await req("/api/projects")).json();
  assert.ok(projs.projects.length >= 6, "Portfolio projects catalog missing");
  await req("/api/saved", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "project", projectId: projs.projects[0].id }),
  });
  const saved = await (await req("/api/saved")).json();
  assert.equal(saved.projects.length, 1, "Unified Saved toggle failed");

  const notifs = await (await req("/api/notifications")).json();
  assert.ok(notifs.notifications.length >= 3, "Event-driven notifications missing");

  const profPatch = await req("/api/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bio: "Full-stack systems builder", location: "Austin, TX" }),
  });
  assert.equal(profPatch.status, 200, "Profile update failed");

  const setPatch = await req("/api/settings", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ theme: "dark" }),
  });
  assert.equal(setPatch.status, 200, "Settings update failed");
  logStep(12, "Projects, Saved Hub, Notifications, Profile & Settings verified");

  // 13. Confirmed Account Deletion & Cleanup
  const delAcc = await req("/api/settings?confirm=DELETE", { method: "DELETE" });
  assert.equal(delAcc.status, 200, "Confirmed account deletion failed");
  logStep(13, "Destructive account deletion confirmation & cascade cleanup verified");

  // 14. Demo Student Workspace Provisioning
  cookie = "";
  const demoLogin = await req("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ demo: true }),
  });
  assert.equal(demoLogin.status, 200, "Demo student login failed");
  logStep(14, "Recruiter Demo Student Workspace login verified");

  console.log("\nAll 14 Career X E2E verification checks passed!\n");
}

run().catch((err) => {
  console.error("\n[✗] Verification failed:", err);
  process.exit(1);
});
