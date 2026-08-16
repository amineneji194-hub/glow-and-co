-- ── Vues utiles (SCHEMA.md §12) ────────────────────────────────────────────

create view v_daily_revenue as
select
  date_trunc('day', t.created_at at time zone 'Africa/Tunis')::date as day,
  count(distinct t.id) as tickets_count,
  sum(t.total_millimes) as revenue_millimes,
  sum(t.discount_millimes) as discount_millimes
from tickets t
where t.status = 'paid'
group by 1;

create view v_staff_performance as
select
  ti.staff_id,
  date_trunc('month', t.created_at at time zone 'Africa/Tunis')::date as month,
  sum(ti.line_total_millimes) as revenue_millimes,
  sum(ti.commission_millimes) as commission_millimes,
  count(*) as items_count
from ticket_items ti
join tickets t on t.id = ti.ticket_id and t.status = 'paid'
group by 1, 2;

create view v_occupancy_rate as
select
  ai.staff_id,
  date_trunc('day', ai.starts_at at time zone 'Africa/Tunis')::date as day,
  sum(extract(epoch from (ai.ends_at - ai.starts_at)) / 60)::int as booked_minutes
from appointment_items ai
join appointments a on a.id = ai.appointment_id
where a.status in ('confirmed', 'arrived', 'in_progress', 'completed')
group by 1, 2;
