import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const campaignId = searchParams.get("campaign_id")?.trim() || null;

    let q = getSupabase()
      .from("smm_campaigns")
      .select("id, channel_username, niche, posts_per_day, posts_per_week, manager_instructions, active, updated_at")
      .order("updated_at", { ascending: false })
      .limit(1);
    if (campaignId) {
      q = q.eq("id", campaignId);
    }
    const { data: campaign, error: campError } = await q.maybeSingle();

    if (campError) {
      return NextResponse.json({ error: campError.message }, { status: 500 });
    }

    let posts: { id: string; content: string; published_at: string }[] = [];
    if (campaign?.id) {
      const { data: postsData } = await getSupabase()
        .from("smm_posts")
        .select("id, content, published_at")
        .eq("campaign_id", campaign.id)
        .order("published_at", { ascending: false })
        .limit(50);
      posts = postsData ?? [];
    }

    return NextResponse.json({
      campaign: campaign
        ? {
            id: campaign.id,
            channel_username: campaign.channel_username,
            niche: campaign.niche,
            posts_per_day: campaign.posts_per_day,
            posts_per_week: campaign.posts_per_week ?? null,
            manager_instructions: campaign.manager_instructions ?? null,
            active: campaign.active,
            updated_at: campaign.updated_at,
          }
        : null,
      posts,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 500 }
    );
  }
}
