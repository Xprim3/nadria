-- PayPal Business Checkout (additive; existing cash orders unchanged)

alter table public.customer_order
  add column if not exists payment_status text not null default 'unpaid';

alter table public.customer_order drop constraint if exists customer_order_payment_status_check;
alter table public.customer_order
  add constraint customer_order_payment_status_check
  check (
    payment_status in (
      'unpaid', 'pending', 'paid', 'failed', 'refunded', 'partially_refunded'
    )
  );

alter table public.customer_order
  add column if not exists paypal_order_id text;

alter table public.customer_order
  add column if not exists paypal_capture_id text;

alter table public.customer_order
  add column if not exists paid_at timestamptz;

alter table public.customer_order
  add column if not exists refunded_cents integer not null default 0;

alter table public.customer_order drop constraint if exists customer_order_refunded_cents_check;
alter table public.customer_order
  add constraint customer_order_refunded_cents_check check (refunded_cents >= 0);

create unique index if not exists customer_order_paypal_order_id_key
  on public.customer_order (paypal_order_id)
  where paypal_order_id is not null;

create unique index if not exists customer_order_paypal_capture_id_key
  on public.customer_order (paypal_capture_id)
  where paypal_capture_id is not null;

create index if not exists customer_order_payment_status_pending_created_at_idx
  on public.customer_order (payment_status, created_at)
  where payment_status = 'pending';

create table if not exists public.payment_event (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null unique,
  event_type text not null,
  order_id uuid references public.customer_order (id) on delete set null,
  payload jsonb not null,
  received_at timestamptz not null default now()
);