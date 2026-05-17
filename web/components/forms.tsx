export function inputClass(hasError: boolean) {
  return [
    "w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-zinc-950",
    "text-[15px] text-zinc-900 dark:text-zinc-50",
    "placeholder:text-zinc-400 dark:placeholder:text-zinc-600",
    "outline-none transition-colors",
    "focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-zinc-100/10",
    hasError
      ? "border-red-400 dark:border-red-600"
      : "border-zinc-300 dark:border-zinc-700 focus:border-zinc-400 dark:focus:border-zinc-500",
  ].join(" ");
}

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-[13px] font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
        {label}
      </label>
      {children}
      {error && (
        <p className="mt-1 text-[12px] text-red-500 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
