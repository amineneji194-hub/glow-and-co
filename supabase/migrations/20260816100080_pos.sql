-- ── Caisse (SCHEMA.md §8) — créée pour garder le schéma complet, pas d'UI démo ─

create type payment_method as enum ('cash', 'card', 'transfer', 'voucher', 'other');

create table cash_sessions (
  id                     uuid primary key default gen_random_uuid(),
  opened_by              uuid not null references profiles(id),
  opened_at              timestamptz not null default now(),
  opening_float_millimes integer not null default 0,
  closed_by              uuid references profiles(id),
  closed_at              timestamptz,
  counted_cash_millimes  integer,
  expected_cash_millimes integer,
  discrepancy_millimes   integer,
  notes                  text
);

create unique index cash_sessions_one_open on cash_sessions ((closed_at is null))
  where closed_at is null;

create table tickets (
  id                uuid primary key default gen_random_uuid(),
  number            bigserial,
  cash_session_id   uuid references cash_sessions(id) on delete restrict,
  client_id         uuid references clients(id) on delete restrict,
  appointment_id    uuid references appointments(id) on delete set null,
  status            text not null default 'open' check (status in ('open', 'paid', 'void')),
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
  id                  uuid primary key default gen_random_uuid(),
  name                text not null,
  sku                 text unique,
  brand               text,
  price_millimes      integer not null check (price_millimes >= 0),
  cost_millimes       integer,
  stock_quantity      integer not null default 0,
  low_stock_threshold integer not null default 3,
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table ticket_items (
  id                  uuid primary key default gen_random_uuid(),
  ticket_id           uuid not null references tickets(id) on delete cascade,
  service_id          uuid references services(id) on delete restrict,
  product_id          uuid references products(id) on delete restrict,
  staff_id            uuid references staff(id) on delete restrict,
  label               text not null,
  quantity            integer not null default 1 check (quantity > 0),
  unit_price_millimes integer not null,
  discount_millimes   integer not null default 0,
  line_total_millimes integer not null,
  commission_rate     numeric(5, 2) not null default 0,
  commission_millimes integer not null default 0,
  created_at          timestamptz not null default now(),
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
  id             uuid primary key default gen_random_uuid(),
  product_id     uuid not null references products(id) on delete cascade,
  delta          integer not null,
  reason         text not null,
  ticket_item_id uuid references ticket_items(id) on delete set null,
  created_by     uuid references profiles(id),
  created_at     timestamptz not null default now()
);

create trigger tickets_set_updated_at before update on tickets
  for each row execute function set_updated_at();
create trigger products_set_updated_at before update on products
  for each row execute function set_updated_at();
