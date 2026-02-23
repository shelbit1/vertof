-- Направление сообщений: 'in' = входящее, 'out' = исходящее
alter table whatsapp_messages
  add column if not exists direction text not null default 'in'
  check (direction in ('in', 'out'));

-- Для Telegram: направление сообщений клиентов/операторов
alter table client_messages
  add column if not exists direction text not null default 'in'
  check (direction in ('in', 'out'));
