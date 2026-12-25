/**
 * One-shot (idempotent) import: legacy JSON orders (data/orders.json) → PostgreSQL.
 * Usage: npm run db:orders-import
 * Existing orderNumbers are skipped, so it is safe to re-run.
 */
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { getLegacyJsonOrders, saveOrder } from "../src/lib/db";

async function main() {
  const orders = await getLegacyJsonOrders();
  let imported = 0;
  let skipped = 0;
  for (const order of orders) {
    const existing = await prisma.order.findUnique({
      where: { orderNumber: order.orderNumber },
      select: { id: true },
    });
    if (existing) {
      skipped += 1;
      continue;
    }
    await saveOrder(order);
    imported += 1;
    console.log(`imported ${order.orderNumber} (${order.status})`);
  }
  console.log(`done: imported=${imported} skipped=${skipped}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
