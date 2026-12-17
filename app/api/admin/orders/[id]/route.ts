import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-api";
import { firstRow, requireSql } from "@/lib/db";
import {
  canTransition,
  nextStatusForFulfillment,
  parseOrderStatus,
} from "@/lib/ordering/status";
import type { FulfillmentType } from "@/lib/ordering/types";

type Params = { params: Promise<{ id: string }> };

type PatchBody = {
  action: "accept" | "reject" | "advance";
  estimatedMinutes?: number;
  rejectionReason?: string;
  target?: "preparing" | "ready" | "complete";
};

export async function PATCH(request: Request, { params }: Params) {
  const authResult = await requireAdminSession();
  if ("error" in authResult) return authResult.error;

  const { id } = await params;
  let body: PatchBody;
  try {
    body = (await request.json()) as PatchBody;
  } catch {
    return NextResponse.json({ error: "Invalid body." }, { status: 400 });
  }

  const sql = requireSql();
  const existing = firstRow<{
    id: string;
    status: string;
    fulfillment_type: string;
  }>(
    await sql`
      select id, status, fulfillment_type
      from customer_order
      where id = ${id}
      limit 1
    `,
  );
  if (!existing) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const current = parseOrderStatus(existing.status);
  if (!current) {
    return NextResponse.json({ error: "Invalid order state." }, { status: 409 });
  }

  const fulfillment = existing.fulfillment_type as FulfillmentType;

  if (body.action === "accept") {
    const minutes = Number(body.estimatedMinutes);
    if (!Number.isFinite(minutes) || minutes <= 0) {
      return NextResponse.json({ error: "Estimated minutes required." }, { status: 400 });
    }
    if (!canTransition(current, "confirmed")) {
      return NextResponse.json({ error: "Cannot accept this order." }, { status: 409 });
    }
    await sql`
      update customer_order
      set status = 'confirmed', estimated_minutes = ${Math.round(minutes)}, rejection_reason = null
      where id = ${id}
    `;
    return NextResponse.json({ ok: true, status: "confirmed" });
  }

  if (body.action === "reject") {
    const reason = body.rejectionReason?.trim();
    if (!reason) {
      return NextResponse.json({ error: "Rejection reason required." }, { status: 400 });
    }
    if (!canTransition(current, "cancelled")) {
      return NextResponse.json({ error: "Cannot reject this order." }, { status: 409 });
    }
    await sql`
      update customer_order
      set status = 'cancelled', rejection_reason = ${reason}
      where id = ${id}
    `;
    return NextResponse.json({ ok: true, status: "cancelled" });
  }

  if (body.action === "advance") {
    const target = body.target;
    if (!target) {
      return NextResponse.json({ error: "Missing target." }, { status: 400 });
    }
    const next = nextStatusForFulfillment(fulfillment, target);
    if (!next || !canTransition(current, next)) {
      return NextResponse.json({ error: "Invalid transition." }, { status: 409 });
    }
    await sql`
      update customer_order set status = ${next} where id = ${id}
    `;
    return NextResponse.json({ ok: true, status: next });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}