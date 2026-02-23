import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { randomBytes } from "crypto";

function generateWidgetKey(): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const bytes = randomBytes(10);
  let key = "";
  for (let i = 0; i < 10; i++) key += chars[bytes[i]! % chars.length];
  return key;
}

export async function GET() {
  try {
    const { data, error } = await getSupabase()
      .from("website_chat_widgets")
      .select("id, widget_key, name, created_at")
      .order("created_at", { ascending: false });
    if (error) return NextResponse.json({ widgets: [] });
    return NextResponse.json({ widgets: data ?? [] });
  } catch {
    return NextResponse.json({ widgets: [] });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = typeof body.name === "string" ? body.name.trim() || null : null;

    let key = generateWidgetKey();
    const db = getSupabase();
    for (let i = 0; i < 5; i++) {
      const { data: existing } = await db
        .from("website_chat_widgets")
        .select("id")
        .eq("widget_key", key)
        .maybeSingle();
      if (!existing) break;
      key = generateWidgetKey();
    }

    const { data, error } = await db
      .from("website_chat_widgets")
      .insert({ widget_key: key, name })
      .select("id, widget_key, name, created_at")
      .single();
    if (error) return NextResponse.json({ error: "Не удалось создать виджет" }, { status: 500 });
    return NextResponse.json({ widget: data });
  } catch {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
