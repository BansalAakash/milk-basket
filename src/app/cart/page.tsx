import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";
import { changeCartQuantity, removeCartItem, placeOrder } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import type {
  CartItemModel as CartItem,
  ProductModel as Product,
} from "@/generated/prisma/models";
import { MilkGlass } from "@/components/MilkGlass";

type CartItemWithProduct = CartItem & { product: Product };

export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const { error } = await searchParams;

  const [user, items] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.user.id } }),
    prisma.cartItem.findMany({
      where: { userId: session.user.id },
      include: { product: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const total = items.reduce(
    (sum: number, i: CartItemWithProduct) =>
      sum + i.product.pricePerUnit * i.quantity,
    0
  );

  const stepperButton =
    "h-7 w-7 rounded-full border border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800";

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 space-y-8">
      <h1 className="text-3xl font-semibold tracking-tight animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)]">
        Your cart
      </h1>

      {error === "address" && (
        <p className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 px-4 py-3 text-sm animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)]">
          Add a delivery address first —{" "}
          <Link href="/dashboard" className="underline">
            set it on your dashboard
          </Link>
          , then come back to place the order.
        </p>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 p-12 text-center text-zinc-500 bg-white/50 dark:bg-zinc-900/40 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]">
          Your cart is empty.{" "}
          <Link href="/" className="underline text-sky-700 dark:text-sky-400">
            Browse the shop
          </Link>
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {items.map((item: CartItemWithProduct, i: number) => (
              <li
                key={item.id}
                style={{ animationDelay: `${60 + i * 40}ms` }}
                className="rounded-2xl bg-white/80 dark:bg-zinc-900/70 backdrop-blur border border-zinc-200/70 dark:border-zinc-800/70 p-4 flex items-center justify-between gap-4 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <MilkGlass size="sm" />
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{item.product.name}</div>
                    <div className="text-sm text-zinc-500">
                      {item.product.unitSize} {item.product.unit} ·{" "}
                      {formatPrice(item.product.pricePerUnit)} each
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <form action={changeCartQuantity}>
                      <input type="hidden" name="cartItemId" value={item.id} />
                      <input type="hidden" name="delta" value="-1" />
                      <button aria-label="Decrease quantity" className={stepperButton}>
                        −
                      </button>
                    </form>
                    <span className="w-6 text-center font-medium">{item.quantity}</span>
                    <form action={changeCartQuantity}>
                      <input type="hidden" name="cartItemId" value={item.id} />
                      <input type="hidden" name="delta" value="1" />
                      <button aria-label="Increase quantity" className={stepperButton}>
                        +
                      </button>
                    </form>
                  </div>
                  <span className="w-20 text-right font-semibold">
                    {formatPrice(item.product.pricePerUnit * item.quantity)}
                  </span>
                  <form action={removeCartItem}>
                    <input type="hidden" name="cartItemId" value={item.id} />
                    <button
                      aria-label="Remove from cart"
                      className="text-zinc-400 hover:text-red-600 dark:hover:text-red-400 text-sm"
                    >
                      ✕
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>

          <section
            style={{ animationDelay: "160ms" }}
            className="rounded-2xl bg-white/80 dark:bg-zinc-900/70 backdrop-blur border border-zinc-200/70 dark:border-zinc-800/70 p-6 shadow-sm space-y-4 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]"
          >
            <div className="flex items-center justify-between">
              <span className="text-zinc-600 dark:text-zinc-400">Total</span>
              <span className="text-2xl font-semibold tracking-tight">
                {formatPrice(total)}
              </span>
            </div>
            <div className="text-sm text-zinc-500">
              {user?.address ? (
                <>
                  Delivering to: <span className="text-zinc-700 dark:text-zinc-300">{user.address}</span>
                </>
              ) : (
                <>
                  No delivery address yet —{" "}
                  <Link href="/dashboard" className="underline text-sky-700 dark:text-sky-400">
                    add one
                  </Link>
                </>
              )}
            </div>
            <form action={placeOrder}>
              <SubmitButton pendingText="Placing order…" className="w-full py-3">
                Place order · {formatPrice(total)}
              </SubmitButton>
            </form>
            <p className="text-xs text-zinc-400 text-center">
              Demo checkout — no real payment is charged.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
