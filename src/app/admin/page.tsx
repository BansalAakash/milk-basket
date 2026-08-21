import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";
import { addProduct, toggleProductActive } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import type { ProductModel as Product } from "@/generated/prisma/models";
import { MilkGlass } from "@/components/MilkGlass";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user?.isAdmin) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center text-zinc-500 dark:text-purple-300/60 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)]">
        <div className="text-5xl mb-3">🔒</div>
        Admin access required. Set <code className="bg-zinc-100 dark:bg-purple-950/60 dark:text-purple-200 px-1.5 py-0.5 rounded border dark:border-purple-800/50">isAdmin = true</code> on your User row.
      </div>
    );
  }

  const products = await prisma.product.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 space-y-10">
      <h1 className="text-3xl font-semibold tracking-tight dark:text-purple-100 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)]">
        Admin · Catalog
      </h1>

      <section
        style={{ animationDelay: "60ms" }}
        className="rounded-2xl bg-white/80 dark:bg-[#1a112c]/75 backdrop-blur border border-zinc-200/70 dark:border-purple-900/40 p-6 shadow-sm animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        <h2 className="font-semibold mb-4 dark:text-purple-100">Add product</h2>
        <form action={addProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input name="name" required placeholder="Name" className="rounded-xl border border-zinc-300 dark:border-purple-800/60 dark:bg-[#150e23] dark:text-purple-100 placeholder:dark:text-purple-300/40 px-3 py-2.5 sm:col-span-2" />
          <input name="description" placeholder="Description" className="rounded-xl border border-zinc-300 dark:border-purple-800/60 dark:bg-[#150e23] dark:text-purple-100 placeholder:dark:text-purple-300/40 px-3 py-2.5 sm:col-span-2" />
          <select name="unit" className="rounded-xl border border-zinc-300 dark:border-purple-800/60 px-3 py-2.5 bg-white dark:bg-[#150e23] dark:text-purple-100">
            <option value="L">Litre</option>
            <option value="ml">Millilitre</option>
            <option value="g">Gram</option>
            <option value="kg">Kilogram</option>
            <option value="pcs">Pieces</option>
          </select>
          <input name="unitSize" type="number" step="0.1" min="0.1" defaultValue={1} placeholder="Unit size" className="rounded-xl border border-zinc-300 dark:border-purple-800/60 dark:bg-[#150e23] dark:text-purple-100 px-3 py-2.5" />
          <input name="price" type="number" step="0.01" min="0" placeholder="Price (₹)" className="rounded-xl border border-zinc-300 dark:border-purple-800/60 dark:bg-[#150e23] dark:text-purple-100 placeholder:dark:text-purple-300/40 px-3 py-2.5 sm:col-span-2" />
          <SubmitButton pendingText="Adding…" className="sm:col-span-2 w-full py-2.5">
            Add product
          </SubmitButton>
        </form>
      </section>

      <section
        style={{ animationDelay: "120ms" }}
        className="animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        <h2 className="font-semibold mb-3 dark:text-purple-100">Products ({products.length})</h2>
        <ul className="space-y-2">
          {products.map((p: Product, i: number) => (
            <li
              key={p.id}
              style={{ animationDelay: `${160 + i * 30}ms` }}
              className="rounded-2xl bg-white/80 dark:bg-[#1a112c]/75 backdrop-blur border border-zinc-200/70 dark:border-purple-900/40 p-4 flex items-center justify-between hover:shadow-md hover:border-sky-200 dark:hover:border-purple-600/70 dark:hover:shadow-purple-950/40 hover:-translate-y-0.5 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both]"
            >
              <div className="flex items-center gap-3">
                <MilkGlass size="sm" />
                <div>
                  <div className="font-semibold dark:text-purple-100">
                    {p.name}{" "}
                    <span className="text-zinc-400 dark:text-purple-300/50 text-sm font-normal">
                      ({p.unitSize} {p.unit})
                    </span>
                  </div>
                  <div className="text-sm text-zinc-500 dark:text-purple-300/60">
                    {formatPrice(p.pricePerUnit)} ·{" "}
                    <span className={p.active ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-400 dark:text-purple-300/40"}>
                      {p.active ? "Active" : "Hidden"}
                    </span>
                  </div>
                </div>
              </div>
              <form action={toggleProductActive}>
                <input type="hidden" name="productId" value={p.id} />
                <button className="text-sm text-sky-700 dark:text-purple-400 hover:underline">
                  {p.active ? "Hide" : "Activate"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
