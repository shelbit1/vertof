import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { sendToChat } from "@/lib/telegram";

export async function POST(req: Request) {
  try {
    const { chat_id, text } = await req.json();
    if (!chat_id || !text?.trim()) {
      return NextResponse.json({ error: "chat_id и text обязательны" }, { status: 400 });
    }

    const db = getSupabase();

    // Ищем бота, который общался с этим chat_id
    const { data: msg } = await db
      .from("client_messages")
      .select("bot_id")
      .eq("telegram_chat_id", Number(chat_id))
      .not("bot_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let botToken: string | null = null;
    let botId: string | null = msg?.bot_id ?? null;

    if (botId) {
      const { data: bot } = await db
        .from("telegram_bots")
        .select("bot_token")
        .eq("id", botId)
        .single();
      botToken = bot?.bot_token ?? null;
    }

    // Если bot_id не привязан — берём первого доступного бота
    if (!botToken) {
      const { data: bot } = await db
        .from("telegram_bots")
        .select("id, bot_token")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      botToken = bot?.bot_token ?? null;
      botId = bot?.id ?? null;
    }

    if (!botToken) {
      return NextResponse.json(
        { error: "Нет подключённого Telegram-бота. Добавьте бота в «Управление каналами»." },
        { status: 400 }
      );
    }

    await sendToChat(botToken, Number(chat_id), text.trim());

    // Сохраняем исходящее — нефатально (не блокирует ответ, требует миграции 010)
    void Promise.resolve(
      db.from("client_messages").insert({
        telegram_chat_id: Number(chat_id),
        telegram_user_id: 0,
        text: text.trim(),
        direction: "out",
        bot_id: botId,
      })
    ).catch(() => {});

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка отправки" },
      { status: 500 }
    );
  }
}
