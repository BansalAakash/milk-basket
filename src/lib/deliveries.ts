import { prisma } from "@/lib/prisma";
import { addDays, toDateKey } from "@/lib/format";

export function utcToday(): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/**
 * Materialize Delivery rows for a user's active subscriptions: one row per
 * day from the subscription start through today, minus skipped dates.
 * Past days are "delivered", today is "pending". Idempotent — safe to call
 * on every dashboard view.
 */
export async function syncDeliveries(userId: string): Promise<void> {
  const today = utcToday();
  const subs = await prisma.subscription.findMany({
    where: { userId, active: true },
    include: { product: true, skipDates: true },
  });

  const rows: {
    subscriptionId: string;
    date: Date;
    status: string;
    amount: number;
  }[] = [];

  for (const sub of subs) {
    const skips = new Set(sub.skipDates.map((s) => toDateKey(s.date)));
    let start = new Date(sub.startDate);
    start.setUTCHours(0, 0, 0, 0);
    // safety cap so a very old subscription can't generate unbounded rows
    const floor = addDays(today, -366);
    if (start < floor) start = floor;

    for (let d = start; d <= today; d = addDays(d, 1)) {
      if (skips.has(toDateKey(d))) continue;
      rows.push({
        subscriptionId: sub.id,
        date: d,
        status: d < today ? "delivered" : "pending",
        amount: sub.product.pricePerUnit * sub.quantity,
      });
    }
  }

  if (rows.length > 0) {
    await prisma.delivery.createMany({ data: rows, skipDuplicates: true });
  }
  // settle yesterday's (and older) pending rows from earlier visits
  await prisma.delivery.updateMany({
    where: { subscription: { userId }, status: "pending", date: { lt: today } },
    data: { status: "delivered" },
  });
}

export async function getMonthDeliveries(userId: string) {
  const today = utcToday();
  const monthStart = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)
  );
  const nextMonthStart = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1)
  );
  return prisma.delivery.findMany({
    where: {
      subscription: { userId },
      date: { gte: monthStart, lt: nextMonthStart },
    },
    include: { subscription: { include: { product: true } } },
    orderBy: { date: "desc" },
  });
}
