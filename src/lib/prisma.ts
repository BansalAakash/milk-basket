/* eslint-disable */
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

function createInMemoryPrisma(): PrismaClient {
  console.warn("[AI Studio] DATABASE_URL not configured — using in-memory database store.");

  let nextId = 1000;
  const genId = () => `id_${++nextId}_${Math.random().toString(36).slice(2, 7)}`;

  // Default seed products
  const products: any[] = [
    {
      id: "cow-milk",
      name: "Cow Milk",
      description: "Fresh full-cream cow milk",
      unit: "L",
      unitSize: 1,
      pricePerUnit: 6000,
      imageUrl: null,
      active: true,
      createdAt: new Date("2026-01-01T00:00:00Z"),
    },
    {
      id: "buffalo-milk",
      name: "Buffalo Milk",
      description: "Rich buffalo milk",
      unit: "L",
      unitSize: 1,
      pricePerUnit: 8000,
      imageUrl: null,
      active: true,
      createdAt: new Date("2026-01-01T00:00:00Z"),
    },
    {
      id: "toned-milk",
      name: "Toned Milk",
      description: "Low-fat toned milk",
      unit: "L",
      unitSize: 0.5,
      pricePerUnit: 3000,
      imageUrl: null,
      active: true,
      createdAt: new Date("2026-01-01T00:00:00Z"),
    },
    {
      id: "curd",
      name: "Curd",
      description: "Homemade thick curd",
      unit: "g",
      unitSize: 400,
      pricePerUnit: 5000,
      imageUrl: null,
      active: true,
      createdAt: new Date("2026-01-01T00:00:00Z"),
    },
    {
      id: "paneer",
      name: "Paneer",
      description: "Fresh paneer block",
      unit: "g",
      unitSize: 200,
      pricePerUnit: 9000,
      imageUrl: null,
      active: true,
      createdAt: new Date("2026-01-01T00:00:00Z"),
    },
  ];

  const users: any[] = [];
  const accounts: any[] = [];
  const sessions: any[] = [];
  const subscriptions: any[] = [];
  const skipDates: any[] = [];
  const deliveries: any[] = [];
  const cartItems: any[] = [];
  const orders: any[] = [];
  const orderItems: any[] = [];

  const mockClient: any = {
    user: {
      findUnique: async ({ where }: { where: { id?: string; email?: string } }) => {
        if (where.id) return users.find((u) => u.id === where.id) ?? null;
        if (where.email) return users.find((u) => u.email.toLowerCase() === where.email?.toLowerCase()) ?? null;
        return null;
      },
      create: async ({ data }: { data: any }) => {
        const user = {
          id: data.id || genId(),
          email: data.email,
          passwordHash: data.passwordHash || null,
          name: data.name || null,
          phone: data.phone || null,
          address: data.address || null,
          emailVerified: data.emailVerified || null,
          image: data.image || null,
          isAdmin: data.isAdmin ?? false,
          createdAt: data.createdAt || new Date(),
        };
        users.push(user);
        return user;
      },
      update: async ({ where, data }: { where: { id: string }; data: any }) => {
        const idx = users.findIndex((u) => u.id === where.id);
        if (idx === -1) throw new Error("User not found");
        users[idx] = { ...users[idx], ...data };
        return users[idx];
      },
    },

    product: {
      findMany: async (args?: { where?: { active?: boolean }; orderBy?: any }) => {
        let list = [...products];
        if (args?.where?.active !== undefined) {
          list = list.filter((p) => p.active === args.where!.active);
        }
        if (args?.orderBy?.name === "asc") {
          list.sort((a, b) => a.name.localeCompare(b.name));
        } else if (args?.orderBy?.createdAt === "desc") {
          list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        }
        return list;
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        return products.find((p) => p.id === where.id) ?? null;
      },
      create: async ({ data }: { data: any }) => {
        const product = {
          id: data.id || genId(),
          name: data.name,
          description: data.description || null,
          unit: data.unit,
          unitSize: data.unitSize ?? 1,
          pricePerUnit: data.pricePerUnit,
          imageUrl: data.imageUrl || null,
          active: data.active ?? true,
          createdAt: new Date(),
        };
        products.push(product);
        return product;
      },
      update: async ({ where, data }: { where: { id: string }; data: any }) => {
        const idx = products.findIndex((p) => p.id === where.id);
        if (idx === -1) throw new Error("Product not found");
        products[idx] = { ...products[idx], ...data };
        return products[idx];
      },
      upsert: async ({ where, update, create }: { where: { id: string }; update: any; create: any }) => {
        const idx = products.findIndex((p) => p.id === where.id);
        if (idx >= 0) {
          products[idx] = { ...products[idx], ...update };
          return products[idx];
        }
        const product = {
          id: create.id || where.id,
          name: create.name,
          description: create.description || null,
          unit: create.unit,
          unitSize: create.unitSize ?? 1,
          pricePerUnit: create.pricePerUnit,
          imageUrl: create.imageUrl || null,
          active: create.active ?? true,
          createdAt: new Date(),
        };
        products.push(product);
        return product;
      },
    },

    subscription: {
      findMany: async (args?: { where?: { userId?: string; active?: boolean }; include?: any; orderBy?: any }) => {
        let list = subscriptions.filter((s) => {
          if (args?.where?.userId && s.userId !== args.where.userId) return false;
          if (args?.where?.active !== undefined && s.active !== args.where.active) return false;
          return true;
        });
        if (args?.orderBy?.createdAt === "desc") {
          list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        }
        return list.map((s) => {
          const item = { ...s };
          if (args?.include?.product) {
            item.product = products.find((p) => p.id === s.productId) ?? null;
          }
          if (args?.include?.skipDates) {
            item.skipDates = skipDates.filter((sk) => sk.subscriptionId === s.id);
          }
          return item;
        });
      },
      findUnique: async ({ where, include }: { where: { id: string }; include?: any }) => {
        const sub = subscriptions.find((s) => s.id === where.id);
        if (!sub) return null;
        const item = { ...sub };
        if (include?.product) {
          item.product = products.find((p) => p.id === sub.productId) ?? null;
        }
        if (include?.skipDates) {
          item.skipDates = skipDates.filter((sk) => sk.subscriptionId === sub.id);
        }
        return item;
      },
      create: async ({ data }: { data: any }) => {
        const sub = {
          id: data.id || genId(),
          userId: data.userId,
          productId: data.productId,
          quantity: data.quantity ?? 1,
          startDate: new Date(data.startDate),
          active: data.active ?? true,
          createdAt: new Date(),
        };
        subscriptions.push(sub);
        return sub;
      },
      update: async ({ where, data }: { where: { id: string }; data: any }) => {
        const idx = subscriptions.findIndex((s) => s.id === where.id);
        if (idx === -1) throw new Error("Subscription not found");
        subscriptions[idx] = { ...subscriptions[idx], ...data };
        return subscriptions[idx];
      },
    },

    skipDate: {
      findUnique: async ({ where }: { where: { id?: string; subscriptionId_date?: { subscriptionId: string; date: Date } } }) => {
        if (where.id) return skipDates.find((sk) => sk.id === where.id) ?? null;
        if (where.subscriptionId_date) {
          const targetKey = new Date(where.subscriptionId_date.date).toISOString().slice(0, 10);
          return (
            skipDates.find((sk) => {
              const dKey = new Date(sk.date).toISOString().slice(0, 10);
              return sk.subscriptionId === where.subscriptionId_date!.subscriptionId && dKey === targetKey;
            }) ?? null
          );
        }
        return null;
      },
      create: async ({ data }: { data: any }) => {
        const skip = {
          id: data.id || genId(),
          subscriptionId: data.subscriptionId,
          date: new Date(data.date),
        };
        skipDates.push(skip);
        return skip;
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = skipDates.findIndex((sk) => sk.id === where.id);
        if (idx >= 0) {
          const removed = skipDates[idx];
          skipDates.splice(idx, 1);
          return removed;
        }
        return {};
      },
    },

    delivery: {
      createMany: async ({ data, skipDuplicates }: { data: any[]; skipDuplicates?: boolean }) => {
        let count = 0;
        for (const row of data) {
          const dKey = new Date(row.date).toISOString().slice(0, 10);
          const exists = deliveries.some(
            (d) => d.subscriptionId === row.subscriptionId && new Date(d.date).toISOString().slice(0, 10) === dKey
          );
          if (exists && skipDuplicates) continue;
          deliveries.push({
            id: row.id || genId(),
            subscriptionId: row.subscriptionId,
            date: new Date(row.date),
            status: row.status || "pending",
            amount: row.amount,
          });
          count++;
        }
        return { count };
      },
      updateMany: async ({ where, data }: { where: any; data: any }) => {
        let count = 0;
        for (let i = 0; i < deliveries.length; i++) {
          const d = deliveries[i];
          if (where.status && d.status !== where.status) continue;
          if (where.date?.lt && !(d.date < where.date.lt)) continue;
          if (where.subscription?.userId) {
            const sub = subscriptions.find((s) => s.id === d.subscriptionId);
            if (!sub || sub.userId !== where.subscription.userId) continue;
          }
          deliveries[i] = { ...deliveries[i], ...data };
          count++;
        }
        return { count };
      },
      deleteMany: async ({ where }: { where: any }) => {
        let count = 0;
        for (let i = deliveries.length - 1; i >= 0; i--) {
          const d = deliveries[i];
          if (where.subscriptionId && d.subscriptionId !== where.subscriptionId) continue;
          if (where.status && d.status !== where.status) continue;
          if (where.date) {
            const dKey = new Date(d.date).toISOString().slice(0, 10);
            const wKey = new Date(where.date).toISOString().slice(0, 10);
            if (dKey !== wKey) continue;
          }
          deliveries.splice(i, 1);
          count++;
        }
        return { count };
      },
      findMany: async (args?: { where?: any; include?: any; orderBy?: any }) => {
        let list = deliveries.filter((d) => {
          if (args?.where?.subscription?.userId) {
            const sub = subscriptions.find((s) => s.id === d.subscriptionId);
            if (!sub || sub.userId !== args.where.subscription.userId) return false;
          }
          if (args?.where?.date?.gte && !(d.date >= args.where.date.gte)) return false;
          if (args?.where?.date?.lt && !(d.date < args.where.date.lt)) return false;
          return true;
        });
        if (args?.orderBy?.date === "desc") {
          list.sort((a, b) => b.date.getTime() - a.date.getTime());
        }
        return list.map((d) => {
          const item = { ...d };
          if (args?.include?.subscription) {
            const sub = subscriptions.find((s) => s.id === d.subscriptionId);
            if (sub) {
              const subCopy = { ...sub };
              if (args.include.subscription.include?.product) {
                subCopy.product = products.find((p) => p.id === sub.productId) ?? null;
              }
              item.subscription = subCopy;
            }
          }
          return item;
        });
      },
    },

    cartItem: {
      findMany: async (args?: { where?: { userId?: string }; include?: any; orderBy?: any }) => {
        let list = cartItems.filter((c) => {
          if (args?.where?.userId && c.userId !== args.where.userId) return false;
          return true;
        });
        if (args?.orderBy?.createdAt === "asc") {
          list.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
        }
        return list.map((c) => {
          const item = { ...c };
          if (args?.include?.product) {
            item.product = products.find((p) => p.id === c.productId) ?? null;
          }
          return item;
        });
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        return cartItems.find((c) => c.id === where.id) ?? null;
      },
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { userId_productId: { userId: string; productId: string } };
        update: any;
        create: any;
      }) => {
        const idx = cartItems.findIndex(
          (c) => c.userId === where.userId_productId.userId && c.productId === where.userId_productId.productId
        );
        if (idx >= 0) {
          const current = cartItems[idx];
          const newQty = update?.quantity?.increment ? current.quantity + update.quantity.increment : update?.quantity ?? current.quantity;
          cartItems[idx] = { ...current, quantity: newQty };
          return cartItems[idx];
        }
        const newItem = {
          id: genId(),
          userId: create.userId,
          productId: create.productId,
          quantity: create.quantity ?? 1,
          createdAt: new Date(),
        };
        cartItems.push(newItem);
        return newItem;
      },
      update: async ({ where, data }: { where: { id: string }; data: any }) => {
        const idx = cartItems.findIndex((c) => c.id === where.id);
        if (idx === -1) throw new Error("CartItem not found");
        cartItems[idx] = { ...cartItems[idx], ...data };
        return cartItems[idx];
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = cartItems.findIndex((c) => c.id === where.id);
        if (idx >= 0) {
          const removed = cartItems[idx];
          cartItems.splice(idx, 1);
          return removed;
        }
        return {};
      },
      deleteMany: async ({ where }: { where: { userId?: string } }) => {
        let count = 0;
        for (let i = cartItems.length - 1; i >= 0; i--) {
          if (where?.userId && cartItems[i].userId !== where.userId) continue;
          cartItems.splice(i, 1);
          count++;
        }
        return { count };
      },
      aggregate: async ({ where, _sum }: { where: { userId?: string }; _sum?: { quantity?: boolean } }) => {
        let total = 0;
        for (const c of cartItems) {
          if (where?.userId && c.userId !== where.userId) continue;
          total += c.quantity || 0;
        }
        return { _sum: { quantity: total } };
      },
    },

    order: {
      create: async ({ data }: { data: any }) => {
        const orderId = genId();
        const order = {
          id: orderId,
          userId: data.userId,
          status: data.status || "paid",
          total: data.total,
          address: data.address || null,
          createdAt: new Date(),
        };
        orders.push(order);
        if (data.items?.create) {
          for (const it of data.items.create) {
            orderItems.push({
              id: genId(),
              orderId,
              productId: it.productId,
              name: it.name,
              unitPrice: it.unitPrice,
              quantity: it.quantity,
            });
          }
        }
        return order;
      },
      findMany: async (args?: { where?: { userId?: string }; include?: any; orderBy?: any }) => {
        let list = orders.filter((o) => {
          if (args?.where?.userId && o.userId !== args.where.userId) return false;
          return true;
        });
        if (args?.orderBy?.createdAt === "desc") {
          list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        }
        return list.map((o) => {
          const item = { ...o };
          if (args?.include?.items) {
            item.items = orderItems.filter((oi) => oi.orderId === o.id);
          }
          return item;
        });
      },
    },

    account: {
      findUnique: async () => null,
      create: async ({ data }: any) => {
        accounts.push(data);
        return data;
      },
    },

    session: {
      findUnique: async () => null,
      create: async ({ data }: any) => {
        sessions.push(data);
        return data;
      },
    },

    $disconnect: async () => {},
  };

  return mockClient as PrismaClient;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return createInMemoryPrisma();
  }
  try {
    const adapter = new PrismaPg({ connectionString });
    return new PrismaClient({ adapter });
  } catch (err) {
    console.warn("[AI Studio] Failed to connect to PostgreSQL database, falling back to mock store:", err);
    return createInMemoryPrisma();
  }
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

