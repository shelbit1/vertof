alter table whatsapp_session add column if not exists auto_reply_enabled boolean not null default false;
alter table whatsapp_session add column if not exists whatsapp_instructions text;
