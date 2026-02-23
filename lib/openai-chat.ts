import { generateText } from "./ai";

const ANGLES = [
  "полезный совет или лайфхак",
  "неожиданный факт или статистика",
  "типичная ошибка и как её избежать",
  "вопрос к аудитории с пояснением",
  "короткая история или кейс из практики",
  "тренд или новость в нише",
  "мотивирующая мысль или цитата с комментарием",
  "сравнение двух подходов",
];

const POST_PROMPT = (niche: string, instructions: string, angle: string) =>
  `Сгенерируй один пост для Telegram-канала на тему: ${niche}.
Угол подачи: ${angle}.${instructions}

Стиль: живой, экспертный, без воды.
Длина: 150–300 символов.
Выдай только готовый текст поста, без кавычек и пояснений.`;

export async function generatePost(
  niche: string,
  managerInstructions?: string | null
): Promise<string> {
  const instructions = managerInstructions?.trim()
    ? `\nУчёт замечаний руководителя: ${managerInstructions.trim()}`
    : "";
  const angle = ANGLES[Math.floor(Math.random() * ANGLES.length)];
  return generateText(POST_PROMPT(niche, instructions, angle), {
    maxOutputTokens: 256,
  });
}
