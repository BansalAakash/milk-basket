import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { signUp, signInWithPassword } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";

const ERRORS: Record<string, string> = {
  credentials: "Wrong email or password. Try again.",
  exists: "An account with this email already exists — sign in instead.",
  invalid: "Enter a valid email and a password of at least 8 characters.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; error?: string }>;
}) {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  const { mode, error } = await searchParams;
  const isSignup = mode === "signup";
  const errorMessage = error ? ERRORS[error] ?? "Something went wrong." : null;

  const inputClass =
    "w-full rounded-xl border border-zinc-300 dark:border-purple-800/60 px-4 py-3 bg-white dark:bg-[#150e23] dark:text-purple-100 placeholder:dark:text-purple-300/40";

  return (
    <div className="mx-auto max-w-md px-6 py-20 animate-[slide-up_0.5s_cubic-bezier(0.22,1,0.36,1)]">
      <div className="rounded-2xl bg-white/80 dark:bg-[#1a112c]/80 backdrop-blur border border-zinc-200/70 dark:border-purple-900/40 p-8 shadow-sm">
        <h1 className="text-2xl font-semibold mb-2 dark:text-purple-100">
          {isSignup ? "Create your account" : "Welcome back"}
        </h1>
        <p className="text-zinc-600 dark:text-purple-200/70 mb-6">
          {isSignup
            ? "Fresh milk every morning starts here."
            : "Sign in with your email and password."}
        </p>

        {errorMessage && (
          <p className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 px-4 py-3 text-sm">
            {errorMessage}
          </p>
        )}

        <form action={isSignup ? signUp : signInWithPassword} className="space-y-3">
          {isSignup && (
            <input name="name" placeholder="Full name" className={inputClass} />
          )}
          <input
            type="email"
            name="email"
            required
            placeholder="you@example.com"
            className={inputClass}
          />
          <input
            type="password"
            name="password"
            required
            minLength={isSignup ? 8 : 1}
            placeholder={isSignup ? "Password (8+ characters)" : "Password"}
            className={inputClass}
          />
          <SubmitButton
            pendingText={isSignup ? "Creating account…" : "Signing in…"}
            className="w-full py-3"
          >
            {isSignup ? "Create account" : "Sign in"}
          </SubmitButton>
        </form>

        <p className="mt-6 text-sm text-zinc-600 dark:text-purple-200/70 text-center">
          {isSignup ? (
            <>
              Already have an account?{" "}
              <Link href="/signin" className="text-sky-700 dark:text-purple-400 hover:underline">
                Sign in
              </Link>
            </>
          ) : (
            <>
              New here?{" "}
              <Link
                href="/signin?mode=signup"
                className="text-sky-700 dark:text-purple-400 hover:underline"
              >
                Create an account
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
