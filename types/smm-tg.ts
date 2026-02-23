export type PostsPerDay = 1 | 2 | 3;

export interface SmmCampaign {
  id: string;
  bot_token: string;
  channel_username: string;
  niche: string;
  posts_per_day: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SmmPost {
  id: string;
  campaign_id: string;
  content: string;
  published_at: string;
}

export interface SmmFormData {
  bot_token: string;
  channel_username: string;
  niche: string;
  posts_per_day: PostsPerDay;
}
