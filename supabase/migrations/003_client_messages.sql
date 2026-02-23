-- Сообщения от клиентов в боте (приходят по webhook)
create table if not exists client_messages (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references smm_campaigns(id) on delete cascade,
  telegram_chat_id bigint not null,
  telegram_user_id bigint not null,
  username text,
  first_name text,
  last_name text,
  text text not null,
  created_at timestamptz not null default now()
);

create index if not exists client_messages_campaign_created on client_messages(campaign_id, created_at desc);

comment on table client_messages is 'Сообщения от пользователей в Telegram-боте (для раздела Чат с клиентами)';
