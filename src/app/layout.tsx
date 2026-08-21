import type { Metadata } from "next";
import Link from "next/link";
import { Geist } from "next/font/google";
import "./globals.css";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ThemeScript } from "@/components/ThemeScript";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Milk Delivery",
  description: "Daily fresh milk to your door",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  const cartCount = session?.user?.id
    ? (
        await prisma.cartItem.aggregate({
          where: { userId: session.user.id },
          _sum: { quantity: true },
        })
      )._sum.quantity ?? 0
    : 0;
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} h-full antialiased`}>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full flex flex-col text-zinc-800 dark:text-purple-100">
        <header className="sticky top-0 z-30 backdrop-blur-md bg-zinc-100/80 dark:bg-[#181028]/80 border-b border-zinc-200/70 dark:border-purple-900/40">
          <div className="mx-auto max-w-5xl px-6 py-3.5 flex items-center justify-between">
            <Link
              href="/"
              className="font-semibold text-lg flex items-center gap-2 hover:opacity-80"
            >
              <span className="text-2xl">🥛</span>
              <span>Milk Delivery</span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link
                href="/"
                className="px-3 py-1.5 rounded-full hover:bg-zinc-200/70 dark:hover:bg-purple-900/40 dark:text-purple-200"
              >
                Shop
              </Link>
              {session?.user && (
                <>
                  <Link
                    href="/cart"
                    className="px-3 py-1.5 rounded-full hover:bg-zinc-200/70 dark:hover:bg-purple-900/40 dark:text-purple-200 flex items-center gap-1.5"
                  >
                    Cart
                    {cartCount > 0 && (
                      <span className="rounded-full bg-sky-600 dark:bg-purple-500 text-white text-xs px-1.5 py-0.5 leading-none">
                        {cartCount}
                      </span>
                    )}
                  </Link>
                  <Link
                    href="/dashboard"
                    className="px-3 py-1.5 rounded-full hover:bg-zinc-200/70 dark:hover:bg-purple-900/40 dark:text-purple-200"
                  >
                    Dashboard
                  </Link>
                </>
              )}
              {session?.user ? (
                <form
                  action={async () => {
                    "use server";
                    await signOut({ redirectTo: "/" });
                  }}
                >
                  <button className="px-3 py-1.5 rounded-full text-zinc-600 dark:text-purple-300/80 hover:bg-zinc-200/70 dark:hover:bg-purple-900/40 hover:text-zinc-800 dark:hover:text-purple-100">
                    Sign out
                  </button>
                </form>
              ) : (
                <Link
                  href="/signin"
                  className="ml-2 rounded-full bg-zinc-700 dark:bg-purple-600 text-zinc-100 dark:text-purple-50 px-4 py-1.5 hover:bg-zinc-600 dark:hover:bg-purple-500 active:scale-[0.97]"
                >
                  Sign in
                </Link>
              )}
              <span className="ml-2">
                <ThemeToggle />
              </span>
            </nav>
          </div>
        </header>
        <main className="flex-1 animate-[fade-in_0.35s_ease-out]">{children}</main>
        <footer className="border-t border-zinc-200/70 dark:border-purple-900/40 py-6 text-center text-sm text-zinc-500 dark:text-purple-300/60">
          © Milk Delivery
        </footer>
      </body>
    </html>
  );
}
