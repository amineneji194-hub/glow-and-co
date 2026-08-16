-- ════════════════════════════════════════════════════════════════════════════
--  RLS — VERSION MINIMALE DÉMO
--  RLS activée sur TOUTES les tables (contrainte non négociable). Policies
--  permissives : lecture anon du catalogue, accès complet aux utilisateurs
--  connectés (admin démo = un compte de confiance). La réservation publique passe
--  par les RPC security definer. Le durcissement (rôles staff/manager/owner,
--  cloisonnement de l'argent) viendra après la vente.
-- ════════════════════════════════════════════════════════════════════════════

-- Helpers de rôle (déjà utiles, exploités au durcissement)
create or replace function auth_role() returns user_role
  language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;

create or replace function is_manager() returns boolean
  language sql stable security definer set search_path = public as $$
  select coalesce(auth_role() in ('manager', 'owner'), false)
$$;

create or replace function is_owner() returns boolean
  language sql stable security definer set search_path = public as $$
  select coalesce(auth_role() = 'owner', false)
$$;

-- Active la RLS + une policy « tout pour les utilisateurs connectés » sur chaque table.
do $$
declare
  t text;
  tables text[] := array[
    'occupancy_blocks', 'salon_settings', 'opening_hours', 'closures',
    'profiles', 'staff', 'staff_schedules', 'staff_time_off',
    'resource_types', 'resources', 'service_categories', 'services',
    'service_staff', 'packages', 'package_items', 'clients',
    'appointment_groups', 'appointments', 'appointment_items',
    'appointment_status_history', 'blocked_slots', 'waitlist_entries',
    'client_photos', 'cash_sessions', 'tickets', 'products', 'ticket_items',
    'payments', 'stock_movements', 'notification_templates', 'notifications',
    'reviews', 'audit_log'
  ];
begin
  foreach t in array tables loop
    execute format('alter table %I enable row level security', t);
    execute format(
      'create policy authenticated_all on %I for all to authenticated using (true) with check (true)',
      t
    );
  end loop;
end $$;

-- Lecture anon du catalogue et des infos publiques (vitrine).
do $$
declare
  t text;
  public_read text[] := array[
    'service_categories', 'services', 'packages', 'package_items',
    'staff', 'resource_types', 'resources', 'salon_settings', 'opening_hours',
    'closures'
  ];
begin
  foreach t in array public_read loop
    execute format(
      'create policy public_read on %I for select to anon using (true)',
      t
    );
  end loop;
end $$;

-- Les vues de revenus ne doivent pas fuiter côté anon (elles contournent la RLS).
revoke all on v_daily_revenue from anon;
revoke all on v_staff_performance from anon;
revoke all on v_occupancy_rate from anon;
