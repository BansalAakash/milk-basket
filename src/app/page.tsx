import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { addToCart } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import type { ProductModel as Product } from "@/generated/prisma/models";
import { MilkGlass } from "@/components/MilkGlass";

export default async function Home() {
  const [products, session] = await Promise.all([
    prisma.product.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    auth(),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <section className="mb-12 text-center sm:text-left animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)]">
        <span className="inline-block text-xs font-medium uppercase tracking-wider text-sky-700 bg-sky-100 dark:text-purple-300 dark:bg-purple-950/60 dark:border dark:border-purple-800/40 px-3 py-1 rounded-full mb-4">
          Fresh · Daily · Delivered
        </span>
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-tight bg-gradient-to-b from-zinc-700 dark:from-purple-100 to-zinc-500 dark:to-purple-300 bg-clip-text text-transparent">
          Fresh milk, delivered<br className="hidden sm:block" /> every morning.
        </h1>
        <p className="mt-4 text-zinc-600 dark:text-purple-200/70 text-lg max-w-xl">
          Subscribe to daily delivery. Skip any day you don&apos;t need it — no
          calls, no hassle.
        </p>
      </section>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-purple-900/50 p-12 text-center text-zinc-500 dark:text-purple-300/60 bg-white/50 dark:bg-[#181028]/40">
          No products yet.{" "}
          {session?.user && (
            <Link href="/admin" className="underline text-sky-700 dark:text-purple-400">
              Add some in admin
            </Link>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((p: Product, i: number) => (
            <li
              key={p.id}
              style={{ animationDelay: `${i * 60}ms` }}
              className="group rounded-2xl bg-white/80 dark:bg-[#1a112c]/75 backdrop-blur border border-zinc-200/70 dark:border-purple-900/40 p-5 flex flex-col hover:-translate-y-1 hover:shadow-xl hover:border-sky-200 dark:hover:border-purple-600/70 dark:hover:shadow-purple-950/40 animate-[slide-up_0.55s_cubic-bezier(0.22,1,0.36,1)_both]"
            >
              <div className="mb-4">
                <MilkGlass size="hero" />
              </div>
              <h3 className="font-semibold text-lg dark:text-purple-100">{p.name}</h3>
              <p className="text-sm text-zinc-500 dark:text-purple-300/60 mb-2">
                {p.unitSize} {p.unit} pack
              </p>
              {p.description && (
                <p className="text-sm text-zinc-600 dark:text-purple-200/70 mb-3 line-clamp-2">
                  {p.description}
                </p>
              )}
              <div className="mt-auto pt-3 flex items-center justify-between border-t border-zinc-100 dark:border-purple-900/40">
                <span className="text-xl font-semibold tracking-tight dark:text-purple-50">
                  {formatPrice(p.pricePerUnit)}
                </span>
                {session?.user ? (
                  <div className="flex items-center gap-2">
                    <form action={addToCart}>
                      <input type="hidden" name="productId" value={p.id} />
                      <SubmitButton pendingText="Adding…" className="px-3.5 py-1.5 text-sm">
                        + Cart
                      </SubmitButton>
                    </form>
                    <Link
                      href={`/dashboard/subscribe/${p.id}`}
                      className="rounded-full border border-zinc-300 dark:border-purple-800/70 dark:text-purple-200 px-3.5 py-1.5 text-sm hover:border-sky-400 dark:hover:border-purple-400 hover:text-sky-700 dark:hover:text-purple-300 dark:hover:bg-purple-900/30 active:scale-[0.97]"
                    >
                      Subscribe →
                    </Link>
                  </div>
                ) : (
                  <Link
                    href="/signin"
                    className="rounded-full bg-zinc-700 hover:bg-zinc-600 text-zinc-100 dark:bg-purple-600 dark:hover:bg-purple-500 dark:text-purple-50 px-4 py-1.5 text-sm active:scale-[0.97]"
                  >
                    Sign in
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
