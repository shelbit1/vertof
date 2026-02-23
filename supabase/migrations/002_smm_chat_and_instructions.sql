-- Замечания руководителя (учитываются при генерации постов)
alter table smm_campaigns add column if not exists manager_instructions text;

-- Расширяем частоту: 1–24 постов в день
alter table smm_campaigns drop constraint if exists smm_campaigns_posts_per_day_check;
alter table smm_campaigns add constraint smm_campaigns_posts_per_day_check check (posts_per_day between 1 and 24);

-- 5 раз в неделю и т.п. (если задано — приоритет над posts_per_day)
alter table smm_campaigns add column if not exists posts_per_week int check (posts_per_week is null or (posts_per_week >= 1 and posts_per_week <= 7));

-- История чата с СММщиком
create table if not exists smm_chat_messages (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references smm_campaigns(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists smm_chat_messages_campaign on smm_chat_messages(campaign_id, created_at desc);
