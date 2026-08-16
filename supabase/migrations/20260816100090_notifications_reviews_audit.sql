-- ── Notifications (SCHEMA.md §9) ───────────────────────────────────────────

create type notification_channel as enum ('whatsapp_api', 'whatsapp_link', 'email', 'sms');
create type notification_status as enum (
  'queued', 'sending', 'sent', 'failed', 'cancelled', 'manual_pending'
);

create table notification_templates (
  id                     uuid primary key default gen_random_uuid(),
  key                    text not null unique,
  channel                notification_channel not null,
  provider_template_name text,
  body                   text not null,
  variables              text[] not null default '{}',
  is_active              boolean not null default true,
  updated_at             timestamptz not null default now()
);

create table notifications (
  id                  uuid primary key default gen_random_uuid(),
  template_key        text not null,
  channel             notification_channel not null,
  client_id           uuid references clients(id) on delete cascade,
  appointment_id      uuid references appointments(id) on delete cascade,
  to_phone            text not null,
  payload             jsonb not null default '{}',
  rendered_body       text,
  status              notification_status not null default 'queued',
  scheduled_for       timestamptz not null default now(),
  sent_at             timestamptz,
  attempts            smallint not null default 0,
  last_error          text,
  provider_message_id text,
  created_at          timestamptz not null default now()
);

create index notifications_due_idx on notifications (scheduled_for)
  where status = 'queued';

create trigger notification_templates_set_updated_at before update on notification_templates
  for each row execute function set_updated_at();

-- ── Avis et audit (SCHEMA.md §10) ──────────────────────────────────────────

create table reviews (
  id             uuid primary key default gen_random_uuid(),
  client_id      uuid not null references clients(id) on delete cascade,
  appointment_id uuid references appointments(id) on delete set null,
  rating         smallint not null check (rating between 1 and 5),
  comment        text,
  is_published   boolean not null default false,
  created_at     timestamptz not null default now()
);

create table audit_log (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid references profiles(id),
  action     text not null,
  entity     text not null,
  entity_id  uuid,
  before     jsonb,
  after      jsonb,
  created_at timestamptz not null default now()
);
