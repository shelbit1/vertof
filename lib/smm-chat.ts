import { getSupabase } from "./supabase";
import { chat, type ChatMessage } from "./ai";

export interface ChatContext {
  campaignId: string;
  channelUsername: string;
  niche: string;
  postsPerDay: number;
  postsPerWeek: number | null;
  managerInstructions: string | null;
}

export async function chatWithSmm(
  context: ChatContext,
  userMessage: string,
  history: { role: "user" | "assistant"; content: string }[]
): Promise<{
  reply: string;
  scheduleUpdate?: { posts_per_day?: number; posts_per_week?: number };
  instructionsUpdate?: string;
  publishContent?: string;
}> {
  const scheduleDesc =
    context.postsPerWeek != null
      ? `${context.postsPerWeek} постов в неделю`
      : `${context.postsPerDay} пост(ов) в день`;

  const systemContent = `Ты — СММщик, помощник по ведению Telegram-канала. Руководитель общается с тобой в чате.

Текущие настройки кампании:
- Канал: @${context.channelUsername}
- Ниша: ${context.niche}
- Расписание: ${scheduleDesc}
${context.managerInstructions ? `- Сохранённые указания по постам: ${context.managerInstructions}` : ""}

Отвечай кратко и по делу. Можешь подсказать, как изменить расписание или указания по постам в настройках кампании; публикацию постов в канал можно запустить через интерфейс.`;

  const messages: ChatMessage[] = [
    { role: "system", text: systemContent },
    ...history.slice(-20).map((m) => ({
      role: m.role as "user" | "assistant",
      text: m.content,
    })),
    { role: "user", text: userMessage },
  ];

  const reply = await chat(messages, { maxOutputTokens: 512 });
  return { reply };
}

export async function saveChatMessage(
  campaignId: string,
  role: "user" | "assistant",
  content: string
): Promise<void> {
  await getSupabase().from("smm_chat_messages").insert({
    campaign_id: campaignId,
    role,
    content,
  });
}

export async function applyScheduleUpdate(
  campaignId: string,
  update: { posts_per_day?: number; posts_per_week?: number }
): Promise<void> {
  const body: Record<string, number | null | string> = {
    updated_at: new Date().toISOString(),
  };
  if (update.posts_per_day !== undefined) body.posts_per_day = update.posts_per_day;
  if (update.posts_per_week !== undefined)
    body.posts_per_week = update.posts_per_week;
  await getSupabase().from("smm_campaigns").update(body).eq("id", campaignId);
}

export async function applyInstructionsUpdate(
  campaignId: string,
  instructions: string
): Promise<void> {
  await getSupabase()
    .from("smm_campaigns")
    .update({
      manager_instructions: instructions,
      updated_at: new Date().toISOString(),
    })
    .eq("id", campaignId);
}

export async function publishPostFromChat(
  campaignId: string,
  content: string
): Promise<{ ok: boolean; error?: string }> {
  const { data: campaign, error: campError } = await getSupabase()
    .from("smm_campaigns")
    .select("bot_token, channel_username")
    .eq("id", campaignId)
    .single();

  if (campError || !campaign?.bot_token) {
    return { ok: false, error: "Кампания не найдена или нет токена бота" };
  }

  try {
    const { sendToChannel } = await import("./telegram");
    await sendToChannel(campaign.bot_token, campaign.channel_username, content);
    await getSupabase().from("smm_posts").insert({
      campaign_id: campaignId,
      content,
    });
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: msg };
  }
}
