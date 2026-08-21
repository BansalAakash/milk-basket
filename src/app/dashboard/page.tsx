import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice, toDateKey, addDays } from "@/lib/format";
import { updateAddress } from "@/lib/actions";
import { syncDeliveries, getMonthDeliveries, utcToday } from "@/lib/deliveries";
import { SubmitButton } from "@/components/SubmitButton";
import type {
  SubscriptionModel as Subscription,
  ProductModel as Product,
  SkipDateModel as SkipDate,
  DeliveryModel as Delivery,
} from "@/generated/prisma/models";
import { MilkGlass } from "@/components/MilkGlass";

type SubWithRels = Subscription & { product: Product; skipDates: SkipDate[] };
type DeliveryWithRels = Delivery & {
  subscription: Subscription & { product: Product };
};

function nextDeliveryDate(subs: SubWithRels[], today: Date): Date | null {
  for (let i = 1; i <= 30; i++) {
    const d = addDays(today, i);
    const key = toDateKey(d);
    for (const s of subs) {
      const start = new Date(s.startDate);
      start.setUTCHours(0, 0, 0, 0);
      if (start <= d && !s.skipDates.some((sk) => toDateKey(sk.date) === key)) {
        return d;
      }
    }
  }
  return null;
}

const fmtDay = (d: Date) =>
  d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

export default async function Dashboard() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  await syncDeliveries(session.user.id);

  const [user, subs, deliveries] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.user.id } }),
    prisma.subscription.findMany({
      where: { userId: session.user.id, active: true },
      include: { product: true, skipDates: true },
      orderBy: { createdAt: "desc" },
    }),
    getMonthDeliveries(session.user.id),
  ]);

  const today = utcToday();
  const monthTotal = deliveries.reduce(
    (sum: number, d: DeliveryWithRels) => sum + d.amount,
    0
  );
  const nextDelivery = nextDeliveryDate(subs, today);
  const recentDeliveries = deliveries.slice(0, 7);

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 space-y-10">
      <section className="animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)]">
        <h1 className="text-3xl font-semibold tracking-tight dark:text-purple-100">Your dashboard</h1>
        <p className="text-zinc-600 dark:text-purple-200/70 mt-1">{user?.email}</p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <Link
            href="/dashboard/orders"
            className="rounded-full border border-zinc-300 dark:border-purple-800/60 dark:text-purple-200 px-3 py-1 hover:border-sky-400 dark:hover:border-purple-400 hover:text-sky-700 dark:hover:text-purple-300 dark:hover:bg-purple-900/30"
          >
            📦 Orders
          </Link>
          <Link
            href="/dashboard/deliveries"
            className="rounded-full border border-zinc-300 dark:border-purple-800/60 dark:text-purple-200 px-3 py-1 hover:border-sky-400 dark:hover:border-purple-400 hover:text-sky-700 dark:hover:text-purple-300 dark:hover:bg-purple-900/30"
          >
            🚚 All deliveries
          </Link>
          <Link
            href="/cart"
            className="rounded-full border border-zinc-300 dark:border-purple-800/60 dark:text-purple-200 px-3 py-1 hover:border-sky-400 dark:hover:border-purple-400 hover:text-sky-700 dark:hover:text-purple-300 dark:hover:bg-purple-900/30"
          >
            🛒 Cart
          </Link>
        </div>
      </section>

      <section
        style={{ animationDelay: "60ms" }}
        className="rounded-2xl bg-white/80 dark:bg-[#1a112c]/75 backdrop-blur border border-zinc-200/70 dark:border-purple-900/40 p-6 shadow-sm animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        <h2 className="font-semibold mb-4 flex items-center gap-2 dark:text-purple-100">
          <span>📍</span> Delivery details
        </h2>
        <form action={updateAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            name="name"
            defaultValue={user?.name ?? ""}
            placeholder="Full name"
            className="rounded-xl border border-zinc-300 dark:border-purple-800/60 dark:bg-[#150e23] dark:text-purple-100 placeholder:dark:text-purple-300/40 px-3 py-2.5"
          />
          <input
            name="phone"
            defaultValue={user?.phone ?? ""}
            placeholder="Phone"
            className="rounded-xl border border-zinc-300 dark:border-purple-800/60 dark:bg-[#150e23] dark:text-purple-100 placeholder:dark:text-purple-300/40 px-3 py-2.5"
          />
          <textarea
            name="address"
            defaultValue={user?.address ?? ""}
            placeholder="Delivery address"
            className="rounded-xl border border-zinc-300 dark:border-purple-800/60 dark:bg-[#150e23] dark:text-purple-100 placeholder:dark:text-purple-300/40 px-3 py-2.5 sm:col-span-2 resize-none"
            rows={2}
          />
          <SubmitButton
            pendingText="Saving…"
            className="sm:col-span-2 w-full py-2.5"
          >
            Save details
          </SubmitButton>
        </form>
      </section>

      <section
        style={{ animationDelay: "120ms" }}
        className="animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold dark:text-purple-100">Your subscriptions</h2>
          <Link href="/" className="text-sm text-sky-700 dark:text-purple-400 hover:underline">
            Browse catalog →
          </Link>
        </div>
        {subs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-purple-900/50 p-10 text-center text-zinc-500 dark:text-purple-300/60 bg-white/50 dark:bg-[#181028]/40">
            No active subscriptions yet.
          </div>
        ) : (
          <ul className="space-y-3">
            {subs.map((s: SubWithRels, i: number) => (
              <li
                key={s.id}
                style={{ animationDelay: `${180 + i * 40}ms` }}
                className="rounded-2xl bg-white/80 dark:bg-[#1a112c]/75 backdrop-blur border border-zinc-200/70 dark:border-purple-900/40 p-4 flex items-center justify-between hover:shadow-md hover:border-sky-200 dark:hover:border-purple-600/70 dark:hover:shadow-purple-950/40 hover:-translate-y-0.5 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]"
              >
                <div className="flex items-center gap-3">
                  <MilkGlass size="md" />
                  <div>
                    <div className="font-semibold dark:text-purple-100">
                      {s.product.name} × {s.quantity}
                    </div>
                    <div className="text-sm text-zinc-500 dark:text-purple-300/60">
                      {formatPrice(s.product.pricePerUnit * s.quantity)} / day ·{" "}
                      {s.skipDates.length} skip
                      {s.skipDates.length === 1 ? "" : "s"}
                    </div>
                  </div>
                </div>
                <Link
                  href={`/dashboard/subscriptions/${s.id}`}
                  className="text-sm text-sky-700 dark:text-purple-400 hover:underline"
                >
                  Manage →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {(deliveries.length > 0 || subs.length > 0) && (
        <section
          style={{ animationDelay: "180ms" }}
          className="rounded-2xl bg-white/80 dark:bg-[#1a112c]/75 backdrop-blur border border-zinc-200/70 dark:border-purple-900/40 p-6 shadow-sm animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2 dark:text-purple-100">
              <span>🧾</span> Deliveries &amp; billing
            </h2>
            <span className="text-sm text-zinc-500 dark:text-purple-300/60">
              {today.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              })}{" "}
              ·{" "}
              <Link
                href="/dashboard/deliveries"
                className="text-sky-700 dark:text-purple-400 hover:underline"
              >
                View all →
              </Link>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
            <div className="rounded-xl bg-sky-50 dark:bg-purple-950/60 border border-sky-100 dark:border-purple-900/60 p-4">
              <div className="text-xs uppercase tracking-wide text-sky-700 dark:text-purple-300 mb-1">
                Bill so far
              </div>
              <div className="text-2xl font-semibold tracking-tight dark:text-purple-50">
                {formatPrice(monthTotal)}
              </div>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-[#150e23] border border-zinc-100 dark:border-purple-900/40 p-4">
              <div className="text-xs uppercase tracking-wide text-zinc-500 dark:text-purple-300/60 mb-1">
                Deliveries
              </div>
              <div className="text-2xl font-semibold tracking-tight dark:text-purple-50">
                {deliveries.length}
              </div>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-[#150e23] border border-zinc-100 dark:border-purple-900/40 p-4">
              <div className="text-xs uppercase tracking-wide text-zinc-500 dark:text-purple-300/60 mb-1">
                Next delivery
              </div>
              <div className="text-2xl font-semibold tracking-tight dark:text-purple-50">
                {nextDelivery ? fmtDay(nextDelivery) : "—"}
              </div>
            </div>
          </div>

          {recentDeliveries.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-purple-300/60">
              No deliveries yet this month — they&apos;ll show up here each day.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-purple-900/40">
              {recentDeliveries.map((d: DeliveryWithRels) => (
                <li key={d.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <span className="text-zinc-500 dark:text-purple-300/60 w-16">{fmtDay(d.date)}</span>
                    <span className="dark:text-purple-100">
                      {d.subscription.product.name} × {d.subscription.quantity}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-medium dark:text-purple-100">{formatPrice(d.amount)}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        d.status === "pending"
                          ? "bg-sky-100 dark:bg-purple-950/80 text-sky-700 dark:text-purple-300 dark:border dark:border-purple-800/60"
                          : "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 dark:border dark:border-emerald-800/40"
                      }`}
                    >
                      {d.status === "pending" ? "Today" : "Delivered"}
                    </span>
                  </div>
                </li>
              ))}
              {deliveries.length > recentDeliveries.length && (
                <li className="pt-3 text-xs text-zinc-500 dark:text-purple-300/60">
                  + {deliveries.length - recentDeliveries.length} more this month
                </li>
              )}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
