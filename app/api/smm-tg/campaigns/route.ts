import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function GET() {
  try {
    const { data: campaigns, error } = await getSupabase()
      .from("smm_campaigns")
      .select("id, channel_username, niche, posts_per_day, posts_per_week, manager_instructions, active, updated_at")
      .order("updated_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      campaigns: (campaigns ?? []).map((c) => ({
        id: c.id,
        channel_username: c.channel_username,
        niche: c.niche,
        posts_per_day: c.posts_per_day,
        posts_per_week: c.posts_per_week ?? null,
        manager_instructions: c.manager_instructions ?? null,
        active: c.active,
        updated_at: c.updated_at,
      })),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 500 }
    );
  }
}
