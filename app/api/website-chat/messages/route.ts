import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

/** GET: список сообщений. Без параметров — все последние по диалогам (для оператора). С widget_key+visitor_id — сообщения одного диалога. */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const widgetKey = searchParams.get("widget_key");
    const visitorId = searchParams.get("visitor_id");

    const db = getSupabase();

    if (widgetKey && visitorId) {
      const { data: widget } = await db
        .from("website_chat_widgets")
        .select("id")
        .eq("widget_key", widgetKey)
        .maybeSingle();
      if (!widget) return NextResponse.json({ messages: [] });

      const { data, error } = await db
        .from("website_chat_messages")
        .select("id, visitor_id, visitor_name, text, direction, created_at")
        .eq("widget_id", widget.id)
        .eq("visitor_id", visitorId)
        .order("created_at", { ascending: true })
        .limit(200);
      if (error) return NextResponse.json({ messages: [] });
      return NextResponse.json({ messages: data ?? [] });
    }

    if (!widgetKey && !visitorId) {
      const { data: rows, error } = await db
        .from("website_chat_messages")
        .select("id, widget_id, visitor_id, visitor_name, text, direction, created_at")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) return NextResponse.json({ messages: [] });

      const byDialog = new Map<string, (typeof rows)[0] & { widget_key?: string }>();
      for (const m of rows ?? []) {
        const key = `${m.widget_id}:${m.visitor_id}`;
        if (!byDialog.has(key)) byDialog.set(key, m);
      }
      const list = Array.from(byDialog.values());
      const widgetIds = [...new Set(list.map((m) => m.widget_id))];
      const { data: widgets } = await db
        .from("website_chat_widgets")
        .select("id, widget_key")
        .in("id", widgetIds);
      const keyByWidgetId = new Map((widgets ?? []).map((w) => [w.id, w.widget_key]));
      const withKey = list.map((m) => ({ ...m, widget_key: keyByWidgetId.get(m.widget_id) ?? "" }));
      return NextResponse.json({ messages: withKey });
    }

    return NextResponse.json({ messages: [] });
  } catch {
    return NextResponse.json({ messages: [] });
  }
}

/** POST: отправить сообщение от посетителя (из виджета). */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const widgetKey = body.widget_key;
    const visitorId = body.visitor_id;
    const visitorName = typeof body.visitor_name === "string" ? body.visitor_name.trim() || null : null;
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
      visitor_name: visitorName,
      text,
      direction: "in",
    });
    if (error) return NextResponse.json({ error: "Ошибка сохранения" }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
