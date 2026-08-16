-- ── Rendez-vous (SCHEMA.md §7) ─────────────────────────────────────────────

create type appointment_status as enum (
  'pending', 'confirmed', 'arrived', 'in_progress',
  'completed', 'no_show', 'cancelled'
);

create type booking_source as enum (
  'online', 'phone', 'walk_in', 'instagram', 'facebook', 'staff'
);

-- Réservation de groupe (la mariée + ses amies) : plusieurs appointments reliés.
-- Une personne = un appointment ; le groupe ne porte pas de « participants ».
create table appointment_groups (
  id                  uuid primary key default gen_random_uuid(),
  label               text,
  organizer_client_id uuid references clients(id) on delete set null,
  package_id          uuid references packages(id) on delete set null,
  note                text,
  created_by          uuid references profiles(id),
  created_at          timestamptz not null default now()
);

create table appointments (
  id                  uuid primary key default gen_random_uuid(),
  client_id           uuid not null references clients(id) on delete restrict,
  group_id            uuid references appointment_groups(id) on delete set null,
  package_id          uuid references packages(id) on delete set null,
  status              appointment_status not null default 'pending',
  source              booking_source not null default 'online',

  -- bornes calculées sur l'ensemble des items (maintenues par trigger)
  starts_at           timestamptz not null,
  ends_at             timestamptz not null,

  client_note         text,
  internal_note       text,

  total_millimes      integer not null default 0,
  -- jeton du lien d'auto-gestion (hex : base64url absent d'encode() avant PG18).
  -- 24 octets = 48 caractères hex, sans caractère à échapper dans une URL.
  manage_token        text not null default encode(gen_random_bytes(24), 'hex'),

  cancelled_at        timestamptz,
  cancelled_by        text check (cancelled_by in ('client', 'salon')),
  cancellation_reason text,
  created_by          uuid references profiles(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (ends_at > starts_at)
);

create unique index appointments_manage_token_idx on appointments (manage_token);
create index appointments_starts_at_idx on appointments (starts_at);
create index appointments_client_idx on appointments (client_id, starts_at desc);
create index appointments_status_idx on appointments (status)
  where status in ('pending', 'confirmed', 'arrived', 'in_progress');
create index appointments_group_idx on appointments (group_id)
  where group_id is not null;

-- Une ligne par prestation. Un RDV simple = 1 item. Un forfait = N items.
create table appointment_items (
  id             uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references appointments(id) on delete cascade,
  service_id     uuid not null references services(id) on delete restrict,
  staff_id       uuid not null references staff(id) on delete restrict,
  resource_id    uuid references resources(id) on delete restrict,
  position       smallint not null default 0,
  starts_at      timestamptz not null,
  ends_at        timestamptz not null,
  price_millimes integer not null,
  created_at     timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index appointment_items_appointment_idx on appointment_items (appointment_id);
create index appointment_items_staff_idx on appointment_items (staff_id, starts_at);

create table appointment_status_history (
  id             uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references appointments(id) on delete cascade,
  from_status    appointment_status,
  to_status      appointment_status not null,
  changed_by     uuid references profiles(id),
  changed_at     timestamptz not null default now(),
  note           text
);

-- Blocages manuels posés depuis l'agenda (pause, réunion, ménage)
create table blocked_slots (
  id          uuid primary key default gen_random_uuid(),
  staff_id    uuid references staff(id) on delete cascade,
  resource_id uuid references resources(id) on delete cascade,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  reason      text,
  created_by  uuid references profiles(id),
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at),
  check (num_nonnulls(staff_id, resource_id) = 1)
);

create table waitlist_entries (
  id                  uuid primary key default gen_random_uuid(),
  client_id           uuid not null references clients(id) on delete cascade,
  service_id          uuid not null references services(id) on delete cascade,
  preferred_staff_id  uuid references staff(id) on delete set null,
  earliest_date       date not null,
  latest_date         date not null,
  preferred_weekdays  smallint[],
  preferred_time_from time,
  preferred_time_to   time,
  status              text not null default 'active'
                        check (status in ('active', 'notified', 'converted', 'expired', 'cancelled')),
  notified_at         timestamptz,
  created_at          timestamptz not null default now()
);

-- Photos avant/après (bucket privé). Référence appointments, d'où sa place ici.
create table client_photos (
  id             uuid primary key default gen_random_uuid(),
  client_id      uuid not null references clients(id) on delete cascade,
  appointment_id uuid references appointments(id) on delete set null,
  storage_path   text not null,
  kind           text not null check (kind in ('before', 'after', 'reference')),
  caption        text,
  created_by     uuid references profiles(id),
  created_at     timestamptz not null default now()
);
