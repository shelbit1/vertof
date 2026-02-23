-- Виджеты «Чат с сайтом» — у каждого уникальный ключ для скрипта
create table if not exists website_chat_widgets (
  id uuid primary key default gen_random_uuid(),
  widget_key text not null unique,
  name text,
  created_at timestamptz not null default now()
);

-- Сообщения чата с сайта (входящие от посетителя и исходящие от оператора)
create table if not exists website_chat_messages (
  id uuid primary key default gen_random_uuid(),
  widget_id uuid not null references website_chat_widgets(id) on delete cascade,
  visitor_id text not null,
  visitor_name text,
  text text not null,
  direction text not null default 'in' check (direction in ('in', 'out')),
  created_at timestamptz not null default now()
);

create index if not exists website_chat_messages_widget_visitor on website_chat_messages(widget_id, visitor_id);
create index if not exists website_chat_messages_created on website_chat_messages(created_at desc);

comment on table website_chat_widgets is 'Виджеты чата для встраивания на сайт клиента (уникальный скрипт на каждый)';
comment on table website_chat_messages is 'Сообщения в чатах с сайта';
