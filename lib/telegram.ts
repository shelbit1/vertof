const TELEGRAM_API = "https://api.telegram.org/bot";

export async function sendToChannel(
  botToken: string,
  channelUsername: string,
  text: string
): Promise<void> {
  const channel = channelUsername.startsWith("@")
    ? channelUsername
    : `@${channelUsername}`;
  const url = `${TELEGRAM_API}${botToken}/sendMessage`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: channel,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Telegram API: ${res.status} ${err}`);
  }
}

export async function sendToChat(
  botToken: string,
  chatId: number,
  text: string
): Promise<void> {
  const url = `${TELEGRAM_API}${botToken}/sendMessage`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Telegram API: ${res.status} ${err}`);
  }
}

export async function setWebhook(
  botToken: string,
  webhookUrl: string,
  secretToken?: string
): Promise<void> {
  const url = `${TELEGRAM_API}${botToken}/setWebhook`;
  const payload: Record<string, string> = { url: webhookUrl };
  if (secretToken) payload.secret_token = secretToken;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`setWebhook: ${res.status} ${err}`);
  }
}

export async function deleteWebhook(botToken: string): Promise<void> {
  const url = `${TELEGRAM_API}${botToken}/deleteWebhook`;
  const res = await fetch(url, { method: "POST" });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`deleteWebhook: ${res.status} ${err}`);
  }
}

export interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    from?: {
      id: number;
      is_bot?: boolean;
      first_name?: string;
      last_name?: string;
      username?: string;
    };
    chat: { id: number; type: string };
    text?: string;
    date: number;
  };
}

export async function getUpdates(
  botToken: string,
  offset?: number
): Promise<TelegramUpdate[]> {
  const url = `${TELEGRAM_API}${botToken}/getUpdates`;
  const res = await fetch(
    `${url}?offset=${offset ?? 0}&timeout=0`
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`getUpdates: ${res.status} ${err}`);
  }
  const data = (await res.json()) as { ok: boolean; result?: TelegramUpdate[] };
  return data.result ?? [];
}
