import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { setWebhook } from "@/lib/telegram";

function resolveBaseUrl(req: Request): string | null {
  const explicit = process.env.TELEGRAM_WEBHOOK_BASE_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (explicit) return explicit.replace(/\/$/, "");

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host) return null;
  const proto = req.headers.get("x-forwarded-proto") ?? "https";
  if (host.startsWith("localhost") || host.startsWith("127.") || host.startsWith("::1")) {
    return null;
  }
  return `${proto}://${host}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const specificId = body?.bot_id as string | undefined;
    // Пользователь может передать URL явно из UI
    const manualUrl = body?.base_url as string | undefined;

    const baseUrl = manualUrl?.trim().replace(/\/$/, "") || resolveBaseUrl(req);
    if (!baseUrl) {
      return NextResponse.json(
        { error: "NEED_URL" },
        { status: 400 }
      );
    }

    const webhookUrl = `${baseUrl}/api/telegram-webhook`;

    let query = getSupabase()
      .from("telegram_bots")
      .select("id, bot_token, bot_username");

    if (specificId) {
      query = query.eq("id", specificId) as typeof query;
    }

    const { data: bots, error } = await query;
    if (error) {
      return NextResponse.json(
        { error: "Таблица telegram_bots не найдена. Запустите миграцию 009 в Supabase." },
        { status: 400 }
      );
    }
    if (!bots?.length) {
      return NextResponse.json({ error: "Боты не найдены" }, { status: 404 });
    }

    const results: { username: string; ok: boolean; error?: string }[] = [];
    for (const bot of bots) {
      try {
        await setWebhook(bot.bot_token, webhookUrl, bot.id);
        results.push({ username: bot.bot_username, ok: true });
      } catch (e) {
        results.push({
          username: bot.bot_username,
          ok: false,
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }

    return NextResponse.json({ ok: true, webhookUrl, results });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 500 }
    );
  }
}
