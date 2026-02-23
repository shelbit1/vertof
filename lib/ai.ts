import {
  generateText as yandexGenerateText,
  chat as yandexChat,
  hasYandexConfig,
  type YandexGptOptions,
  type ChatMessage,
} from "./yandex-gpt";

export type GenerateTextOptions = YandexGptOptions;

export { hasYandexConfig, yandexChat as chat, type ChatMessage };

/**
 * Генерация текста через Yandex GPT.
 */
export async function generateText(
  prompt: string,
  options?: GenerateTextOptions
): Promise<string> {
  return yandexGenerateText(prompt, options);
}
