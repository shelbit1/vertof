import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const campaignId = (body.campaign_id as string)?.trim() || null;

    const supabase = getSupabase();
    if (campaignId) {
      const { error } = await supabase
        .from("smm_campaigns")
        .update({ active: false, updated_at: new Date().toISOString() })
        .eq("id", campaignId);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    } else {
      const { error } = await supabase
        .from("smm_campaigns")
        .update({ active: false, updated_at: new Date().toISOString() })
        .eq("active", true);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка остановки" },
      { status: 500 }
    );
  }
}
