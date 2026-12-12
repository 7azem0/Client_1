import { NextResponse } from "next/server";
import { getOrder } from "@/lib/db";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await ctx.params;
  const order = await getOrder(orderNumber);
  if (!order) {
    return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  }
  return NextResponse.json({
    ok: true,
    order: {
      orderNumber: order.orderNumber,
      status: order.status,
      total: order.total,
      subtotal: order.subtotal,
      shipping: order.shipping,
      currency: order.currency,
      createdAt: order.createdAt,
      customerName: order.customer.name,
      payment: order.customer.payment,
      items: order.items,
      timeline: order.timeline,
    },
  });
}
