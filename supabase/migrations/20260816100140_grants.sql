-- ════════════════════════════════════════════════════════════════════════════
--  Privilèges de rôles (GRANT). La RLS filtre les LIGNES, mais un rôle a d'abord
--  besoin du privilège sur la table. On donne SELECT large à anon : sûr, car les
--  tables sensibles n'ont aucune policy anon → 0 ligne renvoyée (pas d'erreur).
--  authenticated a l'accès complet (policy authenticated_all).
-- ════════════════════════════════════════════════════════════════════════════

grant usage on schema public to anon, authenticated;

grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to anon, authenticated;

-- service_role : accès complet (backend/admin, contourne la RLS).
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Défaut pour les objets futurs.
alter default privileges in schema public
  grant select on tables to anon;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
alter default privileges in schema public
  grant execute on functions to anon, authenticated;
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant all on sequences to service_role;

-- Les vues de revenus restent hors de portée d'anon (elles contournent la RLS).
revoke all on v_daily_revenue from anon;
revoke all on v_staff_performance from anon;
revoke all on v_occupancy_rate from anon;
