import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import {
  chatWithSmm,
  saveChatMessage,
  applyScheduleUpdate,
  applyInstructionsUpdate,
  publishPostFromChat,
} from "@/lib/smm-chat";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const campaignIdParam = searchParams.get("campaign_id")?.trim() || null;

    let q = getSupabase()
      .from("smm_campaigns")
      .select("id")
      .order("updated_at", { ascending: false })
      .limit(1);
    if (campaignIdParam) {
      q = q.eq("id", campaignIdParam);
    } else {
      q = q.limit(1);
    }
    const { data: campaign } = await q.maybeSingle();

    if (!campaign?.id) {
      return NextResponse.json({ messages: [] });
    }

    const { data: messages } = await getSupabase()
      .from("smm_chat_messages")
      .select("id, role, content, created_at")
      .eq("campaign_id", campaign.id)
      .order("created_at", { ascending: true });

    return NextResponse.json({
      messages: (messages ?? []).map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        created_at: m.created_at,
      })),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const message = String(body.message ?? "").trim();
    const campaignIdParam = (body.campaign_id as string)?.trim() || null;
    if (!message) {
      return NextResponse.json(
        { error: "Напишите сообщение" },
        { status: 400 }
      );
    }

    let q = getSupabase()
      .from("smm_campaigns")
      .select("id, channel_username, niche, posts_per_day, posts_per_week, manager_instructions")
      .limit(1);
    if (campaignIdParam) {
      q = q.eq("id", campaignIdParam);
    } else {
      q = q.order("updated_at", { ascending: false });
    }
    const { data: campaign, error: campError } = await q.maybeSingle();

    if (campError || !campaign) {
      return NextResponse.json(
        { error: "Нет кампании. Сначала запустите СММщика." },
        { status: 400 }
      );
    }

    const { data: historyRows } = await getSupabase()
      .from("smm_chat_messages")
      .select("role, content")
      .eq("campaign_id", campaign.id)
      .order("created_at", { ascending: true });

    const history = (historyRows ?? []).map((r) => ({
      role: r.role as "user" | "assistant",
      content: r.content,
    }));

    let { reply, scheduleUpdate, instructionsUpdate, publishContent } = await chatWithSmm(
      {
        campaignId: campaign.id,
        channelUsername: campaign.channel_username,
        niche: campaign.niche,
        postsPerDay: Number(campaign.posts_per_day) || 1,
        postsPerWeek: campaign.posts_per_week != null ? Number(campaign.posts_per_week) : null,
        managerInstructions: campaign.manager_instructions ?? null,
      },
      message,
      history
    );

    if (publishContent) {
      const pub = await publishPostFromChat(campaign.id, publishContent);
      if (pub.ok) {
        reply = reply.trim() + "\n\n✅ Пост опубликован в канал.";
      } else {
        reply = reply.trim() + "\n\n❌ Не удалось опубликовать: " + (pub.error ?? "ошибка");
      }
    }

    await saveChatMessage(campaign.id, "user", message);
    await saveChatMessage(campaign.id, "assistant", reply);

    if (scheduleUpdate && Object.keys(scheduleUpdate).length > 0) {
      await applyScheduleUpdate(campaign.id, scheduleUpdate);
    }
    if (instructionsUpdate !== undefined) {
      await applyInstructionsUpdate(campaign.id, instructionsUpdate);
    }

    return NextResponse.json({
      reply,
      scheduleUpdated: scheduleUpdate && Object.keys(scheduleUpdate).length > 0 ? scheduleUpdate : undefined,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 500 }
    );
  }
}
