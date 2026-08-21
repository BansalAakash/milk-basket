"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  pendingText,
  className = "",
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`relative inline-flex items-center justify-center gap-2 rounded-full bg-zinc-700 text-zinc-100 dark:bg-purple-600 dark:text-purple-50 font-medium hover:bg-zinc-600 dark:hover:bg-purple-500 disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
    >
      {pending && (
        <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" />
      )}
      <span>{pending ? pendingText ?? "Working…" : children}</span>
    </button>
  );
}
