"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, Link2, Loader2 } from "lucide-react";
import { api, APP_BASE_URL, getApiErrorMessage, parseApiError } from "@/lib/api";
import { Field, inputClass } from "@/components/forms";
import { copyToClipboard, formatShortUrl } from "@/lib/utils";

type CreatedUrl = {
  id: string;
  shortKey: string;
  longUrl: string;
  shortUrl: string;
  expiresAt: string | null;
  createdAt: string;
};

export default function CreatePage() {
  const router = useRouter();
  const [longUrl, setLongUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState<CreatedUrl | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("url_shortener_token")) {
      router.replace("/login");
    }
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    setCreated(null);

    try {
      const body: Record<string, string> = { longUrl };
      if (customAlias.trim()) body.customAlias = customAlias.trim();
      if (expiresAt) body.expiresAt = new Date(expiresAt).toISOString();

      const { data } = await api.post<CreatedUrl>("/urls", body);
      setCreated(data);
    } catch (err) {
      const parsed = parseApiError(err);
      setError(getApiErrorMessage(parsed));
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!created) return;
    const ok = await copyToClipboard(
      created.shortUrl || formatShortUrl(created.shortKey, APP_BASE_URL),
    );
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Shorten a URL
        </h1>
        <p className="text-[14px] text-zinc-500 dark:text-zinc-400 mt-1">
          Paste a long link and optionally set a custom alias or expiry
        </p>
      </div>

      <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-sm">
        {error && (
          <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        {created ? (
          <SuccessPanel
            created={created}
            copied={copied}
            onCopy={handleCopy}
            onCreateAnother={() => {
              setCreated(null);
              setLongUrl("");
              setCustomAlias("");
              setExpiresAt("");
            }}
          />
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Field label="Long URL" error={undefined}>
              <input
                type="url"
                placeholder="https://example.com/very/long/path"
                value={longUrl}
                onChange={(e) => setLongUrl(e.target.value)}
                className={inputClass(false)}
                required
              />
            </Field>

            <Field label="Custom alias (optional)" error={undefined}>
              <input
                type="text"
                placeholder="my-link"
                value={customAlias}
                onChange={(e) => setCustomAlias(e.target.value)}
                className={inputClass(false)}
              />
            </Field>

            <Field label="Expires at (optional)" error={undefined}>
              <input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className={inputClass(false)}
              />
            </Field>

            <button
              type="submit"
              disabled={loading || !longUrl.trim()}
              className="w-full flex items-center justify-center gap-2 py-2.5 mt-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-black font-semibold text-[15px] hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? "Creating…" : "Create short link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function SuccessPanel({
  created,
  copied,
  onCopy,
  onCreateAnother,
}: {
  created: CreatedUrl;
  copied: boolean;
  onCopy: () => void;
  onCreateAnother: () => void;
}) {
  const link =
    created.shortUrl || formatShortUrl(created.shortKey, APP_BASE_URL);

  return (
    <div className="text-center space-y-5">
      <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center mx-auto">
        <Link2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
      </div>
      <div>
        <p className="font-semibold text-zinc-900 dark:text-zinc-50">
          Link created!
        </p>
        <p className="text-sm text-sky-600 dark:text-sky-400 break-all mt-2">
          {link}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <button
          onClick={onCopy}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-black text-sm font-medium hover:opacity-90 transition-opacity"
        >
          {copied ? (
            <Check className="w-4 h-4" />
          ) : (
            <Copy className="w-4 h-4" />
          )}
          {copied ? "Copied!" : "Copy link"}
        </button>
        <Link
          href={`/urls/${created.id}`}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
        >
          View analytics
        </Link>
      </div>

      <button
        onClick={onCreateAnother}
        className="text-[13px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 underline"
      >
        Create another link
      </button>
    </div>
  );
}
