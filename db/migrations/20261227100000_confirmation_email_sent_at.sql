-- Track successful customer confirmation emails (accept only; never blocks accept).

alter table public.customer_order
  add column if not exists confirmation_email_sent_at timestamptz;

alter table public.table_reservation
  add column if not exists confirmation_email_sent_at timestamptz;
