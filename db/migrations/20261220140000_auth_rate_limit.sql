-- Durable login rate limiting (additive; app falls back to in-memory if missing)

create table if not exists public.auth_rate_limit (
  key text primary key,
  attempts integer not null default 0,
  window_start timestamptz not null default now(),
  locked_until timestamptz
);

create index if not exists auth_rate_limit_locked_until_idx
  on public.auth_rate_limit (locked_until)
  where locked_until is not null;