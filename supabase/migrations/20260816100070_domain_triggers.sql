-- ════════════════════════════════════════════════════════════════════════════
--  Triggers métier (SCHEMA.md §7)
--
--  NOTE SPRINT DÉMO : le trigger d'occupation est ici en VERSION SIMPLE
--  (1 bloc staff, pas de branche temps de pause, pas de bloc ressource). La
--  logique symétrique staff/ressource complète (SCHEMA.md §7 corrigé) est mise
--  de côté et sera réactivée après la vente.
-- ════════════════════════════════════════════════════════════════════════════

-- ── updated_at sur toutes les tables qui portent la colonne ────────────────
create trigger salon_settings_set_updated_at before update on salon_settings
  for each row execute function set_updated_at();
create trigger profiles_set_updated_at before update on profiles
  for each row execute function set_updated_at();
create trigger staff_set_updated_at before update on staff
  for each row execute function set_updated_at();
create trigger resources_set_updated_at before update on resources
  for each row execute function set_updated_at();
create trigger services_set_updated_at before update on services
  for each row execute function set_updated_at();
create trigger packages_set_updated_at before update on packages
  for each row execute function set_updated_at();
create trigger clients_set_updated_at before update on clients
  for each row execute function set_updated_at();
create trigger appointments_set_updated_at before update on appointments
  for each row execute function set_updated_at();

-- ── 1. Synchronisation des bornes du RDV = min/max de ses items ─────────────
create or replace function appointments_sync_bounds()
returns trigger
language plpgsql
as $$
declare
  aid uuid := coalesce(new.appointment_id, old.appointment_id);
begin
  update appointments a
  set starts_at = sub.lo, ends_at = sub.hi
  from (
    select min(starts_at) as lo, max(ends_at) as hi
    from appointment_items
    where appointment_id = aid
  ) sub
  where a.id = aid and sub.lo is not null;
  return null;
end;
$$;

create trigger appointment_items_sync_bounds
  after insert or update or delete on appointment_items
  for each row execute function appointments_sync_bounds();

-- ── 2. Génération de l'occupation (VERSION SIMPLE : 1 bloc staff) ───────────
-- Un item = un bloc staff [starts_at, ends_at). Pas de temps de pause, pas de
-- ressource. La contrainte d'exclusion de occupancy_blocks garantit malgré tout
-- le zéro double-booking par praticienne — c'est l'ancre qu'on garde.
create or replace function appointment_items_build_occupancy()
returns trigger
language plpgsql
as $$
begin
  delete from occupancy_blocks where appointment_item_id = new.id;
  insert into occupancy_blocks (kind, subject_id, during, appointment_item_id)
    values ('staff', new.staff_id, tstzrange(new.starts_at, new.ends_at, '[)'), new.id);
  return new;
end;
$$;

create trigger appointment_items_build_occupancy
  after insert or update on appointment_items
  for each row execute function appointment_items_build_occupancy();

-- ── 3. Bascule d'occupation à l'annulation / no-show et retour ──────────────
create or replace function appointments_toggle_occupancy()
returns trigger
language plpgsql
as $$
begin
  if new.status in ('cancelled', 'no_show')
     and old.status not in ('cancelled', 'no_show') then
    update occupancy_blocks set active = false
    where appointment_item_id in (
      select id from appointment_items where appointment_id = new.id
    );
  elsif new.status not in ('cancelled', 'no_show')
        and old.status in ('cancelled', 'no_show') then
    -- Réactivation : l'exclusion refusera si le créneau a été repris — voulu.
    update occupancy_blocks set active = true
    where appointment_item_id in (
      select id from appointment_items where appointment_id = new.id
    );
  end if;
  return new;
end;
$$;

create trigger appointments_toggle_occupancy
  after update of status on appointments
  for each row execute function appointments_toggle_occupancy();

-- ── 4. Journal de statut ────────────────────────────────────────────────────
create or replace function appointments_log_status()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    insert into appointment_status_history (appointment_id, from_status, to_status, changed_by)
      values (new.id, null, new.status, new.created_by);
  elsif new.status is distinct from old.status then
    insert into appointment_status_history (appointment_id, from_status, to_status)
      values (new.id, old.status, new.status);
  end if;
  return new;
end;
$$;

create trigger appointments_log_status
  after insert or update of status on appointments
  for each row execute function appointments_log_status();

-- ── 5. Compteurs clientes ──────────────────────────────────────────────────
create or replace function appointments_update_client_counters()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'completed' and old.status is distinct from 'completed' then
    update clients
    set visits_count = visits_count + 1, last_visit_at = now()
    where id = new.client_id;
  elsif new.status = 'no_show' and old.status is distinct from 'no_show' then
    update clients set no_show_count = no_show_count + 1 where id = new.client_id;
  end if;
  return new;
end;
$$;

create trigger appointments_update_client_counters
  after update of status on appointments
  for each row execute function appointments_update_client_counters();

-- ── 6. Occupation depuis les absences staff ────────────────────────────────
create or replace function staff_time_off_build_occupancy()
returns trigger
language plpgsql
as $$
begin
  delete from occupancy_blocks where time_off_id = new.id;
  insert into occupancy_blocks (kind, subject_id, during, time_off_id)
    values ('staff', new.staff_id, tstzrange(new.starts_at, new.ends_at, '[)'), new.id);
  return new;
end;
$$;

create trigger staff_time_off_build_occupancy
  after insert or update on staff_time_off
  for each row execute function staff_time_off_build_occupancy();

-- ── 7. Occupation depuis les blocages manuels ──────────────────────────────
create or replace function blocked_slots_build_occupancy()
returns trigger
language plpgsql
as $$
begin
  delete from occupancy_blocks where blocked_slot_id = new.id;
  if new.staff_id is not null then
    insert into occupancy_blocks (kind, subject_id, during, blocked_slot_id)
      values ('staff', new.staff_id, tstzrange(new.starts_at, new.ends_at, '[)'), new.id);
  end if;
  if new.resource_id is not null then
    insert into occupancy_blocks (kind, subject_id, during, blocked_slot_id)
      values ('resource', new.resource_id, tstzrange(new.starts_at, new.ends_at, '[)'), new.id);
  end if;
  return new;
end;
$$;

create trigger blocked_slots_build_occupancy
  after insert or update on blocked_slots
  for each row execute function blocked_slots_build_occupancy();
