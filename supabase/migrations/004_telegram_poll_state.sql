-- Для опроса getUpdates (когда webhook не используется)
create table if not exists telegram_poll_state (
  campaign_id uuid primary key references smm_campaigns(id) on delete cascade,
  last_update_id bigint not null default 0
);
