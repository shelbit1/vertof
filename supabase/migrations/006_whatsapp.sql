-- Сессия WhatsApp (QR и статус)
create table if not exists whatsapp_session (
  id int primary key default 1 check (id = 1),
  qr text,
  status text not null default 'disconnected' check (status in ('disconnected', 'qr', 'connected')),
  updated_at timestamptz not null default now()
);
insert into whatsapp_session (id, status) values (1, 'disconnected') on conflict (id) do nothing;

-- Входящие сообщения WhatsApp
create table if not exists whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  from_jid text not null,
  from_name text,
  text text not null,
  created_at timestamptz not null default now()
);
create index if not exists whatsapp_messages_created on whatsapp_messages(created_at desc);

-- Исходящие (очередь на отправку)
create table if not exists whatsapp_outbox (
  id uuid primary key default gen_random_uuid(),
  to_jid text not null,
  text text not null,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index if not exists whatsapp_outbox_unsent on whatsapp_outbox(created_at) where sent_at is null;
