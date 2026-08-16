-- ── Catalogue (SCHEMA.md §5) ───────────────────────────────────────────────

create table service_categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  description text,
  image_url   text,
  sort_order  integer not null default 0,
  is_active   boolean not null default true
);

create table services (
  id                        uuid primary key default gen_random_uuid(),
  category_id               uuid not null references service_categories(id) on delete restrict,
  name                      text not null,
  description               text,
  image_url                 text,

  duration_minutes          integer not null check (duration_minutes > 0),
  buffer_before_minutes     integer not null default 0 check (buffer_before_minutes >= 0),
  buffer_after_minutes      integer not null default 0 check (buffer_after_minutes >= 0),

  -- temps de pause : la praticienne est libre pendant cet intervalle
  gap_start_minutes         integer check (gap_start_minutes > 0),
  gap_duration_minutes      integer check (gap_duration_minutes > 0),

  price_millimes            integer not null check (price_millimes >= 0),
  price_is_from             boolean not null default false,

  required_resource_type_id uuid references resource_types(id) on delete restrict,
  -- la ressource reste-t-elle occupée pendant la pause ? (fauteuil : oui)
  resource_held_during_gap  boolean not null default true,

  bookable_online           boolean not null default true,
  requires_approval         boolean not null default false,
  followup_after_days       integer check (followup_after_days > 0),

  sort_order                integer not null default 0,
  is_active                 boolean not null default true,
  deleted_at                timestamptz,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),

  constraint gap_coherent check (
    (gap_start_minutes is null and gap_duration_minutes is null)
    or (
      gap_start_minutes is not null and gap_duration_minutes is not null
      and gap_start_minutes + gap_duration_minutes < duration_minutes
    )
  )
);

-- Qui sait faire quoi. Une prestation sans ligne ici n'est réservable par personne.
create table service_staff (
  service_id        uuid not null references services(id) on delete cascade,
  staff_id          uuid not null references staff(id) on delete cascade,
  duration_override integer check (duration_override > 0),
  price_override    integer check (price_override >= 0),
  primary key (service_id, staff_id)
);

-- Forfaits : suite ordonnée de prestations
create table packages (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  description       text,
  image_url         text,
  price_millimes    integer not null check (price_millimes >= 0),
  bookable_online   boolean not null default true,
  requires_approval boolean not null default true,
  is_active         boolean not null default true,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table package_items (
  id                           uuid primary key default gen_random_uuid(),
  package_id                   uuid not null references packages(id) on delete cascade,
  service_id                   uuid not null references services(id) on delete restrict,
  position                     smallint not null,
  delay_after_previous_minutes integer not null default 0,
  unique (package_id, position)
);
