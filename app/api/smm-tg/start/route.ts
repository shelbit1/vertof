import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { setWebhook, deleteWebhook } from "@/lib/telegram";
import type { PostsPerDay } from "@/types/smm-tg";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const bot_token = String(body.bot_token ?? "").trim();
    const channel_username = String(body.channel_username ?? "").trim();
    const niche = String(body.niche ?? "").trim();
    const rawFreq = Number(body.posts_per_day);
    const posts_per_day = [1, 2, 3].includes(rawFreq)
      ? (rawFreq as PostsPerDay)
      : 1;

    if (!bot_token || !channel_username || !niche) {
      return NextResponse.json(
        { error: "Заполните токен бота, username канала и нишу" },
        { status: 400 }
      );
    }

    await getSupabase().from("smm_campaigns").update({ active: false }).eq("active", true);

    const { data: campaign, error } = await getSupabase()
      .from("smm_campaigns")
      .insert({
        bot_token,
        channel_username,
        niche,
        posts_per_day,
        active: true,
        updated_at: new Date().toISOString(),
      })
      .select("id, active, posts_per_day, channel_username, niche")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const baseUrl = process.env.TELEGRAM_WEBHOOK_BASE_URL || process.env.NEXT_PUBLIC_APP_URL;
    try {
      if (baseUrl) {
        const webhookUrl = `${baseUrl.replace(/\/$/, "")}/api/telegram-webhook`;
        await setWebhook(bot_token, webhookUrl);
      } else {
        await deleteWebhook(bot_token);
      }
    } catch {
      // не ломаем старт кампании при ошибке webhook
    }

    return NextResponse.json({ campaign });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка запуска" },
      { status: 500 }
    );
  }
}
