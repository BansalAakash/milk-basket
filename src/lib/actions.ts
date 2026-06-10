"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AuthError } from "next-auth";
import { auth, signIn } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fromDateKey } from "@/lib/format";
import { hashPassword } from "@/lib/password";

export async function signUp(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!email.includes("@") || password.length < 8) {
    redirect("/signin?mode=signup&error=invalid");
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) redirect("/signin?mode=signup&error=exists");
  await prisma.user.create({
    data: { email, name: name || null, passwordHash: await hashPassword(password) },
  });
  await signIn("credentials", { email, password, redirectTo: "/dashboard" });
}

export async function signInWithPassword(formData: FormData) {
  try {
    await signIn("credentials", {
      email: String(formData.get("email") ?? "").trim().toLowerCase(),
      password: String(formData.get("password") ?? ""),
      redirectTo: "/dashboard",
    });
  } catch (err) {
    if (err instanceof AuthError) redirect("/signin?error=credentials");
    throw err;
  }
}

async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  return session.user;
}

async function requireAdmin() {
  const user = await requireUser();
  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser?.isAdmin) throw new Error("Forbidden");
  return dbUser;
}

export async function updateAddress(formData: FormData) {
  const user = await requireUser();
  const address = String(formData.get("address") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  await prisma.user.update({
    where: { id: user.id },
    data: { address, phone, name },
  });
  revalidatePath("/dashboard");
}

export async function createSubscription(formData: FormData) {
  const user = await requireUser();
  const productId = String(formData.get("productId") ?? "");
  const quantity = Math.max(1, Number(formData.get("quantity") ?? 1));
  const startDateStr = String(formData.get("startDate") ?? "");
  const startDate = startDateStr ? fromDateKey(startDateStr) : new Date();

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.active) throw new Error("Invalid product");

  const sub = await prisma.subscription.create({
    data: { userId: user.id, productId, quantity, startDate, active: true },
  });
  revalidatePath("/dashboard");
  redirect(`/dashboard/subscriptions/${sub.id}`);
}

export async function toggleSkipDate(formData: FormData) {
  const user = await requireUser();
  const subscriptionId = String(formData.get("subscriptionId") ?? "");
  const dateStr = String(formData.get("date") ?? "");
  const date = fromDateKey(dateStr);

  const sub = await prisma.subscription.findUnique({
    where: { id: subscriptionId },
  });
  if (!sub || sub.userId !== user.id) throw new Error("Not found");

  const existing = await prisma.skipDate.findUnique({
    where: { subscriptionId_date: { subscriptionId, date } },
  });
  if (existing) {
    await prisma.skipDate.delete({ where: { id: existing.id } });
  } else {
    await prisma.skipDate.create({ data: { subscriptionId, date } });
    // a skipped day can't keep an undelivered (pending) delivery
    await prisma.delivery.deleteMany({
      where: { subscriptionId, date, status: "pending" },
    });
  }
  revalidatePath(`/dashboard/subscriptions/${subscriptionId}`);
  revalidatePath("/dashboard");
}

export async function cancelSubscription(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("subscriptionId") ?? "");
  const sub = await prisma.subscription.findUnique({ where: { id } });
  if (!sub || sub.userId !== user.id) throw new Error("Not found");
  await prisma.subscription.update({ where: { id }, data: { active: false } });
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function addToCart(formData: FormData) {
  const user = await requireUser();
  const productId = String(formData.get("productId") ?? "");
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.active) throw new Error("Invalid product");
  await prisma.cartItem.upsert({
    where: { userId_productId: { userId: user.id, productId } },
    update: { quantity: { increment: 1 } },
    create: { userId: user.id, productId, quantity: 1 },
  });
  revalidatePath("/", "layout"); // header badge shows on every page
}

export async function changeCartQuantity(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("cartItemId") ?? "");
  const delta = Number(formData.get("delta") ?? 0);
  const item = await prisma.cartItem.findUnique({ where: { id } });
  if (!item || item.userId !== user.id) throw new Error("Not found");
  const quantity = item.quantity + delta;
  if (quantity <= 0) {
    await prisma.cartItem.delete({ where: { id } });
  } else {
    await prisma.cartItem.update({ where: { id }, data: { quantity } });
  }
  revalidatePath("/", "layout");
}

export async function removeCartItem(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("cartItemId") ?? "");
  const item = await prisma.cartItem.findUnique({ where: { id } });
  if (!item || item.userId !== user.id) throw new Error("Not found");
  await prisma.cartItem.delete({ where: { id } });
  revalidatePath("/", "layout");
}

export async function placeOrder() {
  const user = await requireUser();
  const [dbUser, items] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id } }),
    prisma.cartItem.findMany({
      where: { userId: user.id },
      include: { product: true },
    }),
  ]);
  if (items.length === 0) redirect("/cart");
  if (!dbUser?.address) redirect("/cart?error=address");

  const total = items.reduce(
    (sum, i) => sum + i.product.pricePerUnit * i.quantity,
    0
  );
  const order = await prisma.order.create({
    data: {
      userId: user.id,
      status: "paid",
      total,
      address: dbUser.address,
      items: {
        create: items.map((i) => ({
          productId: i.productId,
          name: i.product.name,
          unitPrice: i.product.pricePerUnit,
          quantity: i.quantity,
        })),
      },
    },
  });
  await prisma.cartItem.deleteMany({ where: { userId: user.id } });
  revalidatePath("/", "layout");
  redirect(`/dashboard/orders?placed=${order.id}`);
}

export async function addProduct(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const unit = String(formData.get("unit") ?? "L");
  const unitSize = Number(formData.get("unitSize") ?? 1);
  const priceRupees = Number(formData.get("price") ?? 0);
  if (!name || priceRupees <= 0) throw new Error("Invalid product");
  await prisma.product.create({
    data: {
      name,
      description,
      unit,
      unitSize,
      pricePerUnit: Math.round(priceRupees * 100),
    },
  });
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function toggleProductActive(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("productId") ?? "");
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) return;
  await prisma.product.update({
    where: { id },
    data: { active: !product.active },
  });
  revalidatePath("/");
  revalidatePath("/admin");
}
