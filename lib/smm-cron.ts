import { getSupabase } from "./supabase";
import { generatePost } from "./openai-chat";
import { sendToChannel } from "./telegram";

const HOURS_PER_DAY = 24;

export async function runScheduledPosts(): Promise<{ ok: number; errors: string[] }> {
  const errors: string[] = [];
  let ok = 0;

  const { data: campaigns, error: listError } = await getSupabase()
    .from("smm_campaigns")
    .select("id, bot_token, channel_username, niche, posts_per_day, posts_per_week, manager_instructions")
    .eq("active", true);

  if (listError) {
    errors.push(`list campaigns: ${listError.message}`);
    return { ok: 0, errors };
  }

  if (!campaigns?.length) {
    return { ok: 0, errors: [] };
  }

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setUTCHours(0, 0, 0, 0);

  for (const c of campaigns) {
    const postsPerWeek = c.posts_per_week != null ? Math.min(7, Math.max(1, Number(c.posts_per_week))) : null;
    const postsPerDay = postsPerWeek == null ? Math.min(24, Math.max(1, Number(c.posts_per_day) || 1)) : null;

    const limit = postsPerWeek ?? postsPerDay!;
    const periodStart = postsPerWeek != null ? (() => {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - 7);
      return d;
    })() : todayStart;
    const { count: countInPeriod } = await getSupabase()
      .from("smm_posts")
      .select("id", { count: "exact", head: true })
      .eq("campaign_id", c.id)
      .gte("published_at", periodStart.toISOString());

    if (countInPeriod !== null && countInPeriod >= limit) {
      continue;
    }

    const intervalHours = postsPerWeek != null
      ? (7 * HOURS_PER_DAY) / postsPerWeek
      : HOURS_PER_DAY / postsPerDay!;

    const { data: lastPost } = await getSupabase()
      .from("smm_posts")
      .select("published_at")
      .eq("campaign_id", c.id)
      .order("published_at", { ascending: false })
      .limit(1)
      .single();

    if (lastPost?.published_at) {
      const last = new Date(lastPost.published_at).getTime();
      const elapsedHours = (now.getTime() - last) / (1000 * 60 * 60);
      if (elapsedHours < intervalHours * 0.9) {
        continue;
      }
    }

    try {
      const text = await generatePost(c.niche, c.manager_instructions);
      await sendToChannel(c.bot_token, c.channel_username, text);
      await getSupabase().from("smm_posts").insert({
        campaign_id: c.id,
        content: text,
      });
      ok++;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      errors.push(`campaign ${c.id}: ${msg}`);
    }
  }

  return { ok, errors };
}

/** Один пост сейчас для кампании (по id или активной). */
export async function runPostNow(campaignId?: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  let q = supabase
    .from("smm_campaigns")
    .select("id, bot_token, channel_username, niche, manager_instructions")
    .limit(1);
  if (campaignId) {
    q = q.eq("id", campaignId);
  } else {
    q = q.eq("active", true);
  }
  const { data: campaigns, error: listError } = await q;

  if (listError) {
    return { ok: false, error: listError.message };
  }
  const c = campaigns?.[0];
  if (!c) {
    return { ok: false, error: campaignId ? "Кампания не найдена" : "Нет активной кампании" };
  }

  try {
    const text = await generatePost(c.niche, (c as { manager_instructions?: string | null }).manager_instructions);
    await sendToChannel(c.bot_token, c.channel_username, text);
    await getSupabase().from("smm_posts").insert({
      campaign_id: c.id,
      content: text,
    });
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: msg };
  }
}
