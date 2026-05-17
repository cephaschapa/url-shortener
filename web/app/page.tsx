"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Link2, Loader2, PlusSquare } from "lucide-react";
import { api } from "@/lib/api";
import type { ShortUrl } from "@/app/types";
import { UrlCard } from "@/components/UrlCard";
import { UrlCardSkeleton } from "@/components/UrlCardSkeleton";

export default function HomePage() {
  const router = useRouter();
  const [urls, setUrls] = useState<ShortUrl[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");

  useEffect(() => {
    if (!localStorage.getItem("url_shortener_token")) {
      router.replace("/login");
      return;
    }
    void fetchUrls();
  }, [router]);

  async function fetchUrls() {
    try {
      setLoading(true);
      setError(null);
      const { data } = await api.get<{ urls: ShortUrl[] }>("/urls");
      setUrls(data.urls);
    } catch {
      setError("Failed to load links. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const visibleUrls = useMemo(() => {
    if (filter === "active") {
      return urls.filter((u) => u.isActive);
    }
    if (filter === "inactive") {
      return urls.filter((u) => !u.isActive);
    }
    return urls;
  }, [urls, filter]);

  const filters: { key: typeof filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "inactive", label: "Inactive" },
  ];

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <PageHeader />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <UrlCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <PageHeader />
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <p className="text-zinc-500 dark:text-zinc-400">{error}</p>
          <button
            onClick={() => fetchUrls()}
            className="px-5 py-2 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-black text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <PageHeader />

      {urls.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 mb-8 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {filters.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                filter === key
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-black"
                  : "bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {visibleUrls.length === 0 ? (
        <EmptyState filtered={filter !== "all" || urls.length > 0} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleUrls.map((url) => (
            <UrlCard key={url.id} url={url} />
          ))}
        </div>
      )}
    </div>
  );
}

function PageHeader() {
  return (
    <div className="flex items-start justify-between gap-4 mb-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Your links
        </h1>
        <p className="text-[14px] text-zinc-500 dark:text-zinc-400 mt-1">
          Create, manage, and track your short URLs
        </p>
      </div>
      <Link
        href="/create"
        className="inline-flex items-center gap-2 shrink-0 px-4 py-2 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-black text-sm font-medium hover:opacity-90 transition-opacity"
      >
        <PlusSquare className="w-4 h-4" />
        <span className="hidden sm:inline">New link</span>
      </Link>
    </div>
  );
}

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
      <div className="w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center">
        <Link2
          className="w-7 h-7 text-zinc-400 dark:text-zinc-600"
          strokeWidth={1.5}
        />
      </div>
      <div>
        <p className="font-semibold text-zinc-900 dark:text-zinc-50">
          {filtered ? "No links match this filter" : "No links yet"}
        </p>
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400 mt-1">
          {filtered
            ? "Try a different filter or create a new short link."
            : "Create your first short link to get started."}
        </p>
      </div>
      {!filtered && (
        <Link
          href="/create"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-black text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <PlusSquare className="w-4 h-4" />
          Create a link
        </Link>
      )}
    </div>
  );
}
