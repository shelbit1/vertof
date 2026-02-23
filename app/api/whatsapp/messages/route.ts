import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const jid = searchParams.get("jid");

    let query = getSupabase()
      .from("whatsapp_messages")
      .select("id, from_jid, from_name, text, created_at, direction")
      .order("created_at", { ascending: jid ? true : false })
      .limit(jid ? 200 : 100);

    if (jid) {
      query = query.eq("from_jid", jid);
    }

    const { data, error } = await query;
    if (error) return NextResponse.json({ messages: [] });
    return NextResponse.json({ messages: data ?? [] });
  } catch {
    return NextResponse.json({ messages: [] });
  }
}
