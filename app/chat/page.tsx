"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* ─────────────── types ─────────────── */

interface Dialog {
  key: string; // "wa:jid" или "tg:chatId"
  name: string;
  preview: string;
  time: string;
  rawTime: string; // ISO для сортировки
  channel: "WhatsApp" | "Telegram";
  jidOrId: string;
}

interface Message {
  id: string;
  text: string;
  createdAt: string;
  direction: "in" | "out";
  senderName: string;
}

/* ─────────────── helpers ─────────────── */

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diffDays === 0) return d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  if (diffDays === 1) return "вчера";
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

function formatMsgTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

function jidToName(jid: string, name: string | null): string {
  if (name) return name;
  return `+${jid.replace("@s.whatsapp.net", "").replace("@g.us", "")}`;
}

function tgDisplayName(m: {
  username?: string | null;
  first_name?: string | null;
  last_name?: string | null;
}): string {
  if (m.username) return `@${m.username}`;
  return [m.first_name, m.last_name].filter(Boolean).join(" ") || "Пользователь";
}

function avatar(name: string, channel: "WhatsApp" | "Telegram") {
  const letter = name.replace("@", "").slice(0, 1).toUpperCase();
  const cls =
    channel === "Telegram"
      ? "bg-[#d9f1fc] text-[#2aabee]"
      : "bg-emerald-100 text-emerald-600";
  return { letter, cls };
}

/* ─────────────── sub-components ─────────────── */

function ChannelBadge({ channel }: { channel: "WhatsApp" | "Telegram" }) {
  if (channel === "Telegram") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-[#2aabee] bg-[#e8f7fe] px-2 py-0.5 rounded-full font-medium">
        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
          <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
        </svg>
        Telegram
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
        <path d="M12 0C5.373 0 0 5.373 0 12c0 2.136.561 4.14 1.534 5.874L.054 23.25a.75.75 0 00.916.916l5.376-1.48A11.934 11.934 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.75a9.71 9.71 0 01-4.952-1.354l-.355-.211-3.684 1.014 1.014-3.684-.211-.355A9.71 9.71 0 012.25 12C2.25 6.615 6.615 2.25 12 2.25S21.75 6.615 21.75 12 17.385 21.75 12 21.75z" />
      </svg>
      WhatsApp
    </span>
  );
}

/* ─────────────── main ─────────────── */

const TABS = [
  { id: "inbox", label: "Входящие" },
  { id: "mine", label: "Мои" },
  { id: "all", label: "Все" },
];

export default function ChatPage() {
  const [activeTab, setActiveTab] = useState("inbox");
  const [search, setSearch] = useState("");
  const [dialogs, setDialogs] = useState<Dialog[]>([]);
  const [activeDialog, setActiveDialog] = useState<Dialog | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  /* ── загрузка списка диалогов ── */
  const fetchDialogs = useCallback(async () => {
    try {
      const [waRes, tgRes] = await Promise.all([
        fetch("/api/whatsapp/messages"),
        fetch("/api/telegram/messages"),
      ]);
      const waData = await waRes.json().catch(() => ({ messages: [] }));
      const tgData = await tgRes.json().catch(() => ({ messages: [] }));

      const map = new Map<string, Dialog>();

      if (Array.isArray(waData.messages)) {
        for (const m of waData.messages) {
          const key = `wa:${m.from_jid}`;
          if (!map.has(key)) {
            map.set(key, {
              key,
              name: jidToName(m.from_jid, m.from_name),
              preview: m.text,
              time: formatTime(m.created_at),
              rawTime: m.created_at,
              channel: "WhatsApp",
              jidOrId: m.from_jid,
            });
          }
        }
      }

      if (Array.isArray(tgData.messages)) {
        for (const m of tgData.messages) {
          const key = `tg:${m.telegram_chat_id}`;
          if (!map.has(key)) {
            map.set(key, {
              key,
              name: tgDisplayName(m),
              preview: m.text,
              time: formatTime(m.created_at),
              rawTime: m.created_at,
              channel: "Telegram",
              jidOrId: String(m.telegram_chat_id),
            });
          }
        }
      }

      const list = Array.from(map.values()).sort(
        (a, b) => new Date(b.rawTime).getTime() - new Date(a.rawTime).getTime()
      );
      setDialogs(list);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchDialogs();
    const t = setInterval(fetchDialogs, 5000);
    return () => clearInterval(t);
  }, [fetchDialogs]);

  /* ── загрузка сообщений диалога ── */
  const fetchMessages = useCallback(async (dialog: Dialog) => {
    try {
      let data: { messages: unknown[] } = { messages: [] };
      if (dialog.channel === "WhatsApp") {
        const res = await fetch(`/api/whatsapp/messages?jid=${encodeURIComponent(dialog.jidOrId)}`);
        data = await res.json();
      } else {
        const res = await fetch(`/api/telegram/messages?chat_id=${dialog.jidOrId}`);
        data = await res.json();
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const raw: any[] = Array.isArray(data.messages) ? data.messages : [];

      const msgs: Message[] = raw.map((m) => {
        const isOut = m.direction === "out";
        if (dialog.channel === "WhatsApp") {
          return {
            id: m.id,
            text: m.text ?? "",
            createdAt: m.created_at,
            direction: isOut ? "out" : "in",
            senderName: isOut ? "Вы" : jidToName(m.from_jid, m.from_name),
          };
        } else {
          return {
            id: m.id,
            text: m.text ?? "",
            createdAt: m.created_at,
            direction: isOut ? "out" : "in",
            senderName: isOut ? "Вы" : tgDisplayName(m),
          };
        }
      });

      // Сохраняем оптимистичные сообщения (opt-*), которых ещё нет в БД
      setMessages((prev) => {
        const optimistic = prev.filter((m) => m.id.startsWith("opt-"));
        const merged = [...msgs];
        for (const opt of optimistic) {
          const alreadyInDb = msgs.some(
            (m) =>
              m.direction === "out" &&
              m.text === opt.text &&
              Math.abs(new Date(m.createdAt).getTime() - new Date(opt.createdAt).getTime()) < 60_000
          );
          if (!alreadyInDb) merged.push(opt);
        }
        return merged.sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      });
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!activeDialog) return;
    fetchMessages(activeDialog);
    const t = setInterval(() => fetchMessages(activeDialog), 4000);
    return () => clearInterval(t);
  }, [activeDialog, fetchMessages]);

  /* автоскролл вниз */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const filtered = dialogs.filter(
    (d) =>
      search.trim() === "" ||
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.preview.toLowerCase().includes(search.toLowerCase())
  );

  /* ── отправка сообщения ── */
  const sendMessage = useCallback(async () => {
    if (!activeDialog || !replyText.trim() || sending) return;
    const text = replyText.trim();
    setSending(true);
    setSendError("");

    // Оптимистичное добавление в UI
    const optimistic: Message = {
      id: `opt-${Date.now()}`,
      text,
      createdAt: new Date().toISOString(),
      direction: "out",
      senderName: "Вы",
    };
    setMessages((prev) => [...prev, optimistic]);
    setReplyText("");

    try {
      let res: Response;
      if (activeDialog.channel === "Telegram") {
        res = await fetch("/api/telegram/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: activeDialog.jidOrId, text }),
        });
      } else {
        res = await fetch("/api/whatsapp/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jid: activeDialog.jidOrId, text }),
        });
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setSendError(data.error ?? "Ошибка отправки");
        // Убираем оптимистичное сообщение при ошибке
        setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
        setReplyText(text);
      }
    } catch {
      setSendError("Ошибка сети");
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setReplyText(text);
    } finally {
      setSending(false);
    }
  }, [activeDialog, replyText, sending]);

  const av = activeDialog ? avatar(activeDialog.name, activeDialog.channel) : null;

  return (
    <div className="flex h-[calc(100vh-80px)] min-h-0 bg-white rounded-xl border border-[#e5e7eb] shadow-sm overflow-hidden">
      {/* ════ Левая панель — список диалогов ════ */}
      <div className="flex flex-col w-full max-w-[320px] border-r border-zinc-100 shrink-0">
        {/* шапка */}
        <div className="px-4 pt-4 pb-2 shrink-0">
          <h1 className="text-lg font-semibold text-zinc-900 mb-3">Диалоги</h1>

          <div className="relative mb-3">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="search"
              placeholder="Поиск"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 bg-white pl-9 pr-3 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb]"
            />
          </div>

          {/* табы */}
          <div className="flex gap-4 border-b border-zinc-200">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="relative pb-2 text-xs font-medium transition-colors focus:outline-none"
              >
                <span className={activeTab === tab.id ? "text-zinc-900" : "text-zinc-500 hover:text-zinc-700"}>
                  {tab.label}
                </span>
                {tab.id === "inbox" && dialogs.length > 0 && (
                  <span className="absolute -top-0.5 -right-2.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                    {dialogs.length}
                  </span>
                )}
                {activeTab === tab.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-zinc-900 rounded-full" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* список */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="text-center text-sm text-zinc-500 py-10">Нет диалогов</p>
          ) : (
            filtered.map((d) => {
              const av2 = avatar(d.name, d.channel);
              const isActive = activeDialog?.key === d.key;
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setActiveDialog(d)}
                  className={`w-full flex items-center gap-3 px-4 py-3 border-b border-zinc-50 text-left transition-colors ${
                    isActive ? "bg-[#eff6ff]" : "hover:bg-zinc-50"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-sm font-semibold ${av2.cls}`}
                  >
                    {av2.letter}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-semibold text-zinc-900 truncate">{d.name}</span>
                      <span className="text-[11px] text-zinc-400 shrink-0">{d.time}</span>
                    </div>
                    <p className="text-xs text-zinc-500 truncate mt-0.5">{d.preview}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ════ Правая панель — переписка ════ */}
      {activeDialog ? (
        <div className="flex flex-col flex-1 min-w-0">
          {/* заголовок диалога */}
          <div className="flex items-center gap-3 px-5 py-3 border-b border-zinc-100 shrink-0 bg-white">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-sm font-semibold ${av!.cls}`}>
              {av!.letter}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-zinc-900 truncate">{activeDialog.name}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <ChannelBadge channel={activeDialog.channel} />
              </div>
            </div>
            {/* действия */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors"
                title="Решён"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </button>
              <button
                type="button"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors"
                title="Закрыть"
                onClick={() => setActiveDialog(null)}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* сообщения */}
          <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3 bg-[#f9fafb]">
            {messages.length === 0 ? (
              <p className="text-center text-sm text-zinc-400 py-10">Нет сообщений</p>
            ) : (
              messages.map((msg) => {
                const isOut = msg.direction === "out";
                return (
                  <div key={msg.id} className={`flex ${isOut ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[72%] ${isOut ? "items-end" : "items-start"} flex flex-col gap-0.5`}>
                      {!isOut && (
                        <span className="text-[11px] text-zinc-500 px-1">{msg.senderName}</span>
                      )}
                      <div
                        className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                          isOut
                            ? "bg-[#2563eb] text-white rounded-br-sm"
                            : "bg-white text-zinc-900 rounded-bl-sm border border-zinc-100"
                        }`}
                      >
                        {msg.text}
                      </div>
                      <span className="text-[11px] text-zinc-400 px-1">
                        {formatMsgTime(msg.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* поле ввода */}
          <div className="shrink-0 border-t border-zinc-100 bg-white">
            {/* вкладки типа ответа */}
            <div className="flex gap-4 px-5 pt-2 border-b border-zinc-100">
              {["Чат", activeDialog.channel].map((t, i) => (
                <button
                  key={t}
                  type="button"
                  className={`pb-2 text-xs font-medium transition-colors focus:outline-none relative ${
                    i === 0 ? "text-zinc-900" : "text-zinc-400 hover:text-zinc-600"
                  }`}
                >
                  {t}
                  {i === 0 && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-zinc-900 rounded-full" />
                  )}
                </button>
              ))}
            </div>
            <div className="px-4 py-3">
              <textarea
                value={replyText}
                onChange={(e) => {
                  setReplyText(e.target.value);
                  setSendError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Написать сообщение…"
                rows={2}
                disabled={sending}
                className="w-full resize-none text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none bg-transparent disabled:opacity-60"
              />
              {sendError && (
                <p className="text-xs text-red-500 mt-1">{sendError}</p>
              )}
              <div className="flex items-center justify-between mt-2">
                <div className="flex gap-1">
                  <button
                    type="button"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors"
                    title="Вложение"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors"
                    title="Эмодзи"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </button>
                </div>
                <button
                  type="button"
                  disabled={!replyText.trim() || sending}
                  onClick={sendMessage}
                  className="flex items-center gap-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-1.5 text-sm font-medium transition-colors"
                >
                  {sending ? (
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <>
                      Отправить
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* заглушка — диалог не выбран */
        <div className="flex-1 flex flex-col items-center justify-center text-zinc-400 gap-3">
          <svg className="w-12 h-12 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <p className="text-sm">Выберите диалог слева</p>
        </div>
      )}
    </div>
  );
}
