import { getSupabase } from "./supabase";
import { sendToChat } from "./telegram";
import { hasYandexConfig, generateText } from "./ai";

export async function sendAutoReply(
  campaignId: string,
  chatId: number,
  clientMessage: string,
  clientName?: string
): Promise<void> {
  const { data: campaign } = await getSupabase()
    .from("smm_campaigns")
    .select("bot_token, niche, manager_instructions")
    .eq("id", campaignId)
    .single();

  if (!campaign?.bot_token) return;
  if (!hasYandexConfig()) return;

  const instructions = campaign.manager_instructions?.trim()
    ? ` Учитывай: ${campaign.manager_instructions.trim()}.`
    : "";
  const name = clientName ? ` (клиент: ${clientName})` : "";

  const prompt = `Ты отвечаешь клиенту в Telegram от имени компании. Ниша: ${campaign.niche}.${instructions}

Сообщение клиента${name}: ${clientMessage}

Ответь кратко, по-человечески, 1–3 предложения. Только текст ответа, без кавычек.`;

  const text = await generateText(prompt, { maxOutputTokens: 300 });
  if (!text?.trim()) return;

  await sendToChat(campaign.bot_token, chatId, text.trim());
}
