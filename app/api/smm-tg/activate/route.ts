import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { setWebhook } from "@/lib/telegram";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const campaignId = String(body.campaign_id ?? "").trim();
    if (!campaignId) {
      return NextResponse.json(
        { error: "Укажите campaign_id" },
        { status: 400 }
      );
    }

    const supabase = getSupabase();
    await supabase.from("smm_campaigns").update({ active: false }).eq("active", true);

    const { data: campaign, error } = await supabase
      .from("smm_campaigns")
      .update({ active: true, updated_at: new Date().toISOString() })
      .eq("id", campaignId)
      .select("id, bot_token")
      .single();

    if (error || !campaign) {
      return NextResponse.json(
        { error: error?.message ?? "Кампания не найдена" },
        { status: 400 }
      );
    }

    const baseUrl = process.env.TELEGRAM_WEBHOOK_BASE_URL || process.env.NEXT_PUBLIC_APP_URL;
    if (baseUrl && campaign.bot_token) {
      try {
        const webhookUrl = `${baseUrl.replace(/\/$/, "")}/api/telegram-webhook`;
        await setWebhook(campaign.bot_token, webhookUrl);
      } catch {
        // не ломаем активацию при ошибке webhook
      }
    }

    return NextResponse.json({ ok: true, campaign: { id: campaign.id } });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 500 }
    );
  }
}
