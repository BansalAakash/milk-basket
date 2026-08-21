import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice, toDateKey } from "@/lib/format";
import { createSubscription } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { MilkGlass } from "@/components/MilkGlass";

export default async function SubscribePage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.active) notFound();

  const today = toDateKey(new Date());

  return (
    <div className="mx-auto max-w-md px-6 py-12 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)]">
      <div className="rounded-2xl bg-white/80 dark:bg-[#1a112c]/80 backdrop-blur border border-zinc-200/70 dark:border-purple-900/40 p-8 shadow-sm">
        <div className="mx-auto w-24 mb-4">
          <MilkGlass size="lg" />
        </div>
        <h1 className="text-2xl font-semibold text-center mb-1 dark:text-purple-100">
          Subscribe to {product.name}
        </h1>
        <p className="text-zinc-600 dark:text-purple-200/70 text-center mb-6">
          {formatPrice(product.pricePerUnit)} per {product.unitSize}{" "}
          {product.unit} pack
        </p>
        <form action={createSubscription} className="space-y-4">
          <input type="hidden" name="productId" value={product.id} />
          <label className="block">
            <span className="text-sm text-zinc-600 dark:text-purple-200/70">Quantity per day</span>
            <input
              type="number"
              name="quantity"
              min={1}
              defaultValue={1}
              className="mt-1 w-full rounded-xl border border-zinc-300 dark:border-purple-800/60 dark:bg-[#150e23] dark:text-purple-100 px-3 py-2.5"
            />
          </label>
          <label className="block">
            <span className="text-sm text-zinc-600 dark:text-purple-200/70">Start date</span>
            <input
              type="date"
              name="startDate"
              defaultValue={today}
              min={today}
              className="mt-1 w-full rounded-xl border border-zinc-300 dark:border-purple-800/60 dark:bg-[#150e23] dark:text-purple-100 px-3 py-2.5"
            />
          </label>
          <SubmitButton pendingText="Starting…" className="w-full py-3">
            Start subscription
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}
