"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Kanban,
  List,
  Search,
  Calendar,
  Pencil,
  Trash2,
  Clock,
} from "lucide-react";
import {
  Card,
  Badge,
  Modal,
  Skeleton,
  EmptyState,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";

const STATUS_COLUMNS = [
  "Saved",
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
] as const;

interface AppRecord {
  id: number;
  jobId: number | null;
  jobTitle: string;
  company: string;
  location: string;
  jobType: string;
  status: string;
  applicationMode: string;
  notes: string;
  interviewDate: string;
  history: { status: string; note: string; timestamp: string }[];
  appliedAt: string;
}

export default function ApplicationTrackerPage() {
  const { toast } = useToast();
  const [apps, setApps] = useState<AppRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AppRecord | null>(null);
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("Remote");
  const [status, setStatus] = useState("Applied");
  const [interviewDate, setInterviewDate] = useState("");
  const [notes, setNotes] = useState("");

  // Delete confirmation modal
  const [deletingApp, setDeletingApp] = useState<AppRecord | null>(null);

  async function loadApps() {
    const res = await fetch("/api/applications");
    const d = await res.json();
    setApps(d.applications || []);
    setLoading(false);
  }

  useEffect(() => {
    fetch("/api/applications")
      .then((r) => r.json())
      .then((d) => setApps(d.applications || []))
      .finally(() => setLoading(false));
  }, []);

  function openCreateModal() {
    setEditing(null);
    setJobTitle("");
    setCompany("");
    setLocation("Remote");
    setStatus("Applied");
    setInterviewDate("");
    setNotes("");
    setModalOpen(true);
  }

  function openEditModal(app: AppRecord) {
    setEditing(app);
    setJobTitle(app.jobTitle);
    setCompany(app.company);
    setLocation(app.location);
    setStatus(app.status);
    setInterviewDate(app.interviewDate || "");
    setNotes(app.notes || "");
    setModalOpen(true);
  }

  async function handleSaveApp(e: React.FormEvent) {
    e.preventDefault();
    if (editing) {
      const res = await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing.id,
          jobTitle,
          company,
          location,
          status,
          interviewDate,
          notes,
        }),
      });
      if (res.ok) {
        toast({ title: "Application updated" });
        setModalOpen(false);
        loadApps();
      }
    } else {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitle,
          company,
          location,
          status,
          interviewDate,
          notes,
          applicationMode: "manual",
        }),
      });
      const out = await res.json();
      if (res.ok) {
        toast({ title: "Added to Application Tracker" });
        setModalOpen(false);
        loadApps();
      } else {
        toast({ title: "Duplicate or error", description: out.error, variant: "error" });
      }
    }
  }

  async function quickUpdateStatus(id: number, nextStatus: string) {
    const res = await fetch("/api/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: nextStatus }),
    });
    if (res.ok) {
      setApps((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: nextStatus } : a))
      );
      toast({ title: `Moved to ${nextStatus}` });
    }
  }

  async function confirmDelete() {
    if (!deletingApp) return;
    await fetch(`/api/applications?id=${deletingApp.id}`, { method: "DELETE" });
    setDeletingApp(null);
    toast({ title: "Application removed" });
    loadApps();
  }

  const filtered = apps.filter((a) => {
    if (statusFilter !== "All" && a.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        a.jobTitle.toLowerCase().includes(q) ||
        a.company.toLowerCase().includes(q) ||
        a.notes.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const statusBadgeVariant = (st: string) => {
    if (st === "Offer") return "emerald" as const;
    if (st === "Interview" || st === "Assessment") return "indigo" as const;
    if (st === "Rejected" || st === "Withdrawn") return "rose" as const;
    return "neutral" as const;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Application Tracker</h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Track every application from Saved to Offer with notes, interview dates, and status
            history.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-1">
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                view === "kanban"
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "text-zinc-500"
              }`}
            >
              <Kanban className="w-3.5 h-3.5" /> Kanban
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                view === "list"
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "text-zinc-500"
              }`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="w-3.5 h-3.5" /> Add Application
          </button>
        </div>
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by company, role title, or notes..."
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-9 pr-3 py-2 text-xs outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs"
        >
          <option value="All">All Statuses ({apps.length})</option>
          {STATUS_COLUMNS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <Skeleton className="h-80 w-full" />
      ) : apps.length === 0 ? (
        <EmptyState
          title="No tracked applications yet"
          description="Apply to listings in Find Jobs or add external company applications manually here."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 text-xs font-medium text-white dark:text-zinc-900"
            >
              Add First Application
            </button>
          }
        />
      ) : view === "kanban" ? (
        /* KANBAN VIEW */
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STATUS_COLUMNS.map((col) => {
            const colApps = filtered.filter((a) => a.status === col);
            return (
              <div
                key={col}
                className="w-72 shrink-0 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/40 p-3 flex flex-col"
              >
                <div className="flex items-center justify-between px-1 mb-3">
                  <span className="text-xs font-semibold">{col}</span>
                  <Badge variant={statusBadgeVariant(col)}>{colApps.length}</Badge>
                </div>

                <div className="space-y-2.5 flex-1">
                  {colApps.map((app) => (
                    <Card key={app.id} className="p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold leading-snug">{app.jobTitle}</p>
                          <p className="text-[11px] text-zinc-500">
                            {app.company} • {app.location}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(app)}
                            className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingApp(app)}
                            className="p-1 text-zinc-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {app.interviewDate && (
                        <p className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                          <Calendar className="w-3 h-3" /> Interview: {app.interviewDate}
                        </p>
                      )}

                      {app.notes && (
                        <p className="text-[11px] text-zinc-500 line-clamp-2">{app.notes}</p>
                      )}

                      <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                        <span className="text-[10px] text-zinc-400 capitalize">
                          {app.applicationMode}
                        </span>
                        <select
                          value={app.status}
                          onChange={(e) => quickUpdateStatus(app.id, e.target.value)}
                          className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-transparent px-1.5 py-0.5 text-[11px]"
                        >
                          {STATUS_COLUMNS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST / TABLE VIEW */
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50">
              <tr>
                <th className="py-3 px-4 font-semibold">Role & Company</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Interview Date</th>
                <th className="py-3 px-4 font-semibold">Notes</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800">
              {filtered.map((app) => (
                <tr key={app.id}>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold">{app.jobTitle}</p>
                    <p className="text-[11px] text-zinc-500">
                      {app.company} • {app.location}
                    </p>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      value={app.status}
                      onChange={(e) => quickUpdateStatus(app.id, e.target.value)}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent px-2.5 py-1 text-xs font-medium"
                    >
                      {STATUS_COLUMNS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-zinc-600 dark:text-zinc-400">
                    {app.interviewDate || "—"}
                  </td>
                  <td className="py-3.5 px-4 max-w-xs truncate text-zinc-500">
                    {app.notes || "—"}
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(app)}
                      className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
                    >
                      Edit / History
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingApp(app)}
                      className="text-rose-600 font-medium hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* ADD / EDIT APPLICATION MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Application & Timeline" : "Add Application to Tracker"}
      >
        <form onSubmit={handleSaveApp} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Role Title *</label>
              <input
                type="text"
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Software Engineer Intern"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Company *</label>
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Stripe / Linear / Startup"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Stage</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
              >
                {STATUS_COLUMNS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Interview Date</label>
              <input
                type="date"
                value={interviewDate}
                onChange={(e) => setInterviewDate(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Recruiter / Prep Notes</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Recruiter contact, OA link, or key topics to review..."
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
            />
          </div>

          {editing && editing.history?.length > 0 && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-1.5 bg-zinc-50/50 dark:bg-zinc-900/40">
              <p className="font-semibold flex items-center gap-1 text-[11px] text-zinc-500">
                <Clock className="w-3 h-3" /> Status History
              </p>
              {editing.history.map((h, i) => (
                <div key={i} className="flex justify-between text-[11px]">
                  <span>
                    <strong>{h.status}</strong> — {h.note}
                  </span>
                  <span className="text-zinc-400">
                    {new Date(h.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-2 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-zinc-900 dark:bg-white px-4 py-2 font-semibold text-white dark:text-zinc-900"
            >
              Save Application
            </button>
          </div>
        </form>
      </Modal>

      {/* DELETE CONFIRMATION DIALOG */}
      <Modal
        open={Boolean(deletingApp)}
        onClose={() => setDeletingApp(null)}
        title="Delete tracked application?"
        description={`Are you sure you want to permanently remove ${deletingApp?.jobTitle} at ${deletingApp?.company} from your tracker?`}
        maxWidth="max-w-sm"
      >
        <div className="flex justify-end gap-2 pt-2 text-xs">
          <button
            type="button"
            onClick={() => setDeletingApp(null)}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-2 font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            className="rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 font-semibold text-white"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
