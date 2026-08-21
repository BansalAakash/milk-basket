import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";
import { syncDeliveries } from "@/lib/deliveries";
import type {
  DeliveryModel as Delivery,
  SubscriptionModel as Subscription,
  ProductModel as Product,
} from "@/generated/prisma/models";

type DeliveryWithRels = Delivery & {
  subscription: Subscription & { product: Product };
};

const fmtDay = (d: Date) =>
  d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

export default async function DeliveriesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  await syncDeliveries(session.user.id);

  const deliveries: DeliveryWithRels[] = await prisma.delivery.findMany({
    where: { subscription: { userId: session.user.id } },
    include: { subscription: { include: { product: true } } },
    orderBy: { date: "desc" },
  });

  // group by "June 2026" style month labels, newest first
  const months = new Map<string, DeliveryWithRels[]>();
  for (const d of deliveries) {
    const label = d.date.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
    const list = months.get(label);
    if (list) list.push(d);
    else months.set(label, [d]);
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 space-y-8">
      <header className="animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)]">
        <h1 className="text-3xl font-semibold tracking-tight dark:text-purple-100">Your deliveries</h1>
        <p className="text-zinc-600 dark:text-purple-200/70 mt-1">
          Every drop, accounted for — grouped by month.
        </p>
      </header>

      {deliveries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-purple-900/50 p-12 text-center text-zinc-500 dark:text-purple-300/60 bg-white/50 dark:bg-[#181028]/40 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]">
          No deliveries yet —{" "}
          <Link href="/" className="underline text-sky-700 dark:text-purple-400">
            subscribe to a product
          </Link>{" "}
          and they&apos;ll start appearing daily.
        </div>
      ) : (
        Array.from(months.entries()).map(([label, list], mi) => {
          const monthTotal = list.reduce((sum, d) => sum + d.amount, 0);
          return (
            <section
              key={label}
              style={{ animationDelay: `${60 + mi * 60}ms` }}
              className="rounded-2xl bg-white/80 dark:bg-[#1a112c]/75 backdrop-blur border border-zinc-200/70 dark:border-purple-900/40 p-6 shadow-sm animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]"
            >
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold dark:text-purple-100">{label}</h2>
                <span className="text-sm text-zinc-500 dark:text-purple-300/60">
                  {list.length} deliver{list.length === 1 ? "y" : "ies"} ·{" "}
                  <span className="font-medium text-zinc-700 dark:text-purple-200">
                    {formatPrice(monthTotal)}
                  </span>
                </span>
              </div>
              <ul className="divide-y divide-zinc-100 dark:divide-purple-900/40">
                {list.map((d) => (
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
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
