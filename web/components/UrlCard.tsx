import Link from "next/link";
import {
  BarChart3,
  Clock,
  ExternalLink,
  MousePointerClick,
} from "lucide-react";
import type { ShortUrl } from "@/app/types";
import { APP_BASE_URL } from "@/lib/api";
import { formatShortUrl, timeAgo, truncateUrl } from "@/lib/utils";

export function UrlCard({ url }: { url: ShortUrl }) {
  const shortLink = formatShortUrl(url.shortKey, APP_BASE_URL);
  const expired =
    url.expiresAt && new Date(url.expiresAt) < new Date();
  const active = url.isActive && !expired;

  return (
    <article className="group flex flex-col bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 h-full">
      <div
        className={`h-1 w-full shrink-0 ${active ? "bg-sky-500" : "bg-zinc-400"}`}
      />

      <CardBody url={url} shortLink={shortLink} active={active} expired={!!expired} />
    </article>
  );
}

function CardBody({
  url,
  shortLink,
  active,
  expired,
}: {
  url: ShortUrl;
  shortLink: string;
  active: boolean;
  expired: boolean;
}) {
  return (
    <div className="flex flex-col flex-1 p-4 gap-3">
      <div className="flex items-center gap-2 flex-wrap">
        <StatusBadge active={active} expired={expired} />
        <span className="text-[12px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
          /{url.shortKey}
        </span>
      </div>

      <h3 className="font-semibold text-[15px] leading-snug text-zinc-900 dark:text-zinc-50 line-clamp-2">
        <a
          href={url.longUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
          onClick={(e) => e.stopPropagation()}
        >
          {truncateUrl(url.longUrl, 56)}
          <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-60" />
        </a>
      </h3>

      <p className="text-[13px] text-sky-600 dark:text-sky-400 truncate font-medium">
        {shortLink}
      </p>

      <div className="flex-1" />

      <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800/60">
        <div className="flex items-center gap-3 text-[12px] text-zinc-400 dark:text-zinc-500">
          <div className="flex items-center gap-1">
            <MousePointerClick className="w-3.5 h-3.5" />
            <span>{url.clickCount}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            <span>{timeAgo(url.createdAt)}</span>
          </div>
        </div>

        <Link
          href={`/urls/${url.id}`}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Analytics
        </Link>
      </div>
    </div>
  );
}

function StatusBadge({
  active,
  expired,
}: {
  active: boolean;
  expired: boolean;
}) {
  if (expired) {
    return (
      <span className="inline-flex text-[11px] font-bold px-2 py-0.5 rounded-md tracking-wide bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
        EXPIRED
      </span>
    );
  }
  if (!active) {
    return (
      <span className="inline-flex text-[11px] font-bold px-2 py-0.5 rounded-md tracking-wide bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
        DISABLED
      </span>
    );
  }
  return (
    <span className="inline-flex text-[11px] font-bold px-2 py-0.5 rounded-md tracking-wide bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
      ACTIVE
    </span>
  );
}
