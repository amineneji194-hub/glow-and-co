-- ── Clientes (SCHEMA.md §6) ────────────────────────────────────────────────

-- Source de vérité de la normalisation téléphone (dernière ligne de défense, y
-- compris import CSV et écriture back-office). Miroir de src/lib/phone.ts — un
-- test de parité SQL ↔ TS est prévu en phase 2.
create or replace function normalize_tn_phone(input text)
returns text
language plpgsql
immutable
as $$
declare
  cleaned  text;
  digits   text;
  national text;
begin
  if input is null then
    raise exception 'Numéro de téléphone tunisien invalide : NULL';
  end if;

  cleaned := regexp_replace(input, '[^0-9+]', '', 'g');

  if left(cleaned, 1) = '+' then
    digits := substr(cleaned, 2);
  elsif left(cleaned, 2) = '00' then
    digits := substr(cleaned, 3);
  else
    digits := cleaned;
  end if;

  if left(digits, 3) = '216' and length(digits) = 11 then
    national := substr(digits, 4);
  elsif length(digits) = 8 then
    national := digits;
  else
    raise exception 'Numéro de téléphone tunisien invalide : %', input;
  end if;

  if national !~ '^[2-9][0-9]{7}$' then
    raise exception 'Numéro de téléphone tunisien invalide : %', input;
  end if;

  return '+216' || national;
end;
$$;

create table clients (
  id                   uuid primary key default gen_random_uuid(),
  first_name           text not null,
  last_name            text,
  phone                text not null, -- E.164 normalisé (+216XXXXXXXX) via trigger
  email                text,
  birthdate            date,
  gender               text,
  acquisition_source   text,
  notes                text,
  technical_notes      text,
  allergies            text,
  marketing_consent    boolean not null default false,
  photo_consent        boolean not null default false,
  is_blocked           boolean not null default false,
  -- compteurs dénormalisés, maintenus par trigger
  visits_count         integer not null default 0,
  no_show_count        integer not null default 0,
  late_cancel_count    integer not null default 0,
  total_spent_millimes bigint not null default 0,
  last_visit_at        timestamptz,
  deleted_at           timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create unique index clients_phone_unique on clients (phone) where deleted_at is null;
create index clients_name_trgm on clients
  using gin ((first_name || ' ' || coalesce(last_name, '')) gin_trgm_ops);

-- Normalisation obligatoire à l'écriture : sinon « 29340101 », « 29 340 101 » et
-- « +216 29 340 101 » créent trois fiches pour la même personne.
create or replace function clients_normalize_phone()
returns trigger
language plpgsql
as $$
begin
  new.phone := normalize_tn_phone(new.phone);
  return new;
end;
$$;

create trigger clients_normalize_phone_trg
  before insert or update of phone on clients
  for each row
  execute function clients_normalize_phone();
