import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";
import type {
  OrderModel as Order,
  OrderItemModel as OrderItem,
} from "@/generated/prisma/models";

type OrderWithItems = Order & { items: OrderItem[] };

const STATUS_STYLES: Record<string, string> = {
  paid: "bg-sky-100 dark:bg-purple-950/80 text-sky-700 dark:text-purple-300 dark:border dark:border-purple-800/60",
  delivered:
    "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 dark:border dark:border-emerald-800/40",
  cancelled: "bg-zinc-100 dark:bg-purple-950/40 text-zinc-500 dark:text-purple-300/50",
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ placed?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const { placed } = await searchParams;

  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 space-y-8">
      <header className="animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)]">
        <h1 className="text-3xl font-semibold tracking-tight dark:text-purple-100">Your orders</h1>
        <p className="text-zinc-600 dark:text-purple-200/70 mt-1">
          One-time purchases, separate from your daily subscriptions.
        </p>
      </header>

      {placed && (
        <p className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300 px-4 py-3 text-sm animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)]">
          🎉 Order placed! It&apos;ll arrive with your next delivery.
        </p>
      )}

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-purple-900/50 p-12 text-center text-zinc-500 dark:text-purple-300/60 bg-white/50 dark:bg-[#181028]/40 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]">
          No orders yet.{" "}
          <Link href="/" className="underline text-sky-700 dark:text-purple-400">
            Browse the shop
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {orders.map((order: OrderWithItems, i: number) => (
            <li
              key={order.id}
              style={{ animationDelay: `${60 + i * 40}ms` }}
              className={`rounded-2xl bg-white/80 dark:bg-[#1a112c]/75 backdrop-blur border p-5 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both] ${
                order.id === placed
                  ? "border-emerald-300 dark:border-emerald-800/80"
                  : "border-zinc-200/70 dark:border-purple-900/40"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm text-zinc-500 dark:text-purple-300/60">
                  {order.createdAt.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}{" "}
                  · #{order.id.slice(-6)}
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${
                    STATUS_STYLES[order.status] ?? STATUS_STYLES.paid
                  }`}
                >
                  {order.status}
                </span>
              </div>
              <ul className="space-y-1.5 mb-3">
                {order.items.map((item: OrderItem) => (
                  <li key={item.id} className="flex items-center justify-between text-sm">
                    <span className="dark:text-purple-100">
                      {item.name} × {item.quantity}
                    </span>
                    <span className="text-zinc-600 dark:text-purple-200/70">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between border-t border-zinc-100 dark:border-purple-900/40 pt-3">
                <span className="text-sm text-zinc-500 dark:text-purple-300/60 truncate pr-4">
                  {order.address}
                </span>
                <span className="font-semibold dark:text-purple-100">{formatPrice(order.total)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
