import { firstRow, type Sql } from "@/lib/db";
import type { BoardQuery, BookingPage } from "./board";

// Return summaries and one bounded page from the same database snapshot.
// Never include public tokens or email delivery state in the result.
export async function loadBookingPage(sql: Sql, q: BoardQuery) {
  const view = q.search ? "search" : q.view;
  const result = await sql`
 with venue as (select id from restaurant limit 1),
 bookings as materialized (
  select id,reservation_number,reservation_date,reservation_time,party_size,customer_name,
  customer_phone,customer_email,notes,admin_note,status,created_at,updated_at,
  case
   when status='pending' then 'queue'
   when status='confirmed' and reservation_date >= (now() at time zone 'Europe/Berlin')::date then 'confirmed'
   when status in ('completed','declined','cancelled') and
     (coalesce((select h.changed_at from reservation_status_history h
       where h.reservation_id=table_reservation.id order by h.id desc limit 1),
       updated_at) at time zone 'Europe/Berlin')::date = (now() at time zone 'Europe/Berlin')::date then 'finished'
   else 'history'
  end as bucket
  from table_reservation where restaurant_id=(select id from venue)
 ),
 matched as not materialized (
  select * from bookings where
   case when ${q.search}::text <> '' then
    strpos(lower(concat_ws(' ',customer_name,customer_email,reservation_number)),lower(${q.search}::text))>0
    or strpos(regexp_replace(customer_phone,'[^0-9+]','','g'), ${q.search.replace(/[\s()-]/g, "") || "!"}::text)>0
   when ${view}::text='overview' then bucket in ('queue','confirmed')
   when ${view}::text <> 'day' then bucket=${view}::text
   else reservation_date=${q.date}::date and
    (${q.status}::text='all' or status=${q.status}::text or
     (${q.status}::text='active' and status in ('pending','confirmed'))) end
 ),
 page_rows as (
  select m.*,m.updated_at::text as version,row_number() over (order by case when ${view}::text in ('overview','queue') and status='pending' then created_at end desc nulls last,
   case when ${view}::text='history' then reservation_date end desc,
   case when ${view}::text='history' then reservation_time end desc,
   reservation_date,reservation_time,id) as position
  from matched m order by position limit ${q.size} offset ${(q.page - 1) * q.size}
 )
 select
 (select count(*)::int from matched) as total,
 (select count(*)::int from bookings where status='pending') as "pendingCount",
 (select count(*)::int from bookings where bucket='confirmed') as "confirmedCount",
 (select count(*)::int from bookings where bucket='finished') as "finishedCount",
 (select max(created_at) from bookings where status='pending') as latest,
 (select count(*)::int from bookings where reservation_date=${q.date}::date and status in ('pending','confirmed')) as active,
 (select coalesce(sum(party_size),0)::int from bookings where reservation_date=${q.date}::date and status='confirmed') as guests,
 (select coalesce(jsonb_agg((to_jsonb(p)-'position'-'bucket') || jsonb_build_object('changes',
    (select jsonb_agg(jsonb_build_object('from',h.previous_status,'to',h.next_status,
      'at',h.changed_at,'by',h.changed_by) order by h.id desc)
     from reservation_status_history h where h.reservation_id=p.id)) order by position),'[]'::jsonb) from page_rows p) as reservations
 `;
  const page = firstRow<BookingPage>(result);
  if (!page) throw new Error("Missing booking page");
  return page;
}
