# 🥛 milk basket

> your daily milk. no cap, no drama, just dairy.

subscribe to milk deliveries, skip days when you're traveling (we see you), and track every drop delivered to your door. built different.

---

## the stack (it's giving enterprise)

- **Next.js 16** — app router, server actions, the whole fit
- **PostgreSQL + Prisma 7** — data that actually persists (unlike your situationships)
- **Auth.js v5** — credentials-based auth, no magic links no more
- **Tailwind CSS v4** — pretty without trying too hard

---

## get it running

```bash
# install stuff
npm install

# set up your env
cp .env.example .env
# fill in DATABASE_URL + AUTH_SECRET (openssl rand -base64 32 goes hard)

# push the schema
npx prisma db push

# seed some products
npm run db:seed

# run it
npm run dev
```

hit `http://localhost:3000` and go off.

---

## what you can do

| vibe | route |
|---|---|
| browse the catalog | `/` |
| sign up / sign in | `/signin` |
| your dashboard | `/dashboard` |
| order history | `/dashboard/orders` |
| all your deliveries | `/dashboard/deliveries` |
| start a subscription | `/dashboard/subscribe/[productId]` |
| manage a sub, skip days | `/dashboard/subscriptions/[id]` |
| admin catalog panel | `/admin` |

---

## become admin

```sql
UPDATE "User" SET "isAdmin" = true WHERE email = 'you@example.com';
```

then `/admin` unlocks. no gatekeeping.

---

## the data model (for the nerds)

- `User` — you, with a hashed password so we're not storing plaintext like it's 2009
- `Product` — the milk (full cream, toned, oat, whatever)
- `Subscription` — you × product × quantity per day
- `SkipDate` — vacation? hangover? skip it, we don't judge
- `CartItem` — your basket before you commit
- `Order` / `OrderItem` — one-time purchases for when subscriptions feel like too much
- `Delivery` — every delivery, logged

---

## not built yet (roadmap era)

- [ ] payments (upi/wallet, it's coming bestie)
- [ ] delivery agent app
- [ ] live tracking
- [ ] auto-delivery cron job (the table is ready, the cron is not)
