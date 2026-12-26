alter table public.restaurant
  add column if not exists google_rating numeric(2, 1) not null default 4.8,
  add column if not exists google_review_count integer not null default 376,
  add column if not exists google_listing_url text,
  add column if not exists google_write_review_url text;