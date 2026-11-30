"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  Trash2,
  Settings,
  Check,
} from "lucide-react";
import {
  Card,
  Badge,
  Skeleton,
  EmptyState,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";

interface NotificationItem {
  id: number;
  type: string;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [loading, setLoading] = useState(true);



  useEffect(() => {
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => setItems(d.notifications || []))
      .finally(() => setLoading(false));
  }, []);

  async function markRead(id: number) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  }

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    toast({ title: "Marked all notifications as read" });
  }

  async function deleteItem(id: number) {
    await fetch(`/api/notifications?id=${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((n) => n.id !== id));
    toast({ title: "Notification deleted" });
  }

  const filtered = filter === "unread" ? items.filter((i) => !i.isRead) : items;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Real-time updates generated from your applications, roadmap milestones, and resume
            analyses.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <CheckCheck className="w-3.5 h-3.5" /> Mark all read
          </button>
          <Link
            href="/dashboard/settings?tab=notifications"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <Settings className="w-3.5 h-3.5" /> Preferences
          </Link>
        </div>
      </div>

      <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-1">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${
            filter === "all"
              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
              : "text-zinc-500"
          }`}
        >
          All ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("unread")}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${
            filter === "unread"
              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
              : "text-zinc-500"
          }`}
        >
          Unread ({items.filter((i) => !i.isRead).length})
        </button>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-5 h-5" />}
          title={filter === "unread" ? "You're all caught up!" : "No notifications yet"}
          description="Notifications appear automatically as you complete roadmap tasks, submit job applications, or analyze resumes."
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((n) => (
            <Card
              key={n.id}
              className={`p-4 flex items-start justify-between gap-4 ${
                !n.isRead ? "border-indigo-300 dark:border-indigo-500/40" : ""
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-indigo-600" />}
                  <Badge variant="neutral" className="capitalize">
                    {n.type}
                  </Badge>
                  <span className="text-[11px] text-zinc-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <Link
                  href={n.link || "/dashboard"}
                  onClick={() => !n.isRead && markRead(n.id)}
                  className="block text-sm font-semibold hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  {n.title}
                </Link>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">{n.message}</p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-emerald-600"
                    title="Mark read"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => deleteItem(n.id)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600"
                  title="Delete notification"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
