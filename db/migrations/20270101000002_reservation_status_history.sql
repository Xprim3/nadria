create table if not exists public.reservation_status_history (
  id bigint generated always as identity primary key,
  reservation_id uuid not null references public.table_reservation(id) on delete cascade,
  previous_status text not null,
  next_status text not null,
  changed_by text not null,
  changed_at timestamptz not null default now(),
  check (previous_status <> next_status)
);
create index if not exists reservation_status_history_lookup
  on public.reservation_status_history(reservation_id, id);
