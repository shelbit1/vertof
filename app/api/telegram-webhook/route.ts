import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { sendAutoReply } from "@/lib/auto-reply";

interface TelegramUser {
  id: number;
  is_bot?: boolean;
  first_name?: string;
  last_name?: string;
  username?: string;
}

interface TelegramMessage {
  message_id: number;
  from?: TelegramUser;
  chat: { id: number; type: string };
  text?: string;
  date: number;
}

interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as TelegramUpdate;
    const message = body.message;
    if (!message?.text || message.from?.is_bot) {
      return NextResponse.json({ ok: true });
    }

    const db = getSupabase();

    const name = message.from?.username
      ? `@${message.from.username}`
      : [message.from?.first_name, message.from?.last_name].filter(Boolean).join(" ") || null;

    // Одна кампания для campaign_id (если колонка ещё NOT NULL)
    const { data: campaign } = await db
      .from("smm_campaigns")
      .select("id, auto_reply_enabled")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const base: Record<string, unknown> = {
      telegram_chat_id: message.chat.id,
      telegram_user_id: message.from?.id ?? 0,
      username: message.from?.username ?? null,
      first_name: message.from?.first_name ?? null,
      last_name: message.from?.last_name ?? null,
      text: message.text,
    };

    // Пробуем сохранить по очереди, пока одна из вставок не пройдёт
    const secretHeader = req.headers.get("X-Telegram-Bot-Api-Secret-Token");
    let saved = false;

    // 1) С bot_id и campaign_id (схема после 009)
    if (secretHeader && campaign?.id) {
      const { error } = await db.from("client_messages").insert({
        ...base,
        campaign_id: campaign.id,
        bot_id: secretHeader,
      });
      if (!error) saved = true;
    }
    if (!saved && secretHeader) {
      const { error } = await db.from("client_messages").insert({
        ...base,
        bot_id: secretHeader,
      });
      if (!error) saved = true;
    }

    // 2) Только campaign_id (старая схема, без колонки bot_id)
    if (!saved && campaign?.id) {
      const { error } = await db.from("client_messages").insert({
        ...base,
        campaign_id: campaign.id,
      });
      if (!error) saved = true;
    }

    // 3) Без campaign_id (после 009, campaign_id nullable)
    if (!saved) {
      const { error } = await db.from("client_messages").insert(base);
      if (!error) saved = true;
    }

    if (campaign?.id && campaign.auto_reply_enabled) {
      sendAutoReply(campaign.id, message.chat.id, message.text, name ?? undefined).catch(() => {});
    }
  } catch {
    // не пробрасываем — Telegram должен получить 200
  }

  return NextResponse.json({ ok: true });
}
