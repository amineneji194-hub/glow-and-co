-- Le tunnel de réservation a besoin de connaître les praticiennes éligibles par
-- prestation (non sensible). Lecture publique sur service_staff.
create policy public_read on service_staff for select to anon using (true);
