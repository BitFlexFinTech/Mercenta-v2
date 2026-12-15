-- ============================================================================
-- Mercenta Partners — Vendor Portal v2.0
-- Own Postgres schema inside the shared "Mercenta App" project. Idempotent.
--
-- ISOLATION MODEL (read before changing anything):
--   1. Demo rows (is_demo = true) are readable ONLY by the service role, used
--      exclusively inside src/lib/data/** on the server.
--   2. Every authenticated-user policy requires is_demo = false. A real brand
--      user can never read seeded data, whatever the browser cookie says.
--   3. portal.profiles is the ONLY authority for portal access. An auth user
--      with no row here sees nothing — the auth pool is shared with Mercenta App.
-- ============================================================================

create extension if not exists pgcrypto;
create schema if not exists portal;

create table if not exists portal.brands (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  legal_name  text,
  status      text not null default 'active' check (status in ('active', 'paused', 'invited')),
  is_demo     boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists portal.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  full_name   text,
  brand_id    uuid references portal.brands(id) on delete set null,
  role        text not null check (role in ('admin', 'brand')),
  is_demo     boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists portal.purchase_orders (
  id                    uuid primary key default gen_random_uuid(),
  po_number             text not null,
  brand_id              uuid not null references portal.brands(id) on delete restrict,
  order_date            date not null default current_date,
  delivery_window_start date,
  delivery_window_end   date,
  ordered_units         integer not null default 0,
  accepted_units        integer not null default 0,
  wholesale_total_gbp   numeric(12, 2) not null default 0,
  status                text not null default 'new'
                        check (status in ('new', 'confirmed', 'shipped', 'closed', 'backorder')),
  is_demo               boolean not null default false,
  created_at            timestamptz not null default now(),
  unique (po_number, brand_id, is_demo)
);

create table if not exists portal.purchase_order_lines (
  id              uuid primary key default gen_random_uuid(),
  po_id           uuid not null references portal.purchase_orders(id) on delete cascade,
  asin            text not null,
  sku_title       text,
  units_ordered   integer not null default 0,
  units_accepted  integer not null default 0,
  unit_price_gbp  numeric(12, 2) not null default 0,
  is_demo         boolean not null default false
);

create table if not exists portal.shipments (
  id               uuid primary key default gen_random_uuid(),
  asn_id           text not null,
  brand_id         uuid not null references portal.brands(id) on delete restrict,
  po_id            uuid references portal.purchase_orders(id) on delete set null,
  carrier          text not null default 'DHL',
  tracking_number  text,
  destination_fc   text,
  status           text not null default 'booked'
                   check (status in ('booked', 'in_transit', 'delivered', 'delayed')),
  pod_url          text,
  is_demo          boolean not null default false,
  created_at       timestamptz not null default now()
);

create table if not exists portal.claim_cases (
  id                uuid primary key default gen_random_uuid(),
  claim_id          text not null,
  brand_id          uuid not null references portal.brands(id) on delete restrict,
  type              text not null check (type in ('Shortage', 'Return', 'Co-Op')),
  asin              text,
  reason_code       text,
  amount_gbp        numeric(12, 2) not null default 0,
  resolution_status text not null default 'open'
                    check (resolution_status in ('open', 'disputed', 'recovered', 'written_off')),
  is_demo           boolean not null default false,
  created_at        timestamptz not null default now()
);

create table if not exists portal.catalog_skus (
  id                  uuid primary key default gen_random_uuid(),
  brand_id            uuid not null references portal.brands(id) on delete restrict,
  asin                text,
  product_title       text not null,
  ean_upc             text,
  wholesale_price_gbp numeric(12, 2),
  case_pack_qty       integer,
  carton_weight_kg    numeric(8, 3),
  hs_code             text,
  review_status       text not null default 'Pending Mercenta Review'
                      check (review_status in ('Pending Mercenta Review', 'Approved', 'Rejected')),
  is_demo             boolean not null default false,
  created_at          timestamptz not null default now()
);

create table if not exists portal.admin_emails (
  id           uuid primary key default gen_random_uuid(),
  direction    text not null default 'sent' check (direction in ('sent', 'received')),
  from_email   text not null,
  to_email     text not null,
  subject      text not null,
  body         text,
  template_key text,
  status       text not null default 'queued' check (status in ('queued', 'sent', 'failed')),
  provider_id  text,
  is_demo      boolean not null default false,
  sent_at      timestamptz not null default now()
);

create index if not exists purchase_orders_brand_idx on portal.purchase_orders (brand_id, is_demo);
create index if not exists purchase_orders_status_idx on portal.purchase_orders (status, is_demo);
create index if not exists shipments_brand_idx on portal.shipments (brand_id, is_demo);
create index if not exists claim_cases_brand_idx on portal.claim_cases (brand_id, is_demo);
create index if not exists catalog_skus_brand_idx on portal.catalog_skus (brand_id, is_demo);

-- ======================= ROW LEVEL SECURITY =======================
alter table portal.brands               enable row level security;
alter table portal.profiles             enable row level security;
alter table portal.purchase_orders      enable row level security;
alter table portal.purchase_order_lines enable row level security;
alter table portal.shipments            enable row level security;
alter table portal.claim_cases          enable row level security;
alter table portal.catalog_skus         enable row level security;
alter table portal.admin_emails         enable row level security;

create or replace function portal.is_portal_admin() returns boolean
language sql stable security definer set search_path = portal, public as $$
  select exists (
    select 1 from portal.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.is_demo = false
  );
$$;

create or replace function portal.current_brand_id() returns uuid
language sql stable security definer set search_path = portal, public as $$
  select p.brand_id from portal.profiles p
  where p.id = auth.uid() and p.is_demo = false;
$$;

drop policy if exists profiles_self_select on portal.profiles;
create policy profiles_self_select on portal.profiles for select to authenticated
  using (id = auth.uid() and is_demo = false);

drop policy if exists profiles_admin_all on portal.profiles;
create policy profiles_admin_all on portal.profiles for all to authenticated
  using (portal.is_portal_admin()) with check (portal.is_portal_admin());

drop policy if exists brands_brand_read on portal.brands;
create policy brands_brand_read on portal.brands for select to authenticated
  using (id = portal.current_brand_id() and is_demo = false);

drop policy if exists brands_admin_all on portal.brands;
create policy brands_admin_all on portal.brands for all to authenticated
  using (portal.is_portal_admin() and is_demo = false)
  with check (portal.is_portal_admin() and is_demo = false);

drop policy if exists po_brand_rw on portal.purchase_orders;
create policy po_brand_rw on portal.purchase_orders for all to authenticated
  using (brand_id = portal.current_brand_id() and is_demo = false)
  with check (brand_id = portal.current_brand_id() and is_demo = false);

drop policy if exists po_admin_all on portal.purchase_orders;
create policy po_admin_all on portal.purchase_orders for all to authenticated
  using (portal.is_portal_admin() and is_demo = false)
  with check (portal.is_portal_admin() and is_demo = false);

drop policy if exists pol_brand_rw on portal.purchase_order_lines;
create policy pol_brand_rw on portal.purchase_order_lines for all to authenticated
  using (
    is_demo = false and exists (
      select 1 from portal.purchase_orders po
      where po.id = purchase_order_lines.po_id
        and po.brand_id = portal.current_brand_id()
        and po.is_demo = false
    )
  )
  with check (
    is_demo = false and exists (
      select 1 from portal.purchase_orders po
      where po.id = purchase_order_lines.po_id
        and po.brand_id = portal.current_brand_id()
        and po.is_demo = false
    )
  );

drop policy if exists pol_admin_all on portal.purchase_order_lines;
create policy pol_admin_all on portal.purchase_order_lines for all to authenticated
  using (portal.is_portal_admin() and is_demo = false)
  with check (portal.is_portal_admin() and is_demo = false);

drop policy if exists ship_brand_rw on portal.shipments;
create policy ship_brand_rw on portal.shipments for all to authenticated
  using (brand_id = portal.current_brand_id() and is_demo = false)
  with check (brand_id = portal.current_brand_id() and is_demo = false);

drop policy if exists ship_admin_all on portal.shipments;
create policy ship_admin_all on portal.shipments for all to authenticated
  using (portal.is_portal_admin() and is_demo = false)
  with check (portal.is_portal_admin() and is_demo = false);

drop policy if exists claim_brand_rw on portal.claim_cases;
create policy claim_brand_rw on portal.claim_cases for all to authenticated
  using (brand_id = portal.current_brand_id() and is_demo = false)
  with check (brand_id = portal.current_brand_id() and is_demo = false);

drop policy if exists claim_admin_all on portal.claim_cases;
create policy claim_admin_all on portal.claim_cases for all to authenticated
  using (portal.is_portal_admin() and is_demo = false)
  with check (portal.is_portal_admin() and is_demo = false);

drop policy if exists sku_brand_rw on portal.catalog_skus;
create policy sku_brand_rw on portal.catalog_skus for all to authenticated
  using (brand_id = portal.current_brand_id() and is_demo = false)
  with check (brand_id = portal.current_brand_id() and is_demo = false);

drop policy if exists sku_admin_all on portal.catalog_skus;
create policy sku_admin_all on portal.catalog_skus for all to authenticated
  using (portal.is_portal_admin() and is_demo = false)
  with check (portal.is_portal_admin() and is_demo = false);

-- mail: admin only, never demo rows for a real session
drop policy if exists mail_admin_all on portal.admin_emails;
create policy mail_admin_all on portal.admin_emails for all to authenticated
  using (portal.is_portal_admin() and is_demo = false)
  with check (portal.is_portal_admin() and is_demo = false);

-- ============================ GRANTS ============================
revoke all on schema portal from anon;
revoke all on all tables in schema portal from anon;

grant usage on schema portal to authenticated;
grant select, insert, update, delete on all tables in schema portal to authenticated;
grant execute on all functions in schema portal to authenticated;

-- service_role is the ONLY role permitted to read demo rows (RLS bypass).
-- Supabase does not grant USAGE on a NEW schema automatically, so without these lines
-- every Demo Mode read fails with "permission denied for schema portal".
grant usage on schema portal to service_role;
grant select, insert, update, delete on all tables in schema portal to service_role;
grant execute on all functions in schema portal to service_role;
-- ==================== PHASE 2: ASIN -> BRAND MAPPING ====================
-- One ASIN belongs to exactly ONE brand. Enforced by the database, not by the UI.
create unique index if not exists catalog_skus_asin_uidx
  on portal.catalog_skus (upper(asin))
  where asin is not null;

-- Amazon purchase orders whose line items cannot be attributed to a single brand.
-- Nobody but an admin may ever see these, so no partner is shown another brand's data.
create table if not exists portal.quarantine_orders (
  id                 uuid primary key default gen_random_uuid(),
  po_number          text not null,
  amazon_order_date  date,
  reason             text not null,
  payload            jsonb not null,
  is_demo            boolean not null default false,
  created_at         timestamptz not null default now(),
  unique (po_number, is_demo)
);

alter table portal.quarantine_orders enable row level security;

drop policy if exists quarantine_admin_all on portal.quarantine_orders;
create policy quarantine_admin_all on portal.quarantine_orders for all to authenticated
  using (portal.is_portal_admin() and is_demo = false)
  with check (portal.is_portal_admin() and is_demo = false);

-- grants for the new table (the "all tables" grant above ran before it existed)
revoke all on portal.quarantine_orders from anon;
grant select, insert, update, delete on portal.quarantine_orders to authenticated;
grant select, insert, update, delete on portal.quarantine_orders to service_role;