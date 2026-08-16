-- ── RPC admin : création d'un RDV depuis l'agenda (réservé aux connectés) ────
-- Praticienne imposée, pas de contrôle de délai/horizon (walk-in, téléphone…).
-- Le garde-fou reste la contrainte d'exclusion (23P01 → SLOT_TAKEN).
create or replace function create_appointment_admin(
  p_service_id uuid,
  p_staff_id   uuid,
  p_slot_start timestamptz,
  p_first_name text,
  p_last_name  text,
  p_phone      text,
  p_source     booking_source,
  p_note       text
)
returns table (appointment_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dur       int;
  v_price     int;
  v_slot_end  timestamptz;
  v_client_id uuid;
  v_appt_id   uuid;
  v_phone     text;
begin
  if auth.uid() is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select coalesce(ss.duration_override, s.duration_minutes),
         coalesce(ss.price_override, s.price_millimes)
    into v_dur, v_price
  from services s
  left join service_staff ss on ss.service_id = s.id and ss.staff_id = p_staff_id
  where s.id = p_service_id and s.is_active;
  if not found then
    raise exception 'SERVICE_UNAVAILABLE';
  end if;

  begin
    v_phone := normalize_tn_phone(p_phone);
  exception when others then
    raise exception 'INVALID_PHONE';
  end;

  v_slot_end := p_slot_start + make_interval(mins => v_dur);

  select id into v_client_id from clients where phone = v_phone and deleted_at is null;
  if v_client_id is null then
    insert into clients (first_name, last_name, phone, acquisition_source)
    values (p_first_name, nullif(p_last_name, ''), v_phone, 'passage')
    returning id into v_client_id;
  end if;

  insert into appointments (client_id, status, source, starts_at, ends_at, internal_note, total_millimes, created_by)
  values (v_client_id, 'confirmed', coalesce(p_source, 'walk_in'), p_slot_start, v_slot_end, nullif(p_note, ''), v_price, auth.uid())
  returning id into v_appt_id;

  begin
    insert into appointment_items (appointment_id, service_id, staff_id, starts_at, ends_at, price_millimes)
    values (v_appt_id, p_service_id, p_staff_id, p_slot_start, v_slot_end, v_price);
  exception when exclusion_violation then
    raise exception 'SLOT_TAKEN';
  end;

  appointment_id := v_appt_id;
  return next;
end;
$$;

grant execute on function create_appointment_admin(uuid, uuid, timestamptz, text, text, text, booking_source, text) to authenticated;
