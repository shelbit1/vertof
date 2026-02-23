"use client";

import { useCallback, useEffect, useState } from "react";
import QRCode from "react-qr-code";

type WaStatus = "disconnected" | "qr" | "connected";

interface WaSession {
  status: WaStatus;
  qr: string | null;
}

interface TelegramBot {
  id: string;
  bot_username: string;
  bot_name: string;
  created_at: string;
}

interface WebsiteWidget {
  id: string;
  widget_key: string;
  name: string | null;
  created_at: string;
}

function WhatsAppIcon() {
  return (
    <div className="relative w-10 h-10 shrink-0">
      <div className="w-10 h-10 rounded-full bg-[#25d366] flex items-center justify-center">
        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
          <path d="M12 0C5.373 0 0 5.373 0 12c0 2.136.561 4.14 1.534 5.874L.054 23.25a.75.75 0 00.916.916l5.376-1.48A11.934 11.934 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.75a9.71 9.71 0 01-4.952-1.354l-.355-.211-3.684 1.014 1.014-3.684-.211-.355A9.71 9.71 0 012.25 12C2.25 6.615 6.615 2.25 12 2.25S21.75 6.615 21.75 12 17.385 21.75 12 21.75z" />
        </svg>
      </div>
      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-amber-400 flex items-center justify-center">
        <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      </div>
    </div>
  );
}

function TelegramIcon() {
  return (
    <div className="w-10 h-10 rounded-full bg-[#2aabee] flex items-center justify-center shrink-0">
      <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
      </svg>
    </div>
  );
}

function WebsiteChatIcon() {
  return (
    <div className="w-10 h-10 rounded-full bg-[#dbeafe] flex items-center justify-center shrink-0">
      <svg className="w-5 h-5 text-[#2563eb]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
    </div>
  );
}

export default function ChannelsPage() {
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);

  const [waSession, setWaSession] = useState<WaSession>({ status: "disconnected", qr: null });
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const [tgBots, setTgBots] = useState<TelegramBot[]>([]);
  const [tgModalOpen, setTgModalOpen] = useState(false);
  const [tgToken, setTgToken] = useState("");
  const [tgLoading, setTgLoading] = useState(false);
  const [tgError, setTgError] = useState("");
  const [tgSuccess, setTgSuccess] = useState(false);
  const [tgWebhookWarning, setTgWebhookWarning] = useState("");
  const [reregisteringId, setReregisteringId] = useState<string | null>(null);
  const [reregisterMsg, setReregisterMsg] = useState<{ id: string; ok: boolean; text: string } | null>(null);
  const [webhookUrlInput, setWebhookUrlInput] = useState<{ botId: string; value: string } | null>(null);

  const [websiteWidgets, setWebsiteWidgets] = useState<WebsiteWidget[]>([]);
  const [websiteModalOpen, setWebsiteModalOpen] = useState(false);
  const [websiteLoading, setWebsiteLoading] = useState(false);
  const [websiteSiteName, setWebsiteSiteName] = useState("");
  const [websiteCreated, setWebsiteCreated] = useState<WebsiteWidget | null>(null);
  const [websiteScriptCopied, setWebsiteScriptCopied] = useState(false);
  const [websiteCopyTargetId, setWebsiteCopyTargetId] = useState<string | null>(null);

  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch("/api/whatsapp/session");
      const data = await res.json();
      setWaSession({ status: data.status ?? "disconnected", qr: data.qr ?? null });
      if (data.status === "connected" && qrModalOpen) setQrModalOpen(false);
    } catch {
      // ignore
    }
  }, [qrModalOpen]);

  const fetchTgBots = useCallback(async () => {
    try {
      const res = await fetch("/api/telegram/bot");
      const data = await res.json();
      setTgBots(data.bots ?? []);
    } catch {
      // ignore
    }
  }, []);

  const fetchWebsiteWidgets = useCallback(async () => {
    try {
      const res = await fetch("/api/website-chat/widgets");
      const data = await res.json();
      setWebsiteWidgets(data.widgets ?? []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchSession();
    const interval = setInterval(fetchSession, 3000);
    return () => clearInterval(interval);
  }, [fetchSession]);

  useEffect(() => {
    fetchTgBots();
  }, [fetchTgBots]);

  useEffect(() => {
    fetchWebsiteWidgets();
  }, [fetchWebsiteWidgets]);

  async function addWebsiteWidget(e?: React.FormEvent) {
    e?.preventDefault();
    const name = websiteSiteName.trim() || null;
    setWebsiteLoading(true);
    setWebsiteCreated(null);
    try {
      const res = await fetch("/api/website-chat/widgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (data.widget) {
        setWebsiteCreated(data.widget);
        fetchWebsiteWidgets();
      }
    } finally {
      setWebsiteLoading(false);
    }
  }

  function websiteScriptSnippet(widgetKey: string) {
    if (typeof window === "undefined") return "";
    const origin = window.location.origin;
    return `<script src="${origin}/api/widget/script?key=${widgetKey}" async></script>`;
  }

  function copyWebsiteScript(widget?: WebsiteWidget | null) {
    const w = widget ?? websiteCreated;
    if (!w) return;
    const s = websiteScriptSnippet(w.widget_key);
    navigator.clipboard.writeText(s).then(() => {
      setWebsiteScriptCopied(true);
      setWebsiteCopyTargetId(w.id);
      setTimeout(() => {
        setWebsiteScriptCopied(false);
        setWebsiteCopyTargetId(null);
      }, 2000);
    });
  }

  async function reregisterWebhook(botId: string, manualBaseUrl?: string) {
    setReregisteringId(botId);
    setReregisterMsg(null);
    try {
      const body: Record<string, string> = { bot_id: botId };
      if (manualBaseUrl) body.base_url = manualBaseUrl;

      const res = await fetch("/api/telegram/reregister", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok && data.error === "NEED_URL") {
        // Нужен ручной ввод URL
        setWebhookUrlInput({ botId, value: "" });
        setReregisteringId(null);
        return;
      }

      if (!res.ok || data.error) {
        setReregisterMsg({ id: botId, ok: false, text: data.error ?? "Ошибка" });
      } else {
        const r = data.results?.[0];
        setWebhookUrlInput(null);
        setReregisterMsg({
          id: botId,
          ok: r?.ok ?? true,
          text: r?.ok ? `✓ Webhook установлен` : (r?.error ?? "Ошибка"),
        });
      }
    } catch {
      setReregisterMsg({ id: botId, ok: false, text: "Ошибка сети" });
    } finally {
      setReregisteringId(null);
    }
  }

  function openTgModal() {
    setTgToken("");
    setTgError("");
    setTgSuccess(false);
    setTgWebhookWarning("");
    setTgModalOpen(true);
  }

  async function connectTgBot(e: React.FormEvent) {
    e.preventDefault();
    if (!tgToken.trim()) {
      setTgError("Введите токен бота");
      return;
    }
    setTgLoading(true);
    setTgError("");
    try {
      const res = await fetch("/api/telegram/bot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bot_token: tgToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTgError(data.error ?? "Ошибка подключения");
      } else {
        setTgSuccess(true);
        if (data.webhook_error) {
          setTgWebhookWarning(data.webhook_error);
        }
        fetchTgBots();
      }
    } catch {
      setTgError("Ошибка сети");
    } finally {
      setTgLoading(false);
    }
  }

  async function deleteTgBot(id: string) {
    if (!confirm("Отключить этого бота?")) return;
    await fetch(`/api/telegram/bot?id=${id}`, { method: "DELETE" });
    fetchTgBots();
  }

  const waConnected = waSession.status === "connected";

  const connectedChannels = [
    ...(waConnected
      ? [{ id: "whatsapp", type: "whatsapp" as const, name: "WhatsApp" }]
      : []),
    ...tgBots.map((b) => ({
      id: b.id,
      type: "telegram" as const,
      name: `@${b.bot_username}`,
    })),
    ...websiteWidgets.map((w) => ({
      id: w.id,
      type: "website" as const,
      name: w.name?.trim() || "Чат с сайта",
      widget_key: w.widget_key,
    })),
  ];

  const filtered = search
    ? connectedChannels.filter((c) =>
        c.name.toLowerCase().includes(search.toLowerCase())
      )
    : connectedChannels;

  const displayed = showAll ? filtered : filtered.slice(0, 4);

  return (
    <div className="min-h-full bg-white rounded-xl border border-[#e5e7eb] shadow-sm">
      <div className="p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h1 className="text-xl font-semibold text-zinc-900">Управление каналами</h1>
          <div className="relative w-full sm:w-72">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="search"
              placeholder="Поиск по имени или типу канала"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 bg-white pl-9 pr-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#10b981]/30 focus:border-[#10b981]"
            />
          </div>
        </div>

        {/* Подключённые каналы */}
        <section className="mb-8">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-500 font-medium">
                  <th className="pb-3 pr-4">Подключённые каналы</th>
                  <th className="pb-3 pr-4">Статус</th>
                  <th className="pb-3 w-28" />
                </tr>
              </thead>
              <tbody>
                {displayed.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-zinc-500">
                      Нет подключённых каналов
                    </td>
                  </tr>
                ) : (
                  displayed.map((ch) => (
                    <tr key={ch.id} className="border-b border-zinc-100 hover:bg-zinc-50/80 transition-colors">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          {ch.type === "whatsapp" && <WhatsAppIcon />}
                          {ch.type === "telegram" && <TelegramIcon />}
                          {ch.type === "website" && <WebsiteChatIcon />}
                          <span className="font-medium text-zinc-900">{ch.name}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="inline-flex items-center gap-1.5 text-sm text-emerald-600">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                          Подключён
                        </span>
                      </td>
                      <td className="py-3">
                        {ch.type === "website" && "widget_key" in ch && (
                          <button
                            type="button"
                            onClick={() => copyWebsiteScript(websiteWidgets.find((w) => w.id === ch.id))}
                            className="rounded-lg px-3 py-1.5 text-sm font-medium border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 transition-colors flex items-center gap-1.5 shrink-0"
                            title="Скопировать код для вставки на сайт"
                          >
                            {websiteCopyTargetId === ch.id && websiteScriptCopied ? (
                              "Скопировано"
                            ) : (
                              <>
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                </svg>
                                Скопировать скрипт
                              </>
                            )}
                          </button>
                        )}
                        {ch.type === "telegram" && (
                          <div className="flex flex-col gap-2 min-w-[200px]">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => reregisterWebhook(ch.id)}
                                disabled={reregisteringId === ch.id}
                                className="rounded-lg px-3 py-1.5 text-sm font-medium bg-[#2aabee] hover:bg-[#1a9bde] disabled:opacity-50 text-white transition-colors flex items-center gap-1.5 shrink-0"
                                title="Зарегистрировать webhook — нужно чтобы сообщения приходили в сервис"
                              >
                                {reregisteringId === ch.id ? (
                                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                  </svg>
                                ) : (
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                  </svg>
                                )}
                                Webhook
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteTgBot(ch.id)}
                                className="rounded-lg px-2 py-1.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                                title="Отключить бота"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </div>

                            {/* Форма ввода URL когда автодетект не сработал */}
                            {webhookUrlInput?.botId === ch.id && (
                              <div className="flex flex-col gap-1.5">
                                <p className="text-[11px] text-zinc-600">
                                  Введите URL вашего сайта (напр. <span className="font-mono">https://my-app.vercel.app</span>):
                                </p>
                                <div className="flex gap-1">
                                  <input
                                    type="url"
                                    value={webhookUrlInput.value}
                                    onChange={(e) => setWebhookUrlInput({ botId: ch.id, value: e.target.value })}
                                    placeholder="https://your-app.vercel.app"
                                    className="flex-1 rounded-lg border border-zinc-200 px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-[#2aabee]/30 focus:border-[#2aabee] font-mono"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => reregisterWebhook(ch.id, webhookUrlInput.value)}
                                    disabled={!webhookUrlInput.value.startsWith("https://") || reregisteringId === ch.id}
                                    className="rounded-lg px-2 py-1 text-xs font-medium bg-[#2aabee] hover:bg-[#1a9bde] disabled:opacity-40 text-white transition-colors"
                                  >
                                    ОК
                                  </button>
                                </div>
                              </div>
                            )}

                            {reregisterMsg?.id === ch.id && (
                              <p className={`text-[11px] max-w-[220px] break-words ${reregisterMsg.ok ? "text-emerald-600" : "text-red-500"}`}>
                                {reregisterMsg.text}
                              </p>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {filtered.length > 4 && !showAll && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="mt-3 text-sm text-[#2563eb] hover:underline flex items-center gap-1"
            >
              Показать все <span className="text-xs">↓</span>
            </button>
          )}
        </section>

        {/* Добавить новые каналы */}
        <section>
          <h2 className="text-base font-semibold text-zinc-900 mb-4">Добавьте новые каналы</h2>
          <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-xl overflow-hidden">
            {/* WhatsApp + Jivo */}
            <div className="flex items-center gap-4 px-4 py-4 bg-white hover:bg-zinc-50/60 transition-colors">
              <WhatsAppIcon />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-zinc-900">WhatsApp + Jivo</p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Отвечайте клиентам и применяйте шаблоны для исходящей коммуникации в WhatsApp
                </p>
              </div>
              {waConnected ? (
                <span className="shrink-0 inline-flex items-center gap-1.5 text-sm text-emerald-600 font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                  Подключён
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  className="shrink-0 rounded-lg border border-zinc-200 bg-white px-4 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors font-medium"
                >
                  Добавить
                </button>
              )}
            </div>

            {/* Telegram-бот */}
            <div className="flex items-center gap-4 px-4 py-4 bg-white hover:bg-zinc-50/60 transition-colors">
              <TelegramIcon />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-zinc-900">Telegram-бот</p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Принимайте сообщения от клиентов в Telegram-боте — прямо в разделе «Чаты»
                </p>
              </div>
              <button
                type="button"
                onClick={openTgModal}
                className="shrink-0 rounded-lg border border-zinc-200 bg-white px-4 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors font-medium"
              >
                Добавить
              </button>
            </div>

            {/* Чат с сайтом */}
            <div className="flex items-center gap-4 px-4 py-4 bg-white hover:bg-zinc-50/60 transition-colors">
              <div className="w-10 h-10 rounded-full bg-[#dbeafe] flex items-center justify-center shrink-0">
                <svg className="w-5 h-5 text-[#2563eb]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-zinc-900">Чат с сайта</p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Встройте виджет на сайт — обращения появятся в разделе «Чаты»
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center gap-2">
                {websiteWidgets.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-sm text-emerald-600 font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                    Подключён
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => { setWebsiteModalOpen(true); setWebsiteCreated(null); setWebsiteSiteName(""); setWebsiteScriptCopied(false); }}
                  className="rounded-lg border border-zinc-200 bg-white px-4 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors font-medium"
                >
                  Добавить
                </button>
              </span>
            </div>

            {/* ЦИАН */}
            <div className="flex items-center gap-4 px-4 py-4 bg-white hover:bg-zinc-50/60 transition-colors">
              <div className="w-10 h-10 rounded-full bg-[#e8f0fe] flex items-center justify-center shrink-0">
                <svg className="w-5 h-5 text-[#2563eb]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-zinc-900">ЦИАН</p>
                <p className="text-xs text-zinc-500 mt-0.5">Все сообщения из чатов в Циане — в одном окне</p>
              </div>
              <button
                type="button"
                className="shrink-0 rounded-lg border border-zinc-200 bg-white px-4 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors font-medium"
              >
                Добавить
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* QR-модалка WhatsApp */}
      {qrModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => setQrModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="wa-modal-title"
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-zinc-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#25d366] flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.136.561 4.14 1.534 5.874L.054 23.25a.75.75 0 00.916.916l5.376-1.48A11.934 11.934 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.75a9.71 9.71 0 01-4.952-1.354l-.355-.211-3.684 1.014 1.014-3.684-.211-.355A9.71 9.71 0 012.25 12C2.25 6.615 6.615 2.25 12 2.25S21.75 6.615 21.75 12 17.385 21.75 12 21.75z" />
                  </svg>
                </div>
                <h2 id="wa-modal-title" className="text-sm font-semibold text-zinc-900">
                  Подключить WhatsApp
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-100 transition-colors"
                aria-label="Закрыть"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="px-5 py-6 text-center">
              {waSession.status === "connected" ? (
                <div className="flex flex-col items-center gap-3 py-4">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
                    <svg className="w-8 h-8 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <p className="text-base font-semibold text-emerald-600">WhatsApp подключён!</p>
                  <p className="text-sm text-zinc-500">Сообщения будут появляться во «Входящих»</p>
                </div>
              ) : waSession.status === "qr" && waSession.qr ? (
                <>
                  <div className="flex justify-center mb-4">
                    <div className="p-3 bg-white rounded-xl border border-zinc-200 shadow-sm inline-block">
                      <QRCode value={waSession.qr} size={200} />
                    </div>
                  </div>
                  <p className="text-sm font-medium text-zinc-800 mb-1">Отсканируйте QR-код</p>
                  <p className="text-xs text-zinc-500">
                    Откройте WhatsApp на телефоне → Привязанные устройства → Привязать устройство
                  </p>
                  <div className="flex items-center justify-center gap-1.5 mt-4 text-xs text-amber-600">
                    <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Ожидание сканирования…
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-3 py-4">
                  <div className="flex items-center justify-center gap-1.5 text-sm text-zinc-500">
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Ожидание QR-кода…
                  </div>
                  <p className="text-xs text-zinc-400 max-w-xs">
                    Убедитесь, что запущен воркер WhatsApp:
                    <code className="block mt-1 bg-zinc-100 rounded px-2 py-1 font-mono">npm run whatsapp</code>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Модалка добавления Telegram-бота */}
      {tgModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => !tgLoading && setTgModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tg-modal-title"
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-zinc-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#2aabee] flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                  </svg>
                </div>
                <h2 id="tg-modal-title" className="text-sm font-semibold text-zinc-900">
                  Подключить Telegram-бот
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !tgLoading && setTgModalOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-100 transition-colors"
                aria-label="Закрыть"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="px-5 py-6">
              {tgSuccess ? (
                <div className="flex flex-col items-center gap-3 py-4 text-center">
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center ${tgWebhookWarning ? "bg-amber-100" : "bg-emerald-100"}`}>
                    {tgWebhookWarning ? (
                      <svg className="w-8 h-8 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                      </svg>
                    ) : (
                      <svg className="w-8 h-8 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <p className={`text-base font-semibold ${tgWebhookWarning ? "text-amber-600" : "text-emerald-600"}`}>
                    {tgWebhookWarning ? "Бот сохранён, webhook не установлен" : "Бот подключён!"}
                  </p>
                  {tgWebhookWarning ? (
                    <div className="text-left w-full bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-800">
                      <p className="font-medium mb-1">Что сделать:</p>
                      <p>В карточке бота нажмите кнопку <strong>«Webhook»</strong> — она зарегистрирует адрес для получения сообщений.</p>
                    </div>
                  ) : (
                    <p className="text-sm text-zinc-500">
                      Сообщения от клиентов будут появляться во «Входящих»
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setTgModalOpen(false)}
                    className="mt-2 rounded-lg bg-[#2aabee] hover:bg-[#1a9bde] text-white px-6 py-2 text-sm font-medium transition-colors"
                  >
                    Готово
                  </button>
                </div>
              ) : (
                <form onSubmit={connectTgBot} className="flex flex-col gap-4">
                  <div>
                    <p className="text-sm text-zinc-600 mb-3">
                      Создайте бота через{" "}
                      <a
                        href="https://t.me/BotFather"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#2aabee] hover:underline"
                      >
                        @BotFather
                      </a>{" "}
                      и вставьте токен ниже.
                    </p>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Токен бота
                    </label>
                    <input
                      type="text"
                      value={tgToken}
                      onChange={(e) => {
                        setTgToken(e.target.value);
                        setTgError("");
                      }}
                      placeholder="1234567890:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw"
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#2aabee]/30 focus:border-[#2aabee] font-mono"
                      disabled={tgLoading}
                    />
                    {tgError && (
                      <p className="mt-1.5 text-xs text-red-600">{tgError}</p>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={tgLoading || !tgToken.trim()}
                    className="w-full rounded-lg bg-[#2aabee] hover:bg-[#1a9bde] disabled:opacity-50 disabled:cursor-not-allowed text-white py-2.5 text-sm font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    {tgLoading && (
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    )}
                    {tgLoading ? "Проверка…" : "Подключить"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Модалка «Чат с сайта» — установка скрипта */}
      {websiteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => !websiteLoading && setWebsiteModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="web-modal-title"
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-zinc-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#dbeafe] flex items-center justify-center">
                  <svg className="w-4 h-4 text-[#2563eb]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <h2 id="web-modal-title" className="text-sm font-semibold text-zinc-900">
                  Установка чата на сайт
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !websiteLoading && setWebsiteModalOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-100 transition-colors"
                aria-label="Закрыть"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="px-5 py-6">
              {websiteCreated ? (
                <>
                  <p className="text-sm text-zinc-600 mb-3">
                    Для того, чтобы принимать обращения клиентов с сайта, установите следующий код на каждую страницу перед закрывающим тегом <code className="text-zinc-800 bg-zinc-100 px-1 rounded">&lt;/head&gt;</code>:
                  </p>
                  <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 font-mono text-xs text-zinc-800 break-all mb-4">
                    {websiteScriptSnippet(websiteCreated.widget_key)}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => copyWebsiteScript()}
                      className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors font-medium"
                    >
                      {websiteScriptCopied ? "Скопировано" : "Скопировать в буфер"}
                    </button>
                  </div>
                  <p className="mt-4 text-xs text-zinc-500">
                    Скрипт сохранён — виджет «{websiteCreated.name || "Чат с сайта"}» добавлен в подключённые каналы. При необходимости скопировать код снова можно в таблице выше.
                  </p>
                </>
              ) : (
                <form onSubmit={addWebsiteWidget} className="flex flex-col gap-4">
                  <p className="text-sm text-zinc-600">
                    На какой сайт добавляем чат? Укажите название — оно отобразится в списке подключённых каналов.
                  </p>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">Название сайта</label>
                    <input
                      type="text"
                      value={websiteSiteName}
                      onChange={(e) => setWebsiteSiteName(e.target.value)}
                      placeholder="Например: main-site.ru или Лендинг"
                      className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                      disabled={websiteLoading}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={websiteLoading}
                    className="rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-50 text-white px-6 py-2.5 text-sm font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    {websiteLoading && (
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    )}
                    {websiteLoading ? "Создание…" : "Создать виджет"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
