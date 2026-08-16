-- ════════════════════════════════════════════════════════════════════════════
--  RPC de réservation — MOTEUR SIMPLE (sprint démo)
--  Disponibilité = praticienne + durée. Pas de ressources, pas de temps de pause,
--  pas de forfaits enchaînés. La contrainte d'exclusion reste le garde-fou ultime.
-- ════════════════════════════════════════════════════════════════════════════

-- ── get_availability : créneaux réservables pour une prestation ─────────────
create or replace function get_availability(
  p_service_id uuid,
  p_staff_id   uuid,   -- null = « peu importe »
  p_date_from  date,
  p_date_to    date
)
returns table (slot_start timestamptz, staff_id uuid)
language sql
stable
security definer
set search_path = public
as $$
  with settings as (
    select * from salon_settings where id = 1
  ),
  svc as (
    select coalesce(ss.duration_override, s.duration_minutes) as dur, ss.staff_id
    from services s
    join service_staff ss on ss.service_id = s.id
    join staff st on st.id = ss.staff_id
    where s.id = p_service_id and s.is_active and s.bookable_online
      and st.is_active and st.bookable_online
      and (p_staff_id is null or st.id = p_staff_id)
  ),
  days as (
    select d::date as day
    from generate_series(
      greatest(p_date_from, (now() at time zone 'Africa/Tunis')::date),
      p_date_to,
      interval '1 day'
    ) as d
    where not exists (
      select 1 from closures c where d::date between c.starts_on and c.ends_on
    )
  ),
  work as (
    select svc.staff_id, svc.dur, days.day,
           greatest(oh.opens_at, sc.starts_at) as win_start,
           least(oh.closes_at, sc.ends_at)     as win_end
    from svc
    cross join days
    join opening_hours oh
      on oh.weekday = extract(dow from days.day)::int and not oh.is_closed
    join staff_schedules sc
      on sc.staff_id = svc.staff_id
     and sc.weekday = extract(dow from days.day)::int
     and days.day >= sc.valid_from
     and (sc.valid_until is null or days.day <= sc.valid_until)
    where greatest(oh.opens_at, sc.starts_at) < least(oh.closes_at, sc.ends_at)
  ),
  raw_slots as (
    select
      work.staff_id,
      work.dur,
      timezone('Africa/Tunis', gs) as slot_start,
      timezone('Africa/Tunis', gs + make_interval(mins => work.dur)) as slot_end
    from work
    cross join lateral generate_series(
      (work.day + work.win_start)::timestamp,
      (work.day + work.win_end)::timestamp - make_interval(mins => work.dur),
      make_interval(mins => (select slot_granularity_minutes from settings))
    ) as gs
  ),
  valid as (
    select rs.slot_start, rs.staff_id
    from raw_slots rs
    where rs.slot_start >= now() + make_interval(mins => (select min_lead_time_minutes from settings))
      and rs.slot_start <= now() + make_interval(days => (select max_advance_days from settings))
      and not exists (
        select 1 from occupancy_blocks ob
        where ob.active and ob.kind = 'staff' and ob.subject_id = rs.staff_id
          and ob.during && tstzrange(rs.slot_start, rs.slot_end, '[)')
      )
  )
  select distinct on (slot_start) slot_start, staff_id
  from valid
  order by slot_start, staff_id;
$$;

-- ── create_booking : réservation transactionnelle ──────────────────────────
create or replace function create_booking(
  p_service_id  uuid,
  p_staff_id    uuid,        -- peut être null ; le moteur choisit
  p_slot_start  timestamptz,
  p_first_name  text,
  p_last_name   text,
  p_phone       text,
  p_client_note text
)
returns table (appointment_id uuid, manage_token text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_norm_phone        text;
  v_dur               int;
  v_price             int;
  v_requires_approval boolean;
  v_slot_end          timestamptz;
  v_client_id         uuid;
  v_staff_id          uuid;
  v_appt_id           uuid;
  v_token             text;
  v_status            appointment_status;
  v_min_lead          int;
  v_max_days          int;
  v_local_date        date;
begin
  -- 1. prestation valide
  select duration_minutes, price_millimes, requires_approval
    into v_dur, v_price, v_requires_approval
  from services
  where id = p_service_id and is_active and bookable_online;
  if not found then
    raise exception 'SERVICE_UNAVAILABLE';
  end if;

  -- téléphone normalisable
  begin
    v_norm_phone := normalize_tn_phone(p_phone);
  exception when others then
    raise exception 'INVALID_PHONE';
  end;

  select min_lead_time_minutes, max_advance_days
    into v_min_lead, v_max_days
  from salon_settings where id = 1;

  -- 2. règles délai / horizon
  if p_slot_start < now() + make_interval(mins => v_min_lead) then
    raise exception 'TOO_SOON';
  end if;
  if p_slot_start > now() + make_interval(days => v_max_days) then
    raise exception 'TOO_FAR';
  end if;

  v_slot_end := p_slot_start + make_interval(mins => v_dur);
  v_local_date := (p_slot_start at time zone 'Africa/Tunis')::date;

  -- 3. praticienne : on ne fait JAMAIS confiance au client, on recalcule.
  select ga.staff_id into v_staff_id
  from get_availability(p_service_id, p_staff_id, v_local_date, v_local_date) ga
  where ga.slot_start = p_slot_start
  order by ga.staff_id
  limit 1;

  if v_staff_id is null then
    raise exception 'SLOT_TAKEN';
  end if;

  -- tarif éventuellement surchargé par praticienne
  select coalesce(ss.price_override, v_price) into v_price
  from service_staff ss
  where ss.service_id = p_service_id and ss.staff_id = v_staff_id;

  -- 4. cliente par téléphone normalisé (trouver ou créer)
  select id into v_client_id
  from clients where phone = v_norm_phone and deleted_at is null;
  if v_client_id is null then
    insert into clients (first_name, last_name, phone, acquisition_source)
    values (p_first_name, nullif(p_last_name, ''), v_norm_phone, 'online')
    returning id into v_client_id;
  end if;

  -- 5. statut : pending si validation requise, sinon confirmed
  v_status := case
    when v_requires_approval then 'pending'::appointment_status
    else 'confirmed'::appointment_status
  end;

  -- 6. RDV + item ; le trigger génère l'occupancy_block (exclusion = garde-fou)
  insert into appointments (client_id, status, source, starts_at, ends_at, client_note, total_millimes)
  values (v_client_id, v_status, 'online', p_slot_start, v_slot_end, nullif(p_client_note, ''), v_price)
  -- colonnes qualifiées : « manage_token » entre sinon en conflit avec le param OUT
  returning appointments.id, appointments.manage_token into v_appt_id, v_token;

  begin
    insert into appointment_items (appointment_id, service_id, staff_id, starts_at, ends_at, price_millimes)
    values (v_appt_id, p_service_id, v_staff_id, p_slot_start, v_slot_end, v_price);
  exception when exclusion_violation then
    raise exception 'SLOT_TAKEN';
  end;

  appointment_id := v_appt_id;
  manage_token := v_token;
  return next;
end;
$$;

grant execute on function get_availability(uuid, uuid, date, date) to anon, authenticated;
grant execute on function create_booking(uuid, uuid, timestamptz, text, text, text, text) to anon, authenticated;
