"use client";

import React, { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Sparkles,
  Plus,
  Send,
  Square,
  RotateCcw,
  Copy,
  ThumbsUp,
  ThumbsDown,
  Trash2,
  MessageSquare,
} from "lucide-react";
import { Card, Badge, Skeleton } from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";

const SUGGESTED_PROMPTS = [
  "Which career fits my skills?",
  "Help me become a backend developer.",
  "Analyze my gaps.",
  "Create a 90-day plan.",
  "Prepare me for an interview.",
  "Review my resume.",
];

interface ChatSessionItem {
  id: number;
  title: string;
  updatedAt: string;
}

interface ChatMessageItem {
  id: number;
  role: "user" | "assistant";
  content: string;
  feedback?: string | null;
}

function MentorPageInner() {
  const searchParams = useSearchParams();
  const initialPrompt = searchParams.get("prompt") || "";
  const { toast } = useToast();

  const [sessions, setSessions] = useState<ChatSessionItem[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [providerInfo, setProviderInfo] = useState("");
  const [loading, setLoading] = useState(true);

  const [input, setInput] = useState(initialPrompt);
  const [sending, setSending] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const tempIdRef = useRef(-1);

  async function loadChat(sessionId?: number) {
    const qs = sessionId ? `?sessionId=${sessionId}` : "";
    const res = await fetch(`/api/mentor${qs}`);
    const d = await res.json();
    setSessions(d.sessions || []);
    setActiveSessionId(d.activeSession?.id || null);
    setMessages(d.messages || []);
    if (d.aiProvider?.providerName) {
      setProviderInfo(d.aiProvider.providerName);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetch("/api/mentor")
      .then((r) => r.json())
      .then((d) => {
        setSessions(d.sessions || []);
        setActiveSessionId(d.activeSession?.id || null);
        setMessages(d.messages || []);
        if (d.aiProvider?.providerName) {
          setProviderInfo(d.aiProvider.providerName);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function sendMessage(textOverride?: string) {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;

    setInput("");
    setSending(true);

    // Optimistically show user message
    tempIdRef.current -= 1;
    const tempId = tempIdRef.current;
    setMessages((prev) => [...prev, { id: tempId, role: "user", content }]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSessionId,
          message: content,
        }),
        signal: controller.signal,
      });
      const out = await res.json();
      if (res.ok) {
        setActiveSessionId(out.session.id);
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== tempId),
          out.userMessage,
          out.assistantMessage,
        ]);
        const listRes = await fetch(`/api/mentor?sessionId=${out.session.id}`).then((r) =>
          r.json()
        );
        setSessions(listRes.sessions || []);
      } else {
        toast({ title: "Mentor error", description: out.error, variant: "error" });
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        toast({ title: "Network error contacting mentor", variant: "error" });
      }
    } finally {
      setSending(false);
      abortRef.current = null;
    }
  }

  function handleStop() {
    abortRef.current?.abort();
    setSending(false);
    toast({ title: "Stopped generation", variant: "info" });
  }

  async function handleNewChat() {
    const res = await fetch("/api/mentor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "new_session", title: "New Strategy Chat" }),
    });
    const out = await res.json();
    if (res.ok && out.session) {
      setActiveSessionId(out.session.id);
      setMessages([]);
      setSessions((prev) => [out.session, ...prev]);
    }
  }

  async function handleClearSession(id?: number) {
    const qs = id ? `?sessionId=${id}` : "";
    await fetch(`/api/mentor${qs}`, { method: "DELETE" });
    toast({ title: id ? "Chat deleted" : "Cleared chat history" });
    loadChat();
  }

  async function handleFeedback(msgId: number, fb: "up" | "down") {
    await fetch("/api/mentor", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId: msgId, feedback: fb }),
    });
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, feedback: fb } : m))
    );
    toast({ title: "Feedback saved" });
  }

  function handleCopy(text: string) {
    navigator.clipboard?.writeText(text);
    toast({ title: "Copied response to clipboard" });
  }

  function handleRetryLast() {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (lastUser) {
      sendMessage(lastUser.content);
    }
  }

  if (loading) {
    return <Skeleton className="h-[620px] w-full" />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-7.5rem)] min-h-[560px]">
      {/* Chat History Sidebar */}
      <Card className="lg:col-span-3 p-4 flex flex-col justify-between overflow-hidden">
        <div className="space-y-3 overflow-y-auto">
          <button
            type="button"
            onClick={handleNewChat}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white py-2 text-xs font-semibold text-white dark:text-zinc-900"
          >
            <Plus className="w-3.5 h-3.5" /> New Chat
          </button>

          <div className="space-y-1 pt-2">
            <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Saved Conversations
            </p>
            {sessions.length === 0 ? (
              <p className="px-2 py-3 text-xs text-zinc-500">No chats yet.</p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  className={`group flex items-center justify-between rounded-xl px-2.5 py-2 text-xs cursor-pointer ${
                    activeSessionId === s.id
                      ? "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-medium"
                      : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                  onClick={() => loadChat(s.id)}
                >
                  <span className="flex items-center gap-2 truncate">
                    <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{s.title}</span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClearSession(s.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-rose-500"
                    title="Delete chat"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {sessions.length > 0 && (
          <button
            type="button"
            onClick={() => handleClearSession()}
            className="mt-3 w-full rounded-xl border border-zinc-200 dark:border-zinc-800 py-1.5 text-xs text-zinc-500 hover:text-rose-600"
          >
            Clear All Chats
          </button>
        )}
      </Card>

      {/* Main Chat Conversation Pane */}
      <Card className="lg:col-span-9 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <h1 className="text-sm font-semibold">AI Career Mentor</h1>
          </div>
          <Badge variant="neutral" className="text-[11px]">
            {providerInfo || "Profile-Grounded Intelligence"}
          </Badge>
        </div>

        {/* Messages Viewport */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto py-8">
              <div className="h-11 w-11 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
                <Sparkles className="w-5 h-5" />
              </div>
              <h2 className="text-base font-semibold">
                Ask anything about your career, skills, roadmap, or interviews
              </h2>
              <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                Responses are personalized using your verified Career X skills, target role,
                roadmap progress, and resume score.
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="text-left rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs font-medium hover:border-indigo-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-2xl rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                      : "border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 text-zinc-800 dark:text-zinc-200"
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.content}</div>

                  {msg.role === "assistant" && (
                    <div className="mt-3 pt-2 border-t border-zinc-200/70 dark:border-zinc-800 flex items-center gap-3 text-[11px] text-zinc-400">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.content)}
                        className="inline-flex items-center gap-1 hover:text-zinc-700 dark:hover:text-zinc-200"
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                      <button
                        type="button"
                        onClick={handleRetryLast}
                        className="inline-flex items-center gap-1 hover:text-zinc-700 dark:hover:text-zinc-200"
                      >
                        <RotateCcw className="w-3 h-3" /> Retry
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFeedback(msg.id, "up")}
                        className={`hover:text-emerald-500 ${
                          msg.feedback === "up" ? "text-emerald-500" : ""
                        }`}
                        aria-label="Helpful"
                      >
                        <ThumbsUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFeedback(msg.id, "down")}
                        className={`hover:text-rose-500 ${
                          msg.feedback === "down" ? "text-rose-500" : ""
                        }`}
                        aria-label="Not helpful"
                      >
                        <ThumbsDown className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="border-t border-zinc-200 dark:border-zinc-800 p-3.5 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for a 90-day roadmap, skill-gap strategy, or interview drill..."
            className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-4 py-2.5 text-xs sm:text-sm outline-none focus:border-indigo-500"
          />
          {sending ? (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white"
            >
              <Square className="w-3.5 h-3.5" /> Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              Send <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </form>
      </Card>
    </div>
  );
}

export default function MentorPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[600px] w-full" />}>
      <MentorPageInner />
    </Suspense>
  );
}
