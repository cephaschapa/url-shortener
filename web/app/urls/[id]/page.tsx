"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Loader2,
  Trash2,
  Ban,
} from "lucide-react";
import { api, APP_BASE_URL, getApiErrorMessage, parseApiError } from "@/lib/api";
import type { UrlAnalytics } from "@/app/types";
import { formatShortUrl, timeAgo, truncateUrl } from "@/lib/utils";

export default function UrlAnalyticsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<UrlAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("url_shortener_token")) {
      router.replace("/login");
      return;
    }
    void loadAnalytics();
  }, [id, router]);

  async function loadAnalytics() {
    try {
      setLoading(true);
      setError("");
      const { data: res } = await api.get<UrlAnalytics>(`/urls/${id}/analytics`);
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(parseApiError(err)));
    } finally {
      setLoading(false);
    }
  }

  async function handleDisable() {
    if (!data || !confirm("Disable this short link?")) return;
    setActionLoading(true);
    try {
      await api.patch(`/urls/${id}/disable`);
      await loadAnalytics();
    } catch (err) {
      alert(getApiErrorMessage(parseApiError(err)));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDelete() {
    if (!data || !confirm("Delete this short link permanently?")) return;
    setActionLoading(true);
    try {
      await api.delete(`/urls/${id}`);
      router.push("/");
    } catch (err) {
      alert(getApiErrorMessage(parseApiError(err)));
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 flex justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <BackLink />
        <p className="text-zinc-500 dark:text-zinc-400 mt-8">{error || "Not found"}</p>
      </div>
    );
  }

  const shortLink = formatShortUrl(data.url.shortKey, APP_BASE_URL);
  const maxClicks = Math.max(...data.clicksByDay.map((d) => d.count), 1);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <BackLink />

      <div className="mt-6 mb-8">
        <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400 font-medium text-sm break-all">
          {shortLink}
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 mt-2">
          Analytics
        </h1>
        <p className="text-[14px] text-zinc-500 dark:text-zinc-400 mt-1 break-all">
          {truncateUrl(data.url.longUrl, 80)}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard label="Total clicks" value={String(data.totalClicks)} />
        <StatCard
          label="Status"
          value={data.url.isActive ? "Active" : "Disabled"}
        />
        <StatCard label="Created" value={timeAgo(data.url.createdAt)} />
      </div>

      {data.clicksByDay.length > 0 && (
        <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 mb-6">
          <h2 className="text-[15px] font-semibold mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Clicks by day
          </h2>
          <div className="flex items-end gap-2 h-32">
            {[...data.clicksByDay].reverse().map((row) => (
              <div
                key={String(row.day)}
                className="flex-1 flex flex-col items-center gap-1 min-w-0"
              >
                <ClickBar
                  heightPct={(row.count / maxClicks) * 100}
                  count={row.count}
                />
                <span className="text-[10px] text-zinc-400 truncate w-full text-center">
                  {new Date(row.day).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 mb-6">
        <h2 className="text-[15px] font-semibold mb-4">Recent clicks</h2>
        {data.recentClicks.length === 0 ? (
          <p className="text-[13px] text-zinc-500">No clicks recorded yet.</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {data.recentClicks.map((click) => (
              <li
                key={click.id}
                className="py-3 flex items-center justify-between gap-4 text-[13px]"
              >
                <span className="text-zinc-500 dark:text-zinc-400">
                  {click.referrer || "Direct"}
                </span>
                <span className="text-zinc-400 shrink-0">
                  {timeAgo(click.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
        {data.url.isActive && (
          <button
            onClick={handleDisable}
            disabled={actionLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-zinc-300 dark:border-zinc-700 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-900 disabled:opacity-50"
          >
            <Ban className="w-4 h-4" />
            Disable
          </button>
        )}
        <button
          onClick={handleDelete}
          disabled={actionLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-sm font-medium hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
          Delete
        </button>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-1.5 text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
    >
      <ArrowLeft className="w-4 h-4" />
      Back to links
    </Link>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
      <p className="text-[12px] text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className="text-xl font-bold mt-1 text-zinc-900 dark:text-zinc-50">
        {value}
      </p>
    </div>
  );
}

function ClickBar({
  heightPct,
  count,
}: {
  heightPct: number;
  count: number;
}) {
  return (
    <>
      <div
        className="w-full bg-sky-500 dark:bg-sky-400 rounded-t-md min-h-[4px] transition-all"
        style={{ height: `${Math.max(heightPct, 4)}%` }}
        title={`${count} clicks`}
      />
      <span className="text-[10px] font-medium text-zinc-600 dark:text-zinc-400">
        {count}
      </span>
    </>
  );
}
