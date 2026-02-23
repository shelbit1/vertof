-- Кампании СММ ТГ: одна активная на «пользователя» (без авторизации — одна глобальная)
create table if not exists smm_campaigns (
  id uuid primary key default gen_random_uuid(),
  bot_token text not null,
  channel_username text not null,
  niche text not null,
  posts_per_day int not null check (posts_per_day between 1 and 3),
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Лог опубликованных постов
create table if not exists smm_posts (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references smm_campaigns(id) on delete cascade,
  content text not null,
  published_at timestamptz not null default now()
);

create index if not exists smm_campaigns_active on smm_campaigns(active) where active = true;
create index if not exists smm_posts_campaign_published on smm_posts(campaign_id, published_at desc);

comment on table smm_campaigns is 'Настройки кампании СММщик ТГ';
comment on table smm_posts is 'Опубликованные посты по кампании';
