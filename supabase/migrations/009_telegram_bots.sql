-- Telegram-боты для общения с клиентами (отдельно от SMM-кампаний)
create table if not exists telegram_bots (
  id uuid primary key default gen_random_uuid(),
  bot_token text not null unique,
  bot_username text not null,
  bot_name text not null,
  created_at timestamptz not null default now()
);

-- Связь client_messages с ботом (опционально, для фильтрации по боту)
alter table client_messages
  add column if not exists bot_id uuid references telegram_bots(id) on delete set null;

-- campaign_id становится необязательным: клиентский бот не привязан к кампании
alter table client_messages
  alter column campaign_id drop not null;
