import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const chatId = searchParams.get("chat_id");

    let query = getSupabase()
      .from("client_messages")
      .select("id, telegram_chat_id, telegram_user_id, username, first_name, last_name, text, created_at, direction")
      .order("created_at", { ascending: chatId ? true : false })
      .limit(chatId ? 200 : 100);

    if (chatId) {
      query = query.eq("telegram_chat_id", Number(chatId));
    }

    const { data } = await query;
    return NextResponse.json({ messages: data ?? [] });
  } catch {
    return NextResponse.json({ messages: [] });
  }
}
