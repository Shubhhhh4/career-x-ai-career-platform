"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  User,
  Palette,
  Lock,
  Bell,
  Shield,
  LogOut,
  Trash2,
  Loader2,
} from "lucide-react";
import {
  Card,
  Badge,
  Modal,
  Skeleton,
} from "@/components/ui/primitives";
import {
  ThemeSegmentedPicker,
  useToast,
} from "@/components/providers/app-providers";

type SettingsSection =
  | "account"
  | "appearance"
  | "privacy"
  | "notifications"
  | "security";

interface SessionEntry {
  id: number;
  userAgent: string;
  rememberMe: boolean;
  createdAt: string;
  isCurrent: boolean;
}

function SettingsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as SettingsSection) || "account";
  const { toast } = useToast();

  const [section, setSection] = useState<SettingsSection>(initialTab);
  const [loading, setLoading] = useState(true);

  // Account
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // Preferences
  const [profileVisibility, setProfileVisibility] = useState("private");
  const [resumePrivacy, setResumePrivacy] = useState("private");
  const [aiContextEnabled, setAiContextEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [careerUpdates, setCareerUpdates] = useState(true);
  const [applicationReminders, setApplicationReminders] = useState(true);
  const [roadmapReminders, setRoadmapReminders] = useState(true);

  // Security Sessions
  const [sessions, setSessions] = useState<SessionEntry[]>([]);

  // Delete Account Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  async function loadSettings() {
    const res = await fetch("/api/settings");
    const d = await res.json();
    if (d.user) {
      setName(d.user.name || "");
      setEmail(d.user.email || "");
    }
    if (d.preferences) {
      setProfileVisibility(d.preferences.profileVisibility || "private");
      setResumePrivacy(d.preferences.resumePrivacy || "private");
      setAiContextEnabled(d.preferences.aiContextEnabled !== false);
      setEmailNotifications(d.preferences.emailNotifications !== false);
      setCareerUpdates(d.preferences.careerUpdates !== false);
      setApplicationReminders(d.preferences.applicationReminders !== false);
      setRoadmapReminders(d.preferences.roadmapReminders !== false);
    }
    setSessions(d.sessions || []);
    setLoading(false);
  }

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setName(d.user.name || "");
          setEmail(d.user.email || "");
        }
        if (d.preferences) {
          setProfileVisibility(d.preferences.profileVisibility || "private");
          setResumePrivacy(d.preferences.resumePrivacy || "private");
          setAiContextEnabled(d.preferences.aiContextEnabled !== false);
          setEmailNotifications(d.preferences.emailNotifications !== false);
          setCareerUpdates(d.preferences.careerUpdates !== false);
          setApplicationReminders(d.preferences.applicationReminders !== false);
          setRoadmapReminders(d.preferences.roadmapReminders !== false);
        }
        setSessions(d.sessions || []);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSaveAccount(e: React.FormEvent) {
    e.preventDefault();
    setSavingAccount(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "account", name, email }),
      });
      const out = await res.json();
      if (res.ok) {
        toast({ title: "Account details updated" });
      } else {
        toast({ title: "Could not update", description: out.error, variant: "error" });
      }
    } finally {
      setSavingAccount(false);
    }
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "password", currentPassword, newPassword }),
    });
    const out = await res.json();
    if (res.ok) {
      setCurrentPassword("");
      setNewPassword("");
      toast({ title: "Password updated securely!" });
    } else {
      toast({ title: "Password error", description: out.error, variant: "error" });
    }
  }

  async function savePreferences(patch: Record<string, unknown>) {
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    toast({ title: "Preference saved" });
  }

  async function revokeOtherSessions() {
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "revoke_sessions" }),
    });
    toast({ title: "Revoked all other active sessions" });
    loadSettings();
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  async function handlePermanentDelete() {
    const res = await fetch(`/api/settings?confirm=${encodeURIComponent(deleteConfirmText)}`, {
      method: "DELETE",
    });
    const out = await res.json();
    if (res.ok) {
      toast({ title: "Account permanently deleted" });
      router.push("/");
    } else {
      toast({ title: "Confirmation required", description: out.error, variant: "error" });
    }
  }

  if (loading) {
    return <Skeleton className="h-96 w-full" />;
  }

  const navItems: { id: SettingsSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "account", label: "Account", icon: User },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "privacy", label: "Privacy & AI", icon: Lock },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security & Sessions", icon: Shield },
  ];

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          Configure account details, theme preferences, AI data privacy, notifications, and session
          security.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Sidebar Tabs */}
        <Card className="p-2 md:col-span-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </Card>

        {/* Active Settings Content */}
        <div className="md:col-span-8 space-y-5 text-xs">
          {section === "account" && (
            <>
              <Card className="p-6 space-y-4">
                <h2 className="text-sm font-semibold">Account Information</h2>
                <form onSubmit={handleSaveAccount} className="space-y-3">
                  <div>
                    <label className="block font-medium mb-1">Full Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Email Address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingAccount}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 font-semibold text-white dark:text-zinc-900"
                  >
                    {savingAccount && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Save Changes
                  </button>
                </form>
              </Card>

              <Card className="p-6 border-rose-200/80 dark:border-rose-500/30 space-y-3">
                <h2 className="text-sm font-semibold text-rose-600">Danger Zone</h2>
                <p className="text-zinc-500 leading-relaxed">
                  Permanently delete your Career X account, profile, resumes, roadmaps, and
                  application history. This action cannot be undone.
                </p>
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 font-semibold text-white"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Account
                </button>
              </Card>
            </>
          )}

          {section === "appearance" && (
            <Card className="p-6 space-y-4">
              <h2 className="text-sm font-semibold">Interface Theme</h2>
              <p className="text-zinc-500">
                Choose Light, Dark, or System preference. Persisted across sessions.
              </p>
              <ThemeSegmentedPicker
                onSelect={(mode) => savePreferences({ theme: mode })}
              />
            </Card>
          )}

          {section === "privacy" && (
            <Card className="p-6 space-y-5">
              <h2 className="text-sm font-semibold">Privacy & AI Context Controls</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">Profile Visibility</label>
                  <select
                    value={profileVisibility}
                    onChange={(e) => {
                      setProfileVisibility(e.target.value);
                      savePreferences({ profileVisibility: e.target.value });
                    }}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
                  >
                    <option value="private">Private (Only You)</option>
                    <option value="recruiters">Shared Link Only</option>
                    <option value="public">Public Portfolio</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium mb-1">Resume Privacy</label>
                  <select
                    value={resumePrivacy}
                    onChange={(e) => {
                      setResumePrivacy(e.target.value);
                      savePreferences({ resumePrivacy: e.target.value });
                    }}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
                  >
                    <option value="private">Private Workspace Only</option>
                    <option value="shared">Allow Direct Export Sharing</option>
                  </select>
                </div>
              </div>

              <label className="flex items-start justify-between gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800 cursor-pointer">
                <div>
                  <p className="font-semibold">Personalize AI Mentor with Profile Context</p>
                  <p className="text-zinc-500 mt-0.5">
                    Allows AI Mentor to reference your logged skills, target role, and roadmap
                    progress when answering questions.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={aiContextEnabled}
                  onChange={(e) => {
                    setAiContextEnabled(e.target.checked);
                    savePreferences({ aiContextEnabled: e.target.checked });
                  }}
                  className="mt-1 h-4 w-4 rounded border-zinc-300 text-indigo-600"
                />
              </label>
            </Card>
          )}

          {section === "notifications" && (
            <Card className="p-6 space-y-4">
              <h2 className="text-sm font-semibold">Notification Preferences</h2>

              {(
                [
                  [
                    "emailNotifications",
                    "Account & Security Alerts",
                    emailNotifications,
                    setEmailNotifications,
                  ],
                  [
                    "careerUpdates",
                    "Career Match & Skill Insights",
                    careerUpdates,
                    setCareerUpdates,
                  ],
                  [
                    "applicationReminders",
                    "Application & Interview Stage Reminders",
                    applicationReminders,
                    setApplicationReminders,
                  ],
                  [
                    "roadmapReminders",
                    "Weekly Roadmap Milestone Nudges",
                    roadmapReminders,
                    setRoadmapReminders,
                  ],
                ] as const
              ).map(([key, label, checked, setter]) => (
                <label
                  key={key}
                  className="flex items-center justify-between py-2 border-b border-zinc-100 dark:border-zinc-800 last:border-0 cursor-pointer"
                >
                  <span className="font-medium">{label}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      setter(e.target.checked);
                      savePreferences({ [key]: e.target.checked });
                    }}
                    className="h-4 w-4 rounded border-zinc-300 text-indigo-600"
                  />
                </label>
              ))}
            </Card>
          )}

          {section === "security" && (
            <>
              <Card className="p-6 space-y-4">
                <h2 className="text-sm font-semibold">Change Password</h2>
                <form onSubmit={handleUpdatePassword} className="space-y-3">
                  <div>
                    <label className="block font-medium mb-1">Current Password</label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">New Password (8+ chars)</label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 font-semibold text-white dark:text-zinc-900"
                  >
                    Update Password
                  </button>
                </form>
              </Card>

              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">Active Sessions ({sessions.length})</h2>
                  {sessions.length > 1 && (
                    <button
                      type="button"
                      onClick={revokeOtherSessions}
                      className="text-rose-600 font-semibold hover:underline"
                    >
                      Revoke Other Devices
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 p-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium truncate max-w-sm">
                          {s.userAgent || "Web Browser Session"}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          Created {new Date(s.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      {s.isCurrent ? (
                        <Badge variant="emerald">Current Session</Badge>
                      ) : (
                        <Badge variant="neutral">Active</Badge>
                      )}
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-2 font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out of Current Session
                  </button>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>

      {/* Confirm Account Deletion Dialog */}
      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirm Permanent Account Deletion"
        description="Type DELETE below to permanently remove your Career X account and all stored data."
        maxWidth="max-w-sm"
      >
        <div className="space-y-4 text-xs">
          <input
            type="text"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="Type DELETE"
            className="w-full rounded-xl border border-rose-300 dark:border-rose-500/40 bg-white dark:bg-zinc-900 px-3.5 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteModalOpen(false)}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-2"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleteConfirmText !== "DELETE"}
              onClick={handlePermanentDelete}
              className="rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 font-semibold text-white disabled:opacity-40"
            >
              Permanently Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <SettingsInner />
    </Suspense>
  );
}
