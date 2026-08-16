# Schéma de base de données — Glow & Co Booking

PostgreSQL via Supabase. Ce fichier est la **référence normative** : le code suit le
schéma, pas l'inverse. Toute modification passe par une nouvelle migration dans
`supabase/migrations/`.

---

## Conventions, non négociables

| Règle                                                   | Raison                                                                                                   |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Argent en **millimes** (`integer`), jamais en float     | Le dinar tunisien a 3 décimales. `19.900 TND` = `19900`. Un float produit des écarts visibles en caisse. |
| Dates en **`timestamptz`**, stockées UTC                | Affichage en `Africa/Tunis` côté client uniquement.                                                      |
| Clés primaires **`uuid` `gen_random_uuid()`**           | Génération côté client possible, pas de fuite de volumétrie.                                             |
| Suppression **logique** (`deleted_at timestamptz`)      | On n'efface jamais un RDV ni un ticket.                                                                  |
| `created_at` / `updated_at` sur toutes les tables       | `updated_at` maintenu par trigger.                                                                       |
| Noms de tables au **pluriel**, colonnes en `snake_case` | Convention Supabase.                                                                                     |
| **RLS activée sur toutes les tables**, sans exception   | Y compris celles jugées « publiques ».                                                                   |

Extensions requises :

```sql
create extension if not exists "pgcrypto";    -- gen_random_uuid, gen_random_bytes
create extension if not exists "btree_gist";  -- indispensable pour les contraintes d'exclusion
create extension if not exists "pg_trgm";     -- recherche floue sur les noms de clientes
```

> **Ordre des migrations.** Ce document est organisé pour la lecture, pas pour
> l'exécution : `occupancy_blocks` (§1) référence des tables décrites plus bas, et
> `client_photos` (§6) référence `appointments` (§7). Dans les migrations réelles,
> créer les tables dans l'ordre des dépendances, ou ajouter les clés étrangères
> croisées dans une migration finale avec `alter table ... add constraint`.

---

## 1. Le cœur du système anti-double-booking

C'est la décision d'architecture la plus importante du projet. **Lis cette section avant
d'écrire la moindre ligne de code de réservation.**

Plutôt que de vérifier les conflits dans l'application (fragile, sujet aux courses
critiques), on centralise **toute occupation de temps** — quelle qu'en soit la source —
dans une seule table, protégée par une contrainte d'exclusion Postgres.

```sql
create type occupancy_kind as enum ('staff', 'resource');

create table occupancy_blocks (
  id                 uuid primary key default gen_random_uuid(),
  kind               occupancy_kind not null,
  subject_id         uuid not null,          -- staff.id ou resources.id selon kind
  during             tstzrange not null,
  active             boolean not null default true,
  -- origine du blocage : exactement une des trois colonnes est renseignée
  appointment_item_id uuid references appointment_items(id) on delete cascade,
  time_off_id        uuid references staff_time_off(id) on delete cascade,
  blocked_slot_id    uuid references blocked_slots(id) on delete cascade,
  created_at         timestamptz not null default now(),

  constraint occupancy_source_check check (
    num_nonnulls(appointment_item_id, time_off_id, blocked_slot_id) = 1
  ),
  constraint occupancy_range_valid check (
    lower(during) is not null and upper(during) is not null and not isempty(during)
  ),

  -- LA contrainte : deux blocages actifs ne peuvent pas se chevaucher
  -- pour le même sujet (même praticienne, ou même ressource)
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
```

**Pourquoi ça change tout.** Deux clientes qui cliquent sur le dernier créneau à la même
milliseconde : les deux transactions tentent d'insérer un `occupancy_block` qui se
chevauche. Postgres en rejette une avec `23P01 exclusion_violation`. Aucune logique
applicative ne peut se tromper. Le code n'a qu'à attraper `23P01` et répondre
« ce créneau vient d'être pris ».

**Règle de gestion des ranges :** on utilise systématiquement des intervalles
**semi-ouverts** `[début, fin)`. Un RDV 10:00–11:00 et un RDV 11:00–12:00 ne se
chevauchent pas. Toujours construire avec `tstzrange(a, b, '[)')`.

**Désactivation, pas suppression.** Annuler un RDV met `active = false` sur ses blocs
(via trigger). L'historique reste, le créneau se libère.

### Le temps de pause, concrètement

Une coloration : application 30 min → pose 45 min → rinçage/brushing 40 min.
Un `appointment_item` unique produit **trois** `occupancy_blocks` :

| kind       | subject      | plage         | commentaire                          |
| ---------- | ------------ | ------------- | ------------------------------------ |
| `staff`    | la coloriste | 10:00 – 10:30 | application                          |
| `staff`    | la coloriste | 11:15 – 11:55 | rinçage + brushing                   |
| `resource` | le fauteuil  | 10:00 – 11:55 | la cliente reste assise tout du long |

La coloriste est donc **réellement libre de 10:30 à 11:15** et le moteur peut y placer
un autre RDV. C'est du chiffre d'affaires que la modélisation naïve jette à la poubelle.

---

## 2. Paramètres et identité

```sql
-- Table singleton : une seule ligne, id = 1
create table salon_settings (
  id                        smallint primary key default 1 check (id = 1),
  name                      text not null default 'Glow & Co',
  phone                     text not null default '+21629340101',
  address                   text not null default 'Boumhal Bel Air, Hammam-Lif, Ben Arous',
  timezone                  text not null default 'Africa/Tunis',
  currency                  text not null default 'TND',
  instagram_url             text,
  facebook_url              text,
  google_maps_url           text,
  -- règles de réservation en ligne
  min_lead_time_minutes     integer not null default 120,
  max_advance_days          integer not null default 60,
  cancellation_window_hours integer not null default 24,
  slot_granularity_minutes  integer not null default 15,
  reminder_hours_before     integer not null default 24,
  no_show_threshold         integer not null default 2,
  online_booking_enabled    boolean not null default true,
  updated_at                timestamptz not null default now()
);

-- Horaires d'ouverture du salon (0 = dimanche … 6 = samedi)
create table opening_hours (
  id          uuid primary key default gen_random_uuid(),
  weekday     smallint not null check (weekday between 0 and 6),
  opens_at    time not null,
  closes_at   time not null,
  is_closed   boolean not null default false,
  check (is_closed or closes_at > opens_at)
);

-- Fermetures exceptionnelles : fériés, congés annuels, Aïd
create table closures (
  id          uuid primary key default gen_random_uuid(),
  starts_on   date not null,
  ends_on     date not null,
  reason      text,
  check (ends_on >= starts_on)
);
```

---

## 3. Utilisateurs et équipe

```sql
create type user_role as enum ('staff', 'manager', 'owner');

-- Étend auth.users de Supabase
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  role        user_role not null default 'staff',
  full_name   text not null,
  phone       text,
  avatar_url  text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table staff (
  id                  uuid primary key default gen_random_uuid(),
  profile_id          uuid unique references profiles(id) on delete set null,
  display_name        text not null,
  title               text,               -- « Coiffeuse », « Make-up artist », « Esthéticienne »
  bio                 text,
  photo_url           text,
  color               text not null default '#8FA98B',  -- couleur dans l'agenda
  commission_rate     numeric(5,2) not null default 0,  -- pourcentage, ex. 30.00
  bookable_online     boolean not null default true,
  sort_order          integer not null default 0,
  is_active           boolean not null default true,
  deleted_at          timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- Horaires de travail récurrents
create table staff_schedules (
  id          uuid primary key default gen_random_uuid(),
  staff_id    uuid not null references staff(id) on delete cascade,
  weekday     smallint not null check (weekday between 0 and 6),
  starts_at   time not null,
  ends_at     time not null,
  valid_from  date not null default current_date,
  valid_until date,
  check (ends_at > starts_at)
);

-- Absences ponctuelles : congé, maladie, formation, pause déjeuner récurrente
create table staff_time_off (
  id          uuid primary key default gen_random_uuid(),
  staff_id    uuid not null references staff(id) on delete cascade,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  reason      text,
  created_by  uuid references profiles(id),
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at)
);
```

> Un trigger sur `staff_time_off` insère/désactive les `occupancy_blocks` correspondants
> (`kind = 'staff'`). Une absence bloque donc l'agenda par le **même mécanisme** qu'un
> rendez-vous — c'est ce qui rend le système cohérent.

---

## 4. Ressources physiques

```sql
create table resource_types (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,   -- « Cabine soin », « Table manucure », « Bac », « Salle hammam »
  slug        text not null unique,
  created_at  timestamptz not null default now()
);

create table resources (
  id                uuid primary key default gen_random_uuid(),
  resource_type_id  uuid not null references resource_types(id) on delete restrict,
  name              text not null,    -- « Cabine 1 », « Hammam »
  capacity          smallint not null default 1,
  is_active         boolean not null default true,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
```

> **Capacité > 1 :** la salle hammam peut accueillir plusieurs personnes (forfait mariée
> avec les amies). La contrainte d'exclusion de §1 ne sait gérer que l'exclusivité
> stricte. Donc : **une ressource = une place**. Pour un hammam à 4 places, on crée
> 4 ressources (`Hammam poste 1` … `Hammam poste 4`) du même `resource_type`, et le
> moteur en cherche une de libre. La colonne `capacity` reste **purement informative**
> (affichage dans les réglages) — l'exclusivité n'est jamais dérivée d'elle.
> Solution simple, robuste, suffisante à cette échelle.
> **[À CONFIRMER avec Safa : capacité réelle du hammam.]**

---

## 5. Catalogue

```sql
create table service_categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,        -- Cheveux · Make-up · Ongles · Soin du visage · Microblading · Hammam & Spa
  slug        text not null unique,
  description text,
  image_url   text,
  sort_order  integer not null default 0,
  is_active   boolean not null default true
);

create table services (
  id                      uuid primary key default gen_random_uuid(),
  category_id             uuid not null references service_categories(id) on delete restrict,
  name                    text not null,
  description             text,
  image_url               text,

  duration_minutes        integer not null check (duration_minutes > 0),
  buffer_before_minutes   integer not null default 0 check (buffer_before_minutes >= 0),
  buffer_after_minutes    integer not null default 0 check (buffer_after_minutes >= 0),

  -- temps de pause : la praticienne est libre pendant cet intervalle
  gap_start_minutes       integer check (gap_start_minutes > 0),
  gap_duration_minutes    integer check (gap_duration_minutes > 0),

  price_millimes          integer not null check (price_millimes >= 0),
  price_is_from           boolean not null default false,  -- « à partir de » (longueur de cheveux…)

  required_resource_type_id uuid references resource_types(id) on delete restrict,
  -- la ressource reste-t-elle occupée pendant la pause ? (fauteuil : oui)
  resource_held_during_gap  boolean not null default true,

  bookable_online         boolean not null default true,
  requires_approval       boolean not null default false,  -- mariée, prestations longues
  followup_after_days     integer check (followup_after_days > 0),  -- microblading : 42

  sort_order              integer not null default 0,
  is_active               boolean not null default true,
  deleted_at              timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),

  constraint gap_coherent check (
    (gap_start_minutes is null and gap_duration_minutes is null)
    or (
      gap_start_minutes is not null and gap_duration_minutes is not null
      and gap_start_minutes + gap_duration_minutes < duration_minutes
    )
  )
);

-- Qui sait faire quoi. Une prestation sans ligne ici n'est réservable par personne.
create table service_staff (
  service_id        uuid not null references services(id) on delete cascade,
  staff_id          uuid not null references staff(id) on delete cascade,
  duration_override integer check (duration_override > 0),  -- une praticienne plus rapide
  price_override    integer check (price_override >= 0),    -- une senior plus chère
  primary key (service_id, staff_id)
);

-- Forfaits : suite ordonnée de prestations (« Forfait Mariée », « Hammam Spa Aroussa »)
create table packages (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  description       text,
  image_url         text,
  price_millimes    integer not null check (price_millimes >= 0),
  bookable_online   boolean not null default true,
  requires_approval boolean not null default true,
  is_active         boolean not null default true,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table package_items (
  id          uuid primary key default gen_random_uuid(),
  package_id  uuid not null references packages(id) on delete cascade,
  service_id  uuid not null references services(id) on delete restrict,
  position    smallint not null,
  -- délai imposé après la prestation précédente (ex. 15 min entre hammam et soin)
  delay_after_previous_minutes integer not null default 0,
  unique (package_id, position)
);
```

---

## 6. Clientes

```sql
create table clients (
  id                uuid primary key default gen_random_uuid(),
  first_name        text not null,
  last_name         text,
  -- clé naturelle : format E.164 normalisé (+216XXXXXXXX)
  phone             text not null,
  email             text,
  birthdate         date,
  gender            text,
  acquisition_source text,        -- instagram · facebook · bouche-à-oreille · passage · autre
  notes             text,         -- notes générales
  technical_notes   text,         -- formule de couleur, temps de pose, type de cheveu
  allergies         text,
  marketing_consent boolean not null default false,
  photo_consent     boolean not null default false,
  is_blocked        boolean not null default false,
  -- compteurs dénormalisés, maintenus par trigger
  visits_count      integer not null default 0,
  no_show_count     integer not null default 0,
  late_cancel_count integer not null default 0,
  total_spent_millimes bigint not null default 0,
  last_visit_at     timestamptz,
  deleted_at        timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create unique index clients_phone_unique on clients (phone) where deleted_at is null;
create index clients_name_trgm on clients using gin ((first_name || ' ' || coalesce(last_name,'')) gin_trgm_ops);

create table client_photos (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid not null references clients(id) on delete cascade,
  appointment_id uuid references appointments(id) on delete set null,
  storage_path text not null,       -- Supabase Storage, bucket privé
  kind        text not null check (kind in ('before', 'after', 'reference')),
  caption     text,
  created_by  uuid references profiles(id),
  created_at  timestamptz not null default now()
);
```

> `phone` est la clé naturelle : c'est l'identifiant WhatsApp et ce que la réception
> tape au téléphone. **Normalisation obligatoire en E.164 à l'écriture** — sinon
> `29340101`, `29 340 101` et `+21629340101` créent trois fiches pour la même personne.
> Prévoir une fonction `normalize_tn_phone(text)` et l'appeler dans un trigger `before
insert or update`.

> **Deux mécanismes distincts de gestion des mauvais payeurs — à ne pas confondre.**
>
> - **`no_show_count >= no_show_threshold`** → **automatique et réversible**. La
>   réservation en ligne passe en `pending` au lieu de `confirmed`. C'est un **filtre
>   doux**, pas une porte fermée : le salon valide manuellement, et le compteur redescend
>   si la cliente honore ses RDV.
> - **`is_blocked = true`** → **manuel, owner seul, journalisé dans `audit_log`**. La
>   réservation en ligne est **refusée** avec un message invitant à appeler. La réception
>   peut toujours créer le RDV depuis l'agenda.

---

## 7. Rendez-vous

```sql
create type appointment_status as enum (
  'pending', 'confirmed', 'arrived', 'in_progress',
  'completed', 'no_show', 'cancelled'
);

create type booking_source as enum ('online', 'phone', 'walk_in', 'instagram', 'facebook', 'staff');

-- Réservation de groupe (la mariée + ses amies) : plusieurs appointments reliés
create table appointment_groups (
  id                  uuid primary key default gen_random_uuid(),
  label               text,
  organizer_client_id uuid references clients(id) on delete set null,
  package_id          uuid references packages(id) on delete set null,
  note                text,
  created_by          uuid references profiles(id),
  created_at          timestamptz not null default now()
);

create table appointments (
  id                uuid primary key default gen_random_uuid(),
  client_id         uuid not null references clients(id) on delete restrict,
  group_id          uuid references appointment_groups(id) on delete set null,
  package_id        uuid references packages(id) on delete set null,
  status            appointment_status not null default 'pending',
  source            booking_source not null default 'online',

  -- bornes calculées sur l'ensemble des items (maintenues par trigger)
  starts_at         timestamptz not null,
  ends_at           timestamptz not null,

  client_note       text,          -- saisi par la cliente à la réservation
  internal_note     text,          -- visible équipe uniquement

  total_millimes    integer not null default 0,
  -- jeton du lien d'auto-gestion envoyé par WhatsApp
  -- 'hex' et pas 'base64url' : base64url n'existe dans encode() qu'à partir de PG18,
  -- et Supabase tourne en dessous. 48 caractères hex = 24 octets d'entropie, largement
  -- suffisant, et sans caractère à échapper dans une URL.
  manage_token      text not null default encode(gen_random_bytes(24), 'hex'),

  cancelled_at      timestamptz,
  cancelled_by      text check (cancelled_by in ('client', 'salon')),
  cancellation_reason text,
  created_by        uuid references profiles(id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (ends_at > starts_at)
);

create unique index appointments_manage_token_idx on appointments (manage_token);
create index appointments_starts_at_idx on appointments (starts_at);
create index appointments_client_idx on appointments (client_id, starts_at desc);
create index appointments_status_idx on appointments (status) where status in ('pending','confirmed','arrived','in_progress');
create index appointments_group_idx on appointments (group_id) where group_id is not null;

-- Une ligne par prestation. Un RDV simple = 1 item. Un forfait = N items.
create table appointment_items (
  id                uuid primary key default gen_random_uuid(),
  appointment_id    uuid not null references appointments(id) on delete cascade,
  service_id        uuid not null references services(id) on delete restrict,
  staff_id          uuid not null references staff(id) on delete restrict,
  resource_id       uuid references resources(id) on delete restrict,
  position          smallint not null default 0,
  starts_at         timestamptz not null,
  ends_at           timestamptz not null,
  price_millimes    integer not null,
  created_at        timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index appointment_items_appointment_idx on appointment_items (appointment_id);
create index appointment_items_staff_idx on appointment_items (staff_id, starts_at);

create table appointment_status_history (
  id              uuid primary key default gen_random_uuid(),
  appointment_id  uuid not null references appointments(id) on delete cascade,
  from_status     appointment_status,
  to_status       appointment_status not null,
  changed_by      uuid references profiles(id),
  changed_at      timestamptz not null default now(),
  note            text
);

-- Blocages manuels posés depuis l'agenda (pause, réunion, ménage)
create table blocked_slots (
  id          uuid primary key default gen_random_uuid(),
  staff_id    uuid references staff(id) on delete cascade,
  resource_id uuid references resources(id) on delete cascade,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  reason      text,
  created_by  uuid references profiles(id),
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at),
  check (num_nonnulls(staff_id, resource_id) = 1)
);

create table waitlist_entries (
  id                uuid primary key default gen_random_uuid(),
  client_id         uuid not null references clients(id) on delete cascade,
  service_id        uuid not null references services(id) on delete cascade,
  preferred_staff_id uuid references staff(id) on delete set null,
  earliest_date     date not null,
  latest_date       date not null,
  preferred_weekdays smallint[],
  preferred_time_from time,
  preferred_time_to   time,
  status            text not null default 'active'
                    check (status in ('active','notified','converted','expired','cancelled')),
  notified_at       timestamptz,
  created_at        timestamptz not null default now()
);
```

> **Réservation de groupe (la mariée + ses amies).** **Une personne = un
> `appointment`**, les RDV d'un même événement étant reliés par `group_id`. Pas de notion
> de « participants » sur un RDV unique : elle casserait le modèle d'occupation, puisque
> chaque personne mobilise **sa propre praticienne et sa propre place de hammam**. Le
> moteur de disponibilité est donc réutilisé tel quel, N fois. Interface de groupe côté
> back-office en phase 3 ; la réservation de groupe **en ligne est hors v1** (les
> forfaits mariée sont `requires_approval`, donc le salon rappelle et compose le groupe
> lui-même). La colonne `group_id` existe dès la phase 1 : gratuite maintenant, chère à
> rajouter plus tard.

> **Expiration du `manage_token`.** **Pas** de colonne `expires_at` : elle divergerait si
> le RDV est déplacé. L'expiration est **vérifiée par l'application** à chaque accès à
> `/rdv/[token]` : refuser si `ends_at < now()` ou si le statut est `cancelled`,
> `completed` ou `no_show`.

### Triggers indispensables sur les rendez-vous

1. **`appointments_sync_bounds`** — après insert/update sur `appointment_items`,
   recalcule `appointments.starts_at` / `ends_at` = min/max des items.
2. **`appointment_items_build_occupancy`** — après insert/update d'un item, génère les
   `occupancy_blocks` selon une **logique symétrique staff / ressource** :

   ```
   pour chaque sujet dans {staff, resource} :
       si le sujet est LIBÉRÉ pendant la pause :
           2 blocs : [début, début + gap_start)
                 et  [début + gap_start + gap_duration, fin)
       sinon :
           1 bloc continu : [début, fin)
   ```

   - **staff** : **toujours** libéré pendant la pause — c'est la définition même du gap.
   - **resource** : libérée **ssi** `services.resource_held_during_gap = false`.
   - pas de `gap_start_minutes` → **1 seul bloc** dans les deux cas.
   - pas de `resource_id` → **aucun bloc resource**.

   > **Pourquoi cette réécriture.** La version initiale de ce document disait « 1 bloc
   > `resource` si `resource_id` renseigné » — un bloc continu unique. C'était incohérent
   > avec `ARCHITECTURE.md §4.1` (qui libère la ressource pendant la pose quand
   > `resource_held_during_gap = false`) et rendait la colonne `resource_held_during_gap`
   > **morte** : elle n'avait aucun effet. Cas d'usage réel : pendant les 45 min de pose
   > d'une couleur, la cliente s'installe dans le coin salon → le **fauteuil se libère
   > 45 min**, exactement le même gain de chiffre d'affaires que sur la praticienne.

   **Tampons.** `buffer_before_minutes` / `buffer_after_minutes` sont inclus **dans les
   blocs `staff` uniquement** — jamais dans les blocs `resource`, jamais dans les
   `starts_at` / `ends_at` affichés. Raison : le tampon sert à la praticienne (nettoyage,
   notes, transition), pas au local — le fauteuil est libre dès que la cliente se lève.

   | Cas                                         | Bloc(s) staff    | Bloc(s) resource | Affichage         |
   | ------------------------------------------- | ---------------- | ---------------- | ----------------- |
   | Prestation 10:00–11:00, tampon après 10 min | `[10:00, 11:10)` | `[10:00, 11:00)` | « 10h00 – 11h00 » |

   Sur une prestation **à pause**, le tampon avant s'ajoute au **premier** bloc staff, le
   tampon après au **dernier** bloc staff.

3. **`appointments_toggle_occupancy`** — au passage en `cancelled` ou `no_show`, met
   `active = false` sur tous les blocs du RDV. Au retour en `confirmed`, les réactive
   (et l'exclusion refusera si le créneau a été repris entre-temps — comportement
   voulu).
4. **`appointments_log_status`** — écrit dans `appointment_status_history`.
5. **`clients_update_counters`** — au passage en `completed`, incrémente `visits_count`
   et `last_visit_at` ; au passage en `no_show`, incrémente `no_show_count`.

---

## 8. Caisse

```sql
create type payment_method as enum ('cash', 'card', 'transfer', 'voucher', 'other');

create table cash_sessions (
  id                  uuid primary key default gen_random_uuid(),
  opened_by           uuid not null references profiles(id),
  opened_at           timestamptz not null default now(),
  opening_float_millimes integer not null default 0,
  closed_by           uuid references profiles(id),
  closed_at           timestamptz,
  counted_cash_millimes  integer,
  expected_cash_millimes integer,
  discrepancy_millimes   integer,
  notes               text
);

create unique index cash_sessions_one_open on cash_sessions ((closed_at is null))
  where closed_at is null;

create table tickets (
  id                uuid primary key default gen_random_uuid(),
  number            bigserial,
  cash_session_id   uuid references cash_sessions(id) on delete restrict,
  client_id         uuid references clients(id) on delete restrict,
  appointment_id    uuid references appointments(id) on delete set null,
  status            text not null default 'open' check (status in ('open','paid','void')),
  subtotal_millimes integer not null default 0,
  discount_millimes integer not null default 0,
  discount_reason   text,
  total_millimes    integer not null default 0,
  paid_millimes     integer not null default 0,
  voided_at         timestamptz,
  void_reason       text,
  created_by        uuid not null references profiles(id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table products (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  sku               text unique,
  brand             text,
  price_millimes    integer not null check (price_millimes >= 0),
  cost_millimes     integer,
  stock_quantity    integer not null default 0,
  low_stock_threshold integer not null default 3,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table ticket_items (
  id                uuid primary key default gen_random_uuid(),
  ticket_id         uuid not null references tickets(id) on delete cascade,
  service_id        uuid references services(id) on delete restrict,
  product_id        uuid references products(id) on delete restrict,
  staff_id          uuid references staff(id) on delete restrict,   -- qui a réalisé / vendu
  label             text not null,          -- figé au moment de la vente
  quantity          integer not null default 1 check (quantity > 0),
  unit_price_millimes integer not null,
  discount_millimes integer not null default 0,
  line_total_millimes integer not null,
  commission_rate   numeric(5,2) not null default 0,   -- figé à la vente
  commission_millimes integer not null default 0,
  created_at        timestamptz not null default now(),
  check (num_nonnulls(service_id, product_id) = 1)
);

create table payments (
  id              uuid primary key default gen_random_uuid(),
  ticket_id       uuid not null references tickets(id) on delete cascade,
  method          payment_method not null,
  amount_millimes integer not null check (amount_millimes > 0),
  reference       text,
  received_by     uuid not null references profiles(id),
  created_at      timestamptz not null default now()
);

create table stock_movements (
  id              uuid primary key default gen_random_uuid(),
  product_id      uuid not null references products(id) on delete cascade,
  delta           integer not null,     -- négatif = sortie
  reason          text not null,        -- sale · restock · loss · correction
  ticket_item_id  uuid references ticket_items(id) on delete set null,
  created_by      uuid references profiles(id),
  created_at      timestamptz not null default now()
);
```

> **Prix figés.** `ticket_items.label`, `unit_price_millimes` et `commission_rate` sont
> **copiés** au moment de la vente. Si Safa augmente ses tarifs demain, les tickets d'hier
> ne doivent pas bouger. C'est une erreur classique et coûteuse au moment de la
> comptabilité.

---

## 9. Notifications

```sql
create type notification_channel as enum ('whatsapp_api', 'whatsapp_link', 'email', 'sms');
create type notification_status  as enum ('queued', 'sending', 'sent', 'failed', 'cancelled', 'manual_pending');

create table notification_templates (
  id            uuid primary key default gen_random_uuid(),
  key           text not null unique,   -- booking_confirmed · reminder · rescheduled · cancelled · followup · waitlist_slot
  channel       notification_channel not null,
  provider_template_name text,          -- nom du template approuvé par Meta
  body          text not null,          -- version texte, avec {{variables}}
  variables     text[] not null default '{}',
  is_active     boolean not null default true,
  updated_at    timestamptz not null default now()
);

create table notifications (
  id              uuid primary key default gen_random_uuid(),
  template_key    text not null,
  channel         notification_channel not null,
  client_id       uuid references clients(id) on delete cascade,
  appointment_id  uuid references appointments(id) on delete cascade,
  to_phone        text not null,
  payload         jsonb not null default '{}',   -- variables résolues
  rendered_body   text,
  status          notification_status not null default 'queued',
  scheduled_for   timestamptz not null default now(),
  sent_at         timestamptz,
  attempts        smallint not null default 0,
  last_error      text,
  provider_message_id text,
  created_at      timestamptz not null default now()
);

create index notifications_due_idx on notifications (scheduled_for)
  where status = 'queued';
```

> **`manual_pending`** est le statut du mode repli : le message est prêt, un lien
> `wa.me` pré-rempli est affiché dans le back-office, la réception clique, puis marque
> comme envoyé. Le produit fonctionne dès le jour 1 sans attendre la validation Meta.

---

## 10. Avis et audit

```sql
create table reviews (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references clients(id) on delete cascade,
  appointment_id  uuid references appointments(id) on delete set null,
  rating          smallint not null check (rating between 1 and 5),
  comment         text,
  is_published    boolean not null default false,
  created_at      timestamptz not null default now()
);

create table audit_log (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references profiles(id),
  action      text not null,        -- appointment.cancelled · ticket.voided · service.price_changed
  entity      text not null,
  entity_id   uuid,
  before      jsonb,
  after       jsonb,
  created_at  timestamptz not null default now()
);
```

Journaliser au minimum : annulation de RDV, annulation de ticket, remise > 20 %,
modification de tarif, clôture de caisse avec écart, suppression de cliente.

---

## 11. Politiques RLS

RLS activée partout. Le site public **ne lit jamais les tables directement** : il passe
par des fonctions `security definer` qui n'exposent que le strict nécessaire.

```sql
-- Rôle de l'utilisateur courant
create or replace function auth_role() returns user_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;

create or replace function is_manager() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(auth_role() in ('manager','owner'), false)
$$;
```

Modèle à appliquer :

| Table                                                                  | anon                       | staff                                                        | manager / owner  |
| ---------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------ | ---------------- |
| `services`, `service_categories`, `packages`, `staff` (champs publics) | **lecture** si `is_active` | lecture                                                      | tout             |
| `clients`                                                              | **aucun accès direct**     | **lecture de toutes les fiches**, écriture sauf `is_blocked` | tout             |
| `appointments`, `appointment_items`                                    | **aucun accès direct**     | **lecture de tout l'agenda**, écriture sur ses propres items | tout             |
| `tickets`, `payments`, `cash_sessions`                                 | aucun                      | lecture/écriture de ses tickets                              | tout             |
| `salon_settings`, `opening_hours`, `resources`                         | lecture                    | lecture                                                      | écriture : owner |
| `audit_log`                                                            | aucun                      | aucun                                                        | lecture : owner  |
| `occupancy_blocks`                                                     | aucun                      | lecture                                                      | tout             |
| `notifications`                                                        | aucun                      | lecture                                                      | tout             |

Toute réservation publique passe **exclusivement** par les RPC `get_availability()` et
`create_booking()` (voir ARCHITECTURE.md §4). C'est ce qui empêche un visiteur de lire
les numéros de téléphone des clientes, et garantit que la validation est faite côté
serveur.

> **Pourquoi le `staff` voit tout l'agenda et toutes les fiches.** Dans un salon de 3 à
> 5 personnes, **n'importe qui décroche le téléphone** et doit pouvoir répondre à une
> cliente : consulter son historique, voir un créneau, déplacer un RDV. Une cloison par
> praticienne rendrait l'outil pénible et **ramènerait l'équipe au papier — le vrai
> risque du projet**. En prime, la version cloisonnée imposait une sous-requête
> `appointment_items → staff` sur la table la plus lue, un coût de performance réel.
>
> **Ce qui reste cloisonné, c'est l'argent.** CA global, commissions des collègues,
> rapports financiers et `audit_log` sont réservés à `manager` / `owner`. Une praticienne
> voit **ses** tickets et **ses** commissions, jamais celles des autres. Et `is_blocked`
> reste en écriture **owner seul**.

---

## 12. Vues utiles

```sql
create view v_daily_revenue as
select date_trunc('day', t.created_at at time zone 'Africa/Tunis')::date as day,
       count(distinct t.id)                as tickets_count,
       sum(t.total_millimes)               as revenue_millimes,
       sum(t.discount_millimes)            as discount_millimes
from tickets t
where t.status = 'paid'
group by 1;

create view v_staff_performance as
select ti.staff_id,
       date_trunc('month', t.created_at at time zone 'Africa/Tunis')::date as month,
       sum(ti.line_total_millimes)   as revenue_millimes,
       sum(ti.commission_millimes)   as commission_millimes,
       count(*)                      as items_count
from ticket_items ti
join tickets t on t.id = ti.ticket_id and t.status = 'paid'
group by 1, 2;

create view v_occupancy_rate as
select ai.staff_id,
       date_trunc('day', ai.starts_at at time zone 'Africa/Tunis')::date as day,
       sum(extract(epoch from (ai.ends_at - ai.starts_at)) / 60)::int as booked_minutes
from appointment_items ai
join appointments a on a.id = ai.appointment_id
where a.status in ('confirmed','arrived','in_progress','completed')
group by 1, 2;
```

---

## 13. Données de départ (seed)

Créer un seed réaliste, à corriger ensuite avec la vraie grille tarifaire de Safa
(**[À CONFIRMER]** — voir 00-RESEARCH.md §4).

- **Catégories :** Cheveux · Make-up · Ongles · Soin du visage · Microblading ·
  Hammam & Spa · Forfaits
- **Types de ressources :** Bac · Fauteuil coiffage · Table manucure · Cabine soin ·
  Salle hammam
- **Prestations exemples :**
  - Brushing — 45 min — fauteuil
  - Coupe + brushing — 60 min — fauteuil
  - Coloration — 115 min, pause à +30 pendant 45 min — fauteuil
  - Lissage protéine — 180 min, pause à +45 pendant 60 min — fauteuil
  - Soin capillaire — 45 min — bac
  - Make-up soirée — 60 min — fauteuil coiffage
  - Make-up mariée — 120 min — `requires_approval = true`
  - Manucure gel — 75 min — table manucure
  - Soin du visage — 60 min — cabine soin
  - Microblading — 120 min — cabine soin — `followup_after_days = 42`
  - Hammam Spa Aroussa — forfait — salle hammam — `requires_approval = true`
- **Équipe :** 3 praticiennes fictives couvrant des périmètres différents
- **Horaires :** 7j/7, 10h–19h (à recouper avec la réalité du terrain)
