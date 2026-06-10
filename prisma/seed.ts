import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const products = [
    { name: "Cow Milk", description: "Fresh full-cream cow milk", unit: "L", unitSize: 1, pricePerUnit: 6000 },
    { name: "Buffalo Milk", description: "Rich buffalo milk", unit: "L", unitSize: 1, pricePerUnit: 8000 },
    { name: "Toned Milk", description: "Low-fat toned milk", unit: "L", unitSize: 0.5, pricePerUnit: 3000 },
    { name: "Curd", description: "Homemade thick curd", unit: "g", unitSize: 400, pricePerUnit: 5000 },
    { name: "Paneer", description: "Fresh paneer block", unit: "g", unitSize: 200, pricePerUnit: 9000 },
  ];

  for (const p of products) {
    const id = p.name.toLowerCase().replace(/\s+/g, "-");
    await prisma.product.upsert({
      where: { id },
      update: {},
      create: { id, ...p },
    });
  }

  console.log(`Seeded ${products.length} products`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
