const YANDEX_LLM_URL =
  "https://llm.api.cloud.yandex.net/foundationModels/v1/completion";

export function hasYandexConfig(): boolean {
  const apiKey = (
    process.env.YANDEX_GPT_API_KEY ?? process.env.YANDEX_API_KEY
  )?.trim();
  const folderId = process.env.YANDEX_FOLDER_ID?.trim();
  return !!apiKey && !!folderId;
}

const getConfig = () => {
  const apiKey = (
    process.env.YANDEX_GPT_API_KEY ?? process.env.YANDEX_API_KEY
  )?.trim();
  const folderId = process.env.YANDEX_FOLDER_ID?.trim();
  if (!apiKey) {
    throw new Error(
      "YANDEX_GPT_API_KEY or YANDEX_API_KEY must be set for Yandex GPT"
    );
  }
  if (!folderId) {
    throw new Error("YANDEX_FOLDER_ID must be set (ID каталога в Yandex Cloud)");
  }
  return { apiKey, folderId };
};

const DEFAULT_MODEL = "yandexgpt-lite";

export type YandexGptOptions = {
  model?: string;
  systemInstruction?: string;
  maxOutputTokens?: number;
  temperature?: number;
};

/**
 * Генерация текста через Yandex GPT.
 */
export async function generateText(
  prompt: string,
  options?: YandexGptOptions
): Promise<string> {
  const { apiKey, folderId } = getConfig();
  const model =
    options?.model ?? process.env.YANDEX_GPT_MODEL ?? DEFAULT_MODEL;
  const modelUri = `gpt://${folderId}/${model}`;

  const messages: { role: string; text: string }[] = [];
  if (options?.systemInstruction?.trim()) {
    messages.push({ role: "system", text: options.systemInstruction.trim() });
  }
  messages.push({ role: "user", text: prompt });

  const envTemp = parseFloat(process.env.YANDEX_GPT_TEMPERATURE ?? "");
  const temperature = options?.temperature ?? (Number.isFinite(envTemp) ? envTemp : 0.8);

  const body = {
    modelUri,
    completionOptions: {
      stream: false,
      temperature,
      maxTokens: String(options?.maxOutputTokens ?? 2000),
    },
    messages,
  };

  const response = await fetch(YANDEX_LLM_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Api-Key ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(
      `Yandex GPT API error ${response.status}: ${errText || response.statusText}`
    );
  }

  const data = (await response.json()) as {
    result?: { alternatives?: { message?: { text?: string } }[] };
  };
  const text =
    data.result?.alternatives?.[0]?.message?.text?.trim() ?? "";
  if (!text) {
    throw new Error("Yandex GPT returned no text");
  }
  return text;
}

export type ChatMessage = { role: "system" | "user" | "assistant"; text: string };

/**
 * Диалог с Yandex GPT по списку сообщений (system + history + user).
 */
export async function chat(
  messages: ChatMessage[],
  options?: { maxOutputTokens?: number; temperature?: number; model?: string }
): Promise<string> {
  const { apiKey, folderId } = getConfig();
  const model =
    options?.model ?? process.env.YANDEX_GPT_MODEL ?? DEFAULT_MODEL;
  const modelUri = `gpt://${folderId}/${model}`;

  const envTemp2 = parseFloat(process.env.YANDEX_GPT_TEMPERATURE ?? "");
  const temperature2 = options?.temperature ?? (Number.isFinite(envTemp2) ? envTemp2 : 0.8);

  const body = {
    modelUri,
    completionOptions: {
      stream: false,
      temperature: temperature2,
      maxTokens: String(options?.maxOutputTokens ?? 2000),
    },
    messages: messages.map((m) => ({ role: m.role, text: m.text })),
  };

  const response = await fetch(YANDEX_LLM_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Api-Key ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(
      `Yandex GPT API error ${response.status}: ${errText || response.statusText}`
    );
  }

  const data = (await response.json()) as {
    result?: { alternatives?: { message?: { text?: string } }[] };
  };
  const text = data.result?.alternatives?.[0]?.message?.text?.trim() ?? "";
  if (!text) {
    throw new Error("Yandex GPT returned no text");
  }
  return text;
}
