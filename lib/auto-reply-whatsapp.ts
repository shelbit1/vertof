import { getSupabase } from "./supabase";
import { hasYandexConfig, generateText } from "./ai";

export async function sendWhatsAppAutoReply(
  fromJid: string,
  fromName: string | null,
  clientMessage: string
): Promise<void> {
  const { data: session } = await getSupabase()
    .from("whatsapp_session")
    .select("auto_reply_enabled, whatsapp_instructions")
    .eq("id", 1)
    .single();

  if (!session?.auto_reply_enabled) return;
  if (!hasYandexConfig()) return;

  const instructions = session.whatsapp_instructions?.trim()
    ? ` Учитывай: ${session.whatsapp_instructions.trim()}.`
    : "";
  const name = fromName ? ` (клиент: ${fromName})` : "";

  const prompt = `Ты отвечаешь клиенту в WhatsApp от имени компании.${instructions}

Сообщение клиента${name}: ${clientMessage}

Ответь кратко, по-человечески, 1–3 предложения. Только текст ответа, без кавычек.`;

  const text = await generateText(prompt, { maxOutputTokens: 300 });
  if (!text?.trim()) return;

  await getSupabase()
    .from("whatsapp_outbox")
    .insert({ to_jid: fromJid, text: text.trim() });
}
