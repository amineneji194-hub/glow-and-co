-- ── Paramètres et identité (SCHEMA.md §2) ──────────────────────────────────

-- Table singleton : une seule ligne, id = 1
create table salon_settings (
  id                        smallint primary key default 1 check (id = 1),
  name                      text not null default 'Glow & Co',
  phone                     text not null default '+21629340101',
  address                   text not null default 'Boumhal Bel Air, Hammam-Lif, Ben Arous',
  timezone                  text not null default 'Africa/Tunis',
  currency                  text not null default 'TND',
  instagram_url             text,
  facebook_url              text,
  google_maps_url           text,
  min_lead_time_minutes     integer not null default 120,
  max_advance_days          integer not null default 60,
  cancellation_window_hours integer not null default 24,
  slot_granularity_minutes  integer not null default 15,
  reminder_hours_before     integer not null default 24,
  no_show_threshold         integer not null default 2,
  online_booking_enabled    boolean not null default true,
  updated_at                timestamptz not null default now()
);

-- Horaires d'ouverture du salon (0 = dimanche … 6 = samedi)
create table opening_hours (
  id          uuid primary key default gen_random_uuid(),
  weekday     smallint not null check (weekday between 0 and 6),
  opens_at    time not null,
  closes_at   time not null,
  is_closed   boolean not null default false,
  check (is_closed or closes_at > opens_at)
);

-- Fermetures exceptionnelles : fériés, congés annuels, Aïd
create table closures (
  id          uuid primary key default gen_random_uuid(),
  starts_on   date not null,
  ends_on     date not null,
  reason      text,
  check (ends_on >= starts_on)
);

-- ── Utilisateurs et équipe (SCHEMA.md §3) ──────────────────────────────────

create type user_role as enum ('staff', 'manager', 'owner');

-- Étend auth.users de Supabase
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  role        user_role not null default 'staff',
  full_name   text not null,
  phone       text,
  avatar_url  text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table staff (
  id                  uuid primary key default gen_random_uuid(),
  profile_id          uuid unique references profiles(id) on delete set null,
  display_name        text not null,
  title               text,
  bio                 text,
  photo_url           text,
  color               text not null default '#8FA98B',
  commission_rate     numeric(5, 2) not null default 0,
  bookable_online     boolean not null default true,
  sort_order          integer not null default 0,
  is_active           boolean not null default true,
  deleted_at          timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table staff_schedules (
  id          uuid primary key default gen_random_uuid(),
  staff_id    uuid not null references staff(id) on delete cascade,
  weekday     smallint not null check (weekday between 0 and 6),
  starts_at   time not null,
  ends_at     time not null,
  valid_from  date not null default current_date,
  valid_until date,
  check (ends_at > starts_at)
);

-- Absences ponctuelles : congé, maladie, formation, pause déjeuner récurrente
create table staff_time_off (
  id          uuid primary key default gen_random_uuid(),
  staff_id    uuid not null references staff(id) on delete cascade,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  reason      text,
  created_by  uuid references profiles(id),
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at)
);

-- ── Ressources physiques (SCHEMA.md §4) ────────────────────────────────────

create table resource_types (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  slug        text not null unique,
  created_at  timestamptz not null default now()
);

create table resources (
  id                uuid primary key default gen_random_uuid(),
  resource_type_id  uuid not null references resource_types(id) on delete restrict,
  name              text not null,
  -- Capacité purement informative : l'exclusivité n'en est jamais dérivée. Un
  -- hammam à 4 places = 4 ressources filles, pas capacity = 4 (SCHEMA.md §4).
  capacity          smallint not null default 1,
  is_active         boolean not null default true,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
