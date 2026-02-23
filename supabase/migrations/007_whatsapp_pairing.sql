-- Запрос кода привязки (альтернатива QR)
create table if not exists whatsapp_pairing_request (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  code text,
  created_at timestamptz not null default now()
);
create index if not exists whatsapp_pairing_request_pending on whatsapp_pairing_request(created_at) where code is null;
