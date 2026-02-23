import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { setWebhook } from "@/lib/telegram";

const TG_API = "https://api.telegram.org/bot";

async function getBotInfo(token: string) {
  const res = await fetch(`${TG_API}${token}/getMe`);
  if (!res.ok) return null;
  const data = (await res.json()) as { ok: boolean; result?: { id: number; username?: string; first_name?: string } };
  if (!data.ok || !data.result) return null;
  return data.result;
}

/** Определяет публичный базовый URL из запроса или переменных окружения */
function resolveBaseUrl(req: Request): string | null {
  // Приоритет: явная переменная > авто-детект из заголовков запроса
  const explicit = process.env.TELEGRAM_WEBHOOK_BASE_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (explicit) return explicit.replace(/\/$/, "");

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host) return null;
  const proto = req.headers.get("x-forwarded-proto") ?? "https";
  // Исключаем localhost — Telegram не может достучаться до локального сервера
  if (host.startsWith("localhost") || host.startsWith("127.") || host.startsWith("::1")) {
    return null;
  }
  return `${proto}://${host}`;
}

export async function GET() {
  try {
    const { data } = await getSupabase()
      .from("telegram_bots")
      .select("id, bot_username, bot_name, created_at")
      .order("created_at", { ascending: false });
    return NextResponse.json({ bots: data ?? [] });
  } catch {
    return NextResponse.json({ bots: [] });
  }
}

export async function POST(req: Request) {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        { error: "На сервере не заданы переменные Supabase. Добавьте NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY в настройках Railway (Variables)." },
        { status: 503 }
      );
    }
    const body = await req.json();
    const token = String(body.bot_token ?? "").trim();
    if (!token) {
      return NextResponse.json({ error: "Введите токен бота" }, { status: 400 });
    }

    const info = await getBotInfo(token);
    if (!info) {
      return NextResponse.json({ error: "Неверный токен — бот не найден в Telegram" }, { status: 400 });
    }

    const botUsername = info.username ?? `bot_${info.id}`;
    const botName = info.first_name ?? botUsername;

    const { data: existing } = await getSupabase()
      .from("telegram_bots")
      .select("id")
      .eq("bot_token", token)
      .maybeSingle();

    let botId: string;
    if (existing?.id) {
      botId = existing.id;
    } else {
      const { data: inserted, error: insertError } = await getSupabase()
        .from("telegram_bots")
        .insert({ bot_token: token, bot_username: botUsername, bot_name: botName })
        .select("id")
        .single();
      if (insertError || !inserted) {
        return NextResponse.json({ error: insertError?.message ?? "Ошибка сохранения" }, { status: 500 });
      }
      botId = inserted.id;
    }

    // Регистрируем webhook — URL определяем автоматически из запроса
    const baseUrl = resolveBaseUrl(req);
    let webhookRegistered = false;
    let webhookError = "";
    if (baseUrl) {
      const webhookUrl = `${baseUrl}/api/telegram-webhook`;
      try {
        await setWebhook(token, webhookUrl, botId);
        webhookRegistered = true;
      } catch (e) {
        webhookError = e instanceof Error ? e.message : String(e);
      }
    } else {
      webhookError = "Не удалось определить URL сервера. Нажмите кнопку «Webhook» в карточке бота после деплоя.";
    }

    return NextResponse.json({
      ok: true,
      bot_id: botId,
      bot_username: botUsername,
      bot_name: botName,
      webhook_registered: webhookRegistered,
      webhook_error: webhookError || undefined,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    if (!id) return NextResponse.json({ error: "id обязателен" }, { status: 400 });

    const { data: bot } = await getSupabase()
      .from("telegram_bots")
      .select("bot_token")
      .eq("id", id)
      .single();

    if (bot?.bot_token) {
      await fetch(`${TG_API}${bot.bot_token}/deleteWebhook`, { method: "POST" }).catch(() => {});
    }

    await getSupabase().from("telegram_bots").delete().eq("id", id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 500 }
    );
  }
}
