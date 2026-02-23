import { NextResponse } from "next/server";
import { runPostNow } from "@/lib/smm-cron";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const campaignId = (body.campaign_id as string)?.trim() || undefined;
    const result = await runPostNow(campaignId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error ?? "Ошибка публикации" },
        { status: 400 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Ошибка";
    const isConfigError =
      typeof msg === "string" &&
      (msg.includes("YANDEX_GPT_API_KEY") || msg.includes("YANDEX_FOLDER_ID"));
    return NextResponse.json(
      {
        error: isConfigError
          ? "Настройте Yandex GPT: добавьте YANDEX_GPT_API_KEY и YANDEX_FOLDER_ID в переменные окружения сервера (.env или панель хостинга)."
          : msg,
      },
      { status: 500 }
    );
  }
}
