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
  show_notices boolean not null default true,
  show_daily_menu boolean not null default false,
  about_image_path text,
  about_detail_image_path text,
  promo_modal_enabled boolean not null default false,
  promo_modal_image_path text,
  promo_modal_link_url text,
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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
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

insert into public.restaurant (name, tagline)
values ('Pizzeria Adria', 'Authentic Italian cuisine')
on conflict do nothing;