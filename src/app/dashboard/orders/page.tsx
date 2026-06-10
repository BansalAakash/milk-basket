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
  paid: "bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300",
  delivered:
    "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400",
  cancelled: "bg-zinc-100 dark:bg-zinc-800 text-zinc-500",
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
        <h1 className="text-3xl font-semibold tracking-tight">Your orders</h1>
        <p className="text-zinc-600 dark:text-zinc-400 mt-1">
          One-time purchases, separate from your daily subscriptions.
        </p>
      </header>

      {placed && (
        <p className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 px-4 py-3 text-sm animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)]">
          🎉 Order placed! It&apos;ll arrive with your next delivery.
        </p>
      )}

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 p-12 text-center text-zinc-500 bg-white/50 dark:bg-zinc-900/40 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]">
          No orders yet.{" "}
          <Link href="/" className="underline text-sky-700 dark:text-sky-400">
            Browse the shop
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {orders.map((order: OrderWithItems, i: number) => (
            <li
              key={order.id}
              style={{ animationDelay: `${60 + i * 40}ms` }}
              className={`rounded-2xl bg-white/80 dark:bg-zinc-900/70 backdrop-blur border p-5 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both] ${
                order.id === placed
                  ? "border-emerald-300 dark:border-emerald-800"
                  : "border-zinc-200/70 dark:border-zinc-800/70"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm text-zinc-500">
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
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <span className="text-zinc-600 dark:text-zinc-400">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between border-t border-zinc-100 dark:border-zinc-800 pt-3">
                <span className="text-sm text-zinc-500 truncate pr-4">
                  {order.address}
                </span>
                <span className="font-semibold">{formatPrice(order.total)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
