-- Clés étrangères croisées d'occupancy_blocks (SCHEMA.md §Ordre des migrations).
-- La table et sa contrainte d'exclusion ont été créées en tête ; on branche ici
-- les FK vers les tables sources maintenant qu'elles existent.
alter table occupancy_blocks
  add constraint occupancy_blocks_appointment_item_fk
    foreign key (appointment_item_id) references appointment_items(id) on delete cascade,
  add constraint occupancy_blocks_time_off_fk
    foreign key (time_off_id) references staff_time_off(id) on delete cascade,
  add constraint occupancy_blocks_blocked_slot_fk
    foreign key (blocked_slot_id) references blocked_slots(id) on delete cascade;
