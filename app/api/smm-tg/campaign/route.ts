import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const campaignId = searchParams.get("campaign_id")?.trim();
    if (!campaignId) {
      return NextResponse.json({ error: "campaign_id обязателен" }, { status: 400 });
    }
    const db = getSupabase();
    await db.from("smm_chat_messages").delete().eq("campaign_id", campaignId);
    await db.from("smm_posts").delete().eq("campaign_id", campaignId);
    await db.from("smm_campaigns").delete().eq("id", campaignId);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка удаления" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const manager_instructions =
      body.manager_instructions !== undefined
        ? String(body.manager_instructions)
        : undefined;

    const { data: campaign } = await getSupabase()
      .from("smm_campaigns")
      .select("id")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!campaign?.id) {
      return NextResponse.json(
        { error: "Нет кампании" },
        { status: 400 }
      );
    }

    const update: Record<string, string> = { updated_at: new Date().toISOString() };
    if (manager_instructions !== undefined) {
      update.manager_instructions = manager_instructions;
    }

    await getSupabase().from("smm_campaigns").update(update).eq("id", campaign.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 500 }
    );
  }
}
