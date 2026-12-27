-- Pizzeria Adria CMS schema (Neon Postgres)
-- Plain SQL equivalent of supabase/migrations without RLS, auth.users, or storage.* objects.

create extension if not exists "pgcrypto";

create table if not exists public.restaurant (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Restaurant',
  tagline text,
  story text,
  phone text,
  email text,
  address_line text,
  city text,
  postal_code text,
  country text not null default 'Deutschland',
  latitude double precision,
  longitude double precision,
  maps_url text,
  social_instagram text,
  social_facebook text,
  impressum_content text,
  datenschutz_content text,
  agb_content text,
  show_notices boolean not null default true,
  show_daily_menu boolean not null default false,
  about_image_path text,
  about_detail_image_path text,
  promo_modal_enabled boolean not null default false,
  promo_modal_image_path text,
  promo_modal_link_url text,
  google_rating numeric(2, 1) not null default 4.8,
  google_review_count integer not null default 376,
  google_listing_url text,
  google_write_review_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_category (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurant (id) on delete cascade,
  name text not null,
  description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.menu_item (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.menu_category (id) on delete cascade,
  name text not null,
  description text,
  price_cents int not null check (price_cents >= 0),
  image_path text,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  sort_order int not null default 0,
  item_number text,
  allergens text,
  additives text,
  vat_rate integer not null default 7 check (vat_rate in (7, 19)),
  is_pickup_available boolean not null default true,
  is_delivery_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.modifier_group (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurant (id) on delete cascade,
  name text not null,
  description text,
  is_required boolean not null default false,
  min_select int not null default 0 check (min_select >= 0),
  max_select int not null default 1 check (max_select >= 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.modifier_option (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.modifier_group (id) on delete cascade,
  name text not null,
  price_cents int not null default 0 check (price_cents >= 0),
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_item_modifier_group (
  menu_item_id uuid not null references public.menu_item (id) on delete cascade,
  group_id uuid not null references public.modifier_group (id) on delete cascade,
  sort_order int not null default 0,
  primary key (menu_item_id, group_id)
);

create table if not exists public.delivery_zone (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurant (id) on delete cascade,
  name text not null,
  postal_code text,
  fee_cents int not null default 0 check (fee_cents >= 0),
  min_order_cents int not null default 0 check (min_order_cents >= 0),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ordering_settings (
  restaurant_id uuid primary key references public.restaurant (id) on delete cascade,
  ordering_enabled boolean not null default false,
  pickup_enabled boolean not null default true,
  delivery_enabled boolean not null default true,
  default_pickup_minutes int not null default 20 check (default_pickup_minutes > 0),
  default_delivery_minutes int not null default 45 check (default_delivery_minutes > 0),
  slot_interval_minutes int not null default 15 check (slot_interval_minutes > 0),
  min_order_cents int not null default 0 check (min_order_cents >= 0),
  allow_preorders boolean not null default false,
  pause_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customer_order (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurant (id) on delete cascade,
  order_number text not null,
  public_token text not null,
  status text not null default 'pending',
  fulfillment_type text not null,
  requested_time_type text not null,
  requested_for timestamptz,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  delivery_street text,
  delivery_house_number text,
  delivery_postal_code text,
  delivery_city text,
  delivery_floor_notes text,
  delivery_zone_id uuid references public.delivery_zone (id) on delete set null,
  payment_method text not null,
  subtotal_cents int not null check (subtotal_cents >= 0),
  delivery_fee_cents int not null default 0 check (delivery_fee_cents >= 0),
  total_cents int not null check (total_cents >= 0),
  customer_notes text,
  estimated_minutes int,
  rejection_reason text,
  confirmation_email_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (restaurant_id, order_number),
  unique (public_token)
);

create index if not exists customer_order_restaurant_created_idx
  on public.customer_order (restaurant_id, created_at desc);

create table if not exists public.table_reservation (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurant (id) on delete cascade,
  reservation_number text not null,
  public_token text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'declined', 'cancelled', 'completed')),
  reservation_date date not null,
  reservation_time time not null,
  party_size integer not null check (party_size between 1 and 20),
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  notes text,
  admin_note text,
  confirmation_email_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_table_reservation_date_time
  on public.table_reservation (restaurant_id, reservation_date, reservation_time);

create index if not exists idx_table_reservation_status_created
  on public.table_reservation (restaurant_id, status, created_at desc);

create table if not exists public.order_item (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.customer_order (id) on delete cascade,
  menu_item_id uuid references public.menu_item (id) on delete set null,
  item_number_snapshot text,
  name_snapshot text not null,
  unit_price_cents int not null check (unit_price_cents >= 0),
  vat_rate_snapshot int not null check (vat_rate_snapshot in (7, 19)),
  quantity int not null check (quantity > 0),
  item_notes text
);

create table if not exists public.order_item_modifier (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_item (id) on delete cascade,
  group_name_snapshot text not null,
  option_name_snapshot text not null,
  price_cents_snapshot int not null default 0 check (price_cents_snapshot >= 0)
);

create table if not exists public.opening_hours (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurant (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  open_time time,
  close_time time,
  second_open_time time,
  second_close_time time,
  is_closed boolean not null default false,
  unique (restaurant_id, day_of_week)
);

create table if not exists public.notice (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurant (id) on delete cascade,
  title text not null,
  body text,
  starts_on date,
  ends_on date,
  is_active boolean not null default true,
  kind text not null default 'strip',
  image_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notice_restaurant_kind_idx
  on public.notice (restaurant_id, kind, created_at desc);

create table if not exists public.gallery_image (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurant (id) on delete cascade,
  storage_path text not null,
  caption text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.review (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurant (id) on delete cascade,
  quote text not null,
  name text not null,
  detail text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists review_restaurant_sort_idx
  on public.review (restaurant_id, sort_order, created_at desc);

create table if not exists public.promo_poster (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurant (id) on delete cascade,
  storage_path text not null,
  link_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists promo_poster_restaurant_created_idx
  on public.promo_poster (restaurant_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists restaurant_updated on public.restaurant;
create trigger restaurant_updated
before update on public.restaurant
for each row execute function public.set_updated_at();

drop trigger if exists menu_item_updated on public.menu_item;
create trigger menu_item_updated
before update on public.menu_item
for each row execute function public.set_updated_at();

drop trigger if exists notice_updated on public.notice;
create trigger notice_updated
before update on public.notice
for each row execute function public.set_updated_at();

drop trigger if exists promo_poster_updated on public.promo_poster;
create trigger promo_poster_updated
before update on public.promo_poster
for each row execute function public.set_updated_at();

drop trigger if exists modifier_group_updated on public.modifier_group;
create trigger modifier_group_updated
before update on public.modifier_group
for each row execute function public.set_updated_at();

drop trigger if exists modifier_option_updated on public.modifier_option;
create trigger modifier_option_updated
before update on public.modifier_option
for each row execute function public.set_updated_at();

drop trigger if exists delivery_zone_updated on public.delivery_zone;
create trigger delivery_zone_updated
before update on public.delivery_zone
for each row execute function public.set_updated_at();

drop trigger if exists ordering_settings_updated on public.ordering_settings;
create trigger ordering_settings_updated
before update on public.ordering_settings
for each row execute function public.set_updated_at();

drop trigger if exists customer_order_updated on public.customer_order;
create trigger customer_order_updated
before update on public.customer_order
for each row execute function public.set_updated_at();

drop trigger if exists table_reservation_updated on public.table_reservation;
create trigger table_reservation_updated
before update on public.table_reservation
for each row execute function public.set_updated_at();

insert into public.restaurant (name, tagline)
values ('Pizzeria Adria', 'Authentic Italian cuisine')
on conflict do nothing;