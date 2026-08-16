-- ════════════════════════════════════════════════════════════════════════════
--  LE CŒUR DU SYSTÈME ANTI-DOUBLE-BOOKING (SCHEMA.md §1)
--  Toute occupation de temps — RDV, congé, blocage manuel — est centralisée ici
--  et protégée par une contrainte d'exclusion GiST. Deux transactions qui tentent
--  d'insérer des blocs actifs chevauchants pour le même sujet : Postgres en rejette
--  une avec 23P01. Aucune logique applicative ne peut se tromper.
--
--  Les colonnes source (appointment_item_id, time_off_id, blocked_slot_id) existent
--  ici mais leurs clés étrangères sont ajoutées dans une migration ultérieure
--  (20260816100060_occupancy_fks.sql), une fois les tables référencées créées.
-- ════════════════════════════════════════════════════════════════════════════

create type occupancy_kind as enum ('staff', 'resource');

create table occupancy_blocks (
  id                  uuid primary key default gen_random_uuid(),
  kind                occupancy_kind not null,
  subject_id          uuid not null, -- staff.id ou resources.id selon kind
  during              tstzrange not null,
  active              boolean not null default true,
  -- origine du blocage : exactement une des trois colonnes est renseignée
  appointment_item_id uuid,
  time_off_id         uuid,
  blocked_slot_id     uuid,
  created_at          timestamptz not null default now(),

  constraint occupancy_source_check check (
    num_nonnulls(appointment_item_id, time_off_id, blocked_slot_id) = 1
  ),
  constraint occupancy_range_valid check (
    lower(during) is not null and upper(during) is not null and not isempty(during)
  ),

  -- LA contrainte : deux blocages actifs ne peuvent pas se chevaucher pour le
  -- même sujet (même praticienne, ou même ressource). Intervalles semi-ouverts
  -- [début, fin) : 10:00–11:00 et 11:00–12:00 ne se chevauchent pas.
  constraint occupancy_no_overlap exclude using gist (
    kind with =,
    subject_id with =,
    during with &&
  ) where (active)
);

create index occupancy_blocks_during_idx on occupancy_blocks using gist (during)
  where active;
create index occupancy_blocks_subject_idx on occupancy_blocks (kind, subject_id)
  where active;
