import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice, toDateKey } from "@/lib/format";
import { cancelSubscription } from "@/lib/actions";
import { SkipCalendar } from "@/components/SkipCalendar";
import type { SkipDateModel as SkipDate } from "@/generated/prisma/models";
import { MilkGlass } from "@/components/MilkGlass";

export default async function SubscriptionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const sub = await prisma.subscription.findUnique({
    where: { id },
    include: { product: true, skipDates: true },
  });
  if (!sub || sub.userId !== session.user.id) notFound();

  const skipKeys = sub.skipDates.map((s: SkipDate) => toDateKey(s.date));

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 space-y-8">
      <header className="flex items-center gap-4 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)]">
        <MilkGlass size="md" />
        <div>
          <h1 className="text-2xl font-semibold dark:text-purple-100">
            {sub.product.name} × {sub.quantity}
          </h1>
          <p className="text-zinc-600 dark:text-purple-200/70">
            {formatPrice(sub.product.pricePerUnit * sub.quantity)} per day
          </p>
        </div>
      </header>

      <section
        style={{ animationDelay: "80ms" }}
        className="rounded-2xl bg-white/80 dark:bg-[#1a112c]/75 backdrop-blur border border-zinc-200/70 dark:border-purple-900/40 p-6 shadow-sm animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold dark:text-purple-100">Skip dates</h2>
          <span className="text-sm text-zinc-500 dark:text-purple-300/60">
            Next 30 days · tap to toggle
          </span>
        </div>
        <SkipCalendar
          subscriptionId={sub.id}
          startDate={sub.startDate.toISOString()}
          initialSkips={skipKeys}
        />
      </section>

      <section
        style={{ animationDelay: "160ms" }}
        className="animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        <form action={cancelSubscription}>
          <input type="hidden" name="subscriptionId" value={sub.id} />
          <button className="text-sm text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:underline">
            Cancel this subscription
          </button>
        </form>
      </section>
    </div>
  );
}
