-- Stop on existing duplicate references. Never renumber historical bookings here.
create unique index if not exists table_reservation_restaurant_number_key
  on public.table_reservation (restaurant_id, reservation_number);

create table if not exists public.checkout_rate_limit (
  key text primary key,
  attempts integer not null,
  expires_at timestamptz not null
);
create index if not exists checkout_rate_limit_expiry
  on public.checkout_rate_limit (expires_at);
