import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function POST(req: Request) {
  try {
    const { jid, text } = await req.json();
    if (!jid || !text?.trim()) {
      return NextResponse.json({ error: "jid и text обязательны" }, { status: 400 });
    }

    const db = getSupabase();

    // Ставим в очередь для воркера
    const { error } = await db.from("whatsapp_outbox").insert({ to_jid: jid, text: text.trim() });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Сохраняем как исходящее — нефатально (требует миграции 010)
    void Promise.resolve(
      db.from("whatsapp_messages").insert({
        from_jid: jid,
        from_name: null,
        text: text.trim(),
        direction: "out",
      })
    ).catch(() => {});

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка отправки" },
      { status: 500 }
    );
  }
}
