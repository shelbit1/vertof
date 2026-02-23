"use client";

import { useCallback, useEffect, useState } from "react";

type PostsPerDay = 1 | 2 | 3;

interface PostLog {
  id: string;
  content: string;
  published_at: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

interface CampaignStatus {
  id: string;
  channel_username: string;
  niche: string;
  posts_per_day: number;
  posts_per_week: number | null;
  manager_instructions: string | null;
  active: boolean;
  updated_at: string;
}

export default function SmmTgPage() {
  const [campaigns, setCampaigns] = useState<CampaignStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [postingNowId, setPostingNowId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [posts, setPosts] = useState<PostLog[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [chatCampaignId, setChatCampaignId] = useState<string | null>(null);
  const [postsModalOpen, setPostsModalOpen] = useState(false);
  const [postsCampaignId, setPostsCampaignId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsCampaignId, setSettingsCampaignId] = useState<string | null>(null);
  const [botToken, setBotToken] = useState("");
  const [channelUsername, setChannelUsername] = useState("");
  const [niche, setNiche] = useState("");
  const [postsPerDay, setPostsPerDay] = useState<PostsPerDay>(1);

  const fetchCampaigns = useCallback(async () => {
    try {
      const res = await fetch("/api/smm-tg/campaigns");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Ошибка");
      setCampaigns(Array.isArray(data.campaigns) ? data.campaigns : []);
    } catch {
      setCampaigns([]);
    }
  }, []);

  const fetchStatusForCampaign = useCallback(async (campaignId: string) => {
    try {
      const res = await fetch(`/api/smm-tg/status?campaign_id=${encodeURIComponent(campaignId)}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.posts)) setPosts(data.posts);
      else setPosts([]);
    } catch {
      setPosts([]);
    }
  }, []);

  const fetchChat = useCallback(async (campaignId: string) => {
    try {
      const res = await fetch(`/api/smm-tg/chat?campaign_id=${encodeURIComponent(campaignId)}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.messages)) setChatMessages(data.messages);
      else setChatMessages([]);
    } catch {
      setChatMessages([]);
    }
  }, []);

  useEffect(() => {
    fetchCampaigns();
    const t = setInterval(fetchCampaigns, 10000);
    return () => clearInterval(t);
  }, [fetchCampaigns]);

  useEffect(() => {
    if (postsModalOpen && postsCampaignId) fetchStatusForCampaign(postsCampaignId);
  }, [postsModalOpen, postsCampaignId, fetchStatusForCampaign]);

  async function handleStart(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setAddError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/smm-tg/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bot_token: botToken,
          channel_username: channelUsername,
          niche,
          posts_per_day: postsPerDay,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Ошибка запуска");
      setBotToken("");
      setChannelUsername("");
      setNiche("");
      setPostsPerDay(1);
      setAddError(null);
      await fetchCampaigns();
      setAddModalOpen(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Ошибка запуска";
      setAddError(msg);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleStop(campaignId: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/smm-tg/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaign_id: campaignId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Ошибка остановки");
      await fetchCampaigns();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(campaignId: string) {
    if (!window.confirm("Удалить этот проект? Все посты и история чата будут удалены безвозвратно.")) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/smm-tg/campaign?campaign_id=${encodeURIComponent(campaignId)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Ошибка удаления");
      await fetchCampaigns();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setLoading(false);
    }
  }

  async function handleActivate(campaignId: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/smm-tg/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaign_id: campaignId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Ошибка активации");
      await fetchCampaigns();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setLoading(false);
    }
  }

  async function handlePostNow(campaignId: string) {
    setError(null);
    setPostingNowId(campaignId);
    try {
      const res = await fetch("/api/smm-tg/post-now", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaign_id: campaignId }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error ?? "Ошибка публикации";
        const isQuota = typeof msg === "string" && (msg.toLowerCase().includes("credit") || msg.toLowerCase().includes("quota") || msg.toLowerCase().includes("balance") || msg.toLowerCase().includes("exhausted") || msg.toLowerCase().includes("429"));
        setError(isQuota ? "Лимит API исчерпан. Подождите минуту и попробуйте снова." : msg);
        return;
      }
      await fetchCampaigns();
      if (postsModalOpen && postsCampaignId === campaignId) fetchStatusForCampaign(campaignId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setPostingNowId(null);
    }
  }

  async function handleChatSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || chatLoading || !chatCampaignId) return;
    setChatInput("");
    setChatLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/smm-tg/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, campaign_id: chatCampaignId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Ошибка");
      setChatMessages((prev) => [
        ...prev,
        { id: "", role: "user", content: text, created_at: new Date().toISOString() },
        { id: "", role: "assistant", content: data.reply, created_at: new Date().toISOString() },
      ]);
      if (data.scheduleUpdated) await fetchCampaigns();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setChatLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f8faf9] text-zinc-900">
      <div className="mx-auto max-w-lg px-4 py-10">
        <h1 className="text-2xl font-semibold tracking-tight mb-1">
          Маркетинг
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
          Автопостинг в Telegram через Yandex GPT
        </p>

        <div className="flex justify-end mb-4">
          <button
            type="button"
            onClick={() => {
              setAddError(null);
              setAddModalOpen(true);
            }}
            className="rounded-xl bg-[#10b981] hover:bg-[#059669] text-white px-4 py-2 text-sm font-medium flex items-center gap-2 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Добавить
          </button>
        </div>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400 mb-4">{error}</p>
        )}

        {campaigns.length === 0 && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">
            Нет проектов. Нажмите «Добавить», чтобы создать первый.
          </p>
        )}

        <div className="space-y-4">
          {campaigns.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-xl border border-[#e5e7eb] bg-white shadow-sm px-4 py-3"
            >
              <div>
                <span className={`text-sm font-medium ${c.active ? "text-[#047857]" : "text-zinc-500"}`}>
                  {c.active ? "Активен" : "Неактивен"}
                </span>
                <p className="text-xs text-zinc-500 mt-0.5">
                  @{c.channel_username}{" "}
                  ·{" "}
                  {c.posts_per_week != null
                    ? `${c.posts_per_week} пост./нед.`
                    : `${c.posts_per_day ?? 1} пост/день`}
                </p>
              </div>
              <div className="flex gap-2 items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setChatCampaignId(c.id);
                    setChatModalOpen(true);
                    fetchChat(c.id);
                  }}
                  className="rounded-xl border-2 border-[#34d399] bg-white px-3 py-1.5 text-sm text-[#047857] hover:bg-emerald-50/50 transition-colors flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  Чат
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsCampaignId(c.id);
                    setSettingsModalOpen(true);
                  }}
                  className="rounded-xl bg-[#10b981] hover:bg-[#059669] text-white px-3 py-1.5 text-sm font-medium transition-colors flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Настройки
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  disabled={loading}
                  className="rounded-xl border-2 border-red-200 bg-white px-2 py-1.5 text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50"
                  title="Удалить проект"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Модальное окно: Чат с СММщиком */}
        {chatModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={() => setChatModalOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-modal-title"
          >
            <div
              className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col border border-zinc-200 dark:border-zinc-700"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
                <h2 id="chat-modal-title" className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Чат с СММщиком
                </h2>
                <button
                  type="button"
                  onClick={() => setChatModalOpen(false)}
                  className="p-1.5 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  aria-label="Закрыть"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <p className="shrink-0 px-4 pt-2 pb-3 text-xs text-zinc-500 dark:text-zinc-400">
                Задавайте задания («каждый час», «5 раз в неделю») и замечания по стилю постов («пиши короче», «аудитория — малый бизнес»). Всё сохраняется через чат.
              </p>
              <ul className="flex-1 overflow-y-auto px-4 space-y-2 min-h-0 max-h-64">
                {chatMessages.length === 0 && (
                  <li className="text-sm text-zinc-500 dark:text-zinc-400 py-2">Пока нет сообщений. Напишите первым.</li>
                )}
                {chatMessages.map((m) => (
                  <li
                    key={m.id || m.created_at + m.role}
                    className={`text-sm p-3 rounded-lg whitespace-pre-wrap ${
                      m.role === "user"
                        ? "bg-zinc-100 dark:bg-zinc-800 ml-6 text-right"
                        : "bg-zinc-50 dark:bg-zinc-800/50 mr-6"
                    }`}
                  >
                    {m.content}
                  </li>
                ))}
              </ul>
              <form onSubmit={handleChatSubmit} className="shrink-0 flex gap-2 p-4 border-t border-zinc-200 dark:border-zinc-700">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Напишите задание или вопрос..."
                  className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
                  disabled={chatLoading}
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="rounded-xl bg-[#10b981] hover:bg-[#059669] text-white px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
                >
                  {chatLoading ? "…" : "Отправить"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Модальное окно: Опубликованные посты */}
        {postsModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={() => setPostsModalOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="posts-modal-title"
          >
            <div
              className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col border border-zinc-200 dark:border-zinc-700"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
                <h2 id="posts-modal-title" className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Опубликованные посты
                </h2>
                <button
                  type="button"
                  onClick={() => setPostsModalOpen(false)}
                  className="p-1.5 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  aria-label="Закрыть"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <ul className="flex-1 overflow-y-auto p-4 space-y-3">
                {posts.length === 0 && (
                  <li className="text-sm text-zinc-500 dark:text-zinc-400 py-4 text-center">
                    Пока нет опубликованных постов. Они появятся по расписанию.
                  </li>
                )}
                {posts.map((p) => (
                  <li
                    key={p.id}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 p-3 text-sm"
                  >
                    <p className="text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                      {p.content}
                    </p>
                    <time
                      dateTime={p.published_at}
                      className="text-xs text-zinc-400 mt-2 block"
                    >
                      {new Date(p.published_at).toLocaleString("ru-RU")}
                    </time>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Модальное окно: Настройки проекта */}
        {settingsModalOpen && settingsCampaignId && (() => {
          const sc = campaigns.find((c) => c.id === settingsCampaignId);
          if (!sc) return null;
          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
              onClick={() => setSettingsModalOpen(false)}
              role="dialog"
              aria-modal="true"
              aria-labelledby="settings-modal-title"
            >
              <div
                className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-sm border border-zinc-200 dark:border-zinc-700"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
                  <h2 id="settings-modal-title" className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    Настройки: @{sc.channel_username}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSettingsModalOpen(false)}
                    className="p-1.5 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    aria-label="Закрыть"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-xs text-zinc-400 mb-1">
                    {sc.active ? "🟢 Активен" : "⚪ Неактивен"} · {sc.posts_per_week != null ? `${sc.posts_per_week} пост./нед.` : `${sc.posts_per_day ?? 1} пост/день`}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsModalOpen(false);
                      setPostsCampaignId(sc.id);
                      setPostsModalOpen(true);
                      fetchStatusForCampaign(sc.id);
                    }}
                    className="w-full rounded-xl border-2 border-[#34d399] bg-white px-4 py-2.5 text-sm text-[#047857] hover:bg-emerald-50/50 transition-colors flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6m4-4v12" />
                    </svg>
                    Посты
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setSettingsModalOpen(false);
                      await handlePostNow(sc.id);
                    }}
                    disabled={postingNowId !== null || loading}
                    className="w-full rounded-xl bg-[#10b981] hover:bg-[#059669] text-white px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    {postingNowId === sc.id ? "Публикуем…" : "Запостить"}
                  </button>
                  {sc.active ? (
                    <button
                      type="button"
                      onClick={async () => {
                        setSettingsModalOpen(false);
                        await handleStop(sc.id);
                      }}
                      disabled={loading}
                      className="w-full rounded-xl border-2 border-[#34d399] bg-white px-4 py-2.5 text-sm text-[#047857] hover:bg-emerald-50/50 transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Остановить
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        setSettingsModalOpen(false);
                        await handleActivate(sc.id);
                      }}
                      disabled={loading}
                      className="w-full rounded-xl bg-[#10b981] hover:bg-[#059669] text-white px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Активировать
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Модальное окно: Добавить проект */}
        {addModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={() => {
              setAddModalOpen(false);
              setAddError(null);
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-modal-title"
          >
            <div
              className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-lg border border-zinc-200 dark:border-zinc-700"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
                <h2 id="add-modal-title" className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Новый проект
                </h2>
                <button
                  type="button"
                  onClick={() => { setAddModalOpen(false); setAddError(null); }}
                  className="p-1.5 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  aria-label="Закрыть"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <form onSubmit={handleStart} className="p-4 space-y-4">
                {addError && (
                  <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-3 py-2 rounded-lg">
                    {addError}
                  </p>
                )}
                <div>
                  <label className="block text-sm font-medium mb-1">Токен Telegram-бота</label>
                  <input
                    type="password"
                    value={botToken}
                    onChange={(e) => setBotToken(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
                    placeholder="123456:ABC..."
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Username канала</label>
                  <input
                    type="text"
                    value={channelUsername}
                    onChange={(e) => setChannelUsername(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
                    placeholder="mychannel или @mychannel"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Ниша / тема канала</label>
                  <input
                    type="text"
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
                    placeholder="маркетинг, финансы, IT..."
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Постов в день</label>
                  <select
                    value={postsPerDay}
                    onChange={(e) => setPostsPerDay(Number(e.target.value) as PostsPerDay)}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
                  >
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                  </select>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAddModalOpen(false);
                      setAddError(null);
                    }}
                    className="flex-1 rounded-xl border-2 border-[#34d399] bg-white text-[#047857] py-2 text-sm font-medium hover:bg-emerald-50/50 transition-colors"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 rounded-xl bg-[#10b981] hover:bg-[#059669] text-white py-2 text-sm font-medium transition-colors disabled:opacity-50"
                  >
                    {loading ? "Запуск…" : "Добавить"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
