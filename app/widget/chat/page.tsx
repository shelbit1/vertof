"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const VISITOR_ID_KEY = "vt_chat_visitor_id";

function getVisitorId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem(VISITOR_ID_KEY);
  if (!id) {
    id = "v_" + Math.random().toString(36).slice(2, 12) + "_" + Date.now().toString(36);
    localStorage.setItem(VISITOR_ID_KEY, id);
  }
  return id;
}

interface Msg {
  id: string;
  text: string;
  direction: "in" | "out";
  created_at: string;
}

export default function WidgetChatPage() {
  const [key, setKey] = useState("");
  const [visitorId, setVisitorId] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const k = params.get("key") ?? "";
    setKey(k);
    if (k) setVisitorId(getVisitorId());
  }, []);

  const fetchMessages = useCallback(async () => {
    if (!key || !visitorId) return;
    try {
      const res = await fetch(
        `/api/website-chat/messages?widget_key=${encodeURIComponent(key)}&visitor_id=${encodeURIComponent(visitorId)}`
      );
      const data = await res.json();
      if (Array.isArray(data.messages)) setMessages(data.messages);
    } catch {
      // ignore
    }
  }, [key, visitorId]);

  useEffect(() => {
    if (!key || !visitorId) return;
    fetchMessages();
    const t = setInterval(fetchMessages, 3000);
    return () => clearInterval(t);
  }, [key, visitorId, fetchMessages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!key || !visitorId || !text || sending) return;
    setSending(true);
    setInput("");
    try {
      const res = await fetch("/api/website-chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ widget_key: key, visitor_id: visitorId, text }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.ok) fetchMessages();
      }
    } catch {
      setInput(text);
    } finally {
      setSending(false);
    }
  }

  if (!key) {
    return (
      <div className="flex h-full items-center justify-center bg-zinc-50 text-zinc-500 text-sm">
        Неверная ссылка виджета
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="px-3 py-2 border-b border-zinc-100">
        <h2 className="text-sm font-semibold text-zinc-900">Чат</h2>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
        {messages.length === 0 && (
          <p className="text-xs text-zinc-400 text-center py-4">Напишите сообщение — мы ответим.</p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.direction === "out" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                m.direction === "out"
                  ? "bg-[#2563eb] text-white"
                  : "bg-zinc-100 text-zinc-900"
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={handleSubmit} className="p-3 border-t border-zinc-100">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Сообщение..."
            className="flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb]"
            maxLength={2000}
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="rounded-lg bg-[#2563eb] text-white px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            Отправить
          </button>
        </div>
      </form>
    </div>
  );
}
