import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

/** POST: ответ оператора посетителю чата с сайта. */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const widgetKey = body.widget_key;
    const visitorId = body.visitor_id;
    const text = typeof body.text === "string" ? body.text.trim() : "";

    if (!widgetKey || !visitorId || !text) {
      return NextResponse.json({ error: "widget_key, visitor_id и text обязательны" }, { status: 400 });
    }

    const db = getSupabase();
    const { data: widget, error: we } = await db
      .from("website_chat_widgets")
      .select("id")
      .eq("widget_key", widgetKey)
      .single();
    if (we || !widget) return NextResponse.json({ error: "Виджет не найден" }, { status: 404 });

    const { error } = await db.from("website_chat_messages").insert({
      widget_id: widget.id,
      visitor_id: visitorId,
      text,
      direction: "out",
    });
    if (error) return NextResponse.json({ error: "Ошибка отправки" }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
