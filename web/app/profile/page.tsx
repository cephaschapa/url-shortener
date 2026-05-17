"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Link2, Loader2, LogOut, Mail, User } from "lucide-react";
import { api, parseApiError } from "@/lib/api";
import type { User as UserType } from "@/app/types";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("url_shortener_token")) {
      router.replace("/login");
      return;
    }
    void loadProfile();
  }, [router]);

  async function loadProfile() {
    try {
      const { data } = await api.get<{ user: UserType }>("/auth/me");
      setUser(data.user);
    } catch (err) {
      console.error(parseApiError(err));
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("url_shortener_token");
    router.push("/login");
  }

  if (loading) {
    return (
      <div className="max-w-xl mx-auto px-4 py-8 flex justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-8">
        <p className="text-zinc-500">Could not load profile.</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Profile
        </h1>
        <p className="text-[14px] text-zinc-500 dark:text-zinc-400 mt-1">
          Your account details
        </p>
      </div>

      <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
        <div className="h-1 w-full bg-sky-500" />
        <ProfileBody user={user} onLogout={handleLogout} />
      </div>
    </div>
  );
}

function ProfileBody({
  user,
  onLogout,
}: {
  user: UserType;
  onLogout: () => void;
}) {
  return (
    <div className="p-6 sm:p-8 space-y-6">
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center">
          <Link2 className="w-7 h-7 text-zinc-500" strokeWidth={1.5} />
        </div>
        <div>
          <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {user.name}
          </p>
          <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
            ShortLink member
          </p>
        </div>
      </div>

      <ul className="space-y-4">
        <ProfileRow icon={User} label="Name" value={user.name} />
        <ProfileRow icon={Mail} label="Email" value={user.email} />
        {user.createdAt && (
          <ProfileRow
            icon={Calendar}
            label="Joined"
            value={new Date(user.createdAt).toLocaleDateString(undefined, {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          />
        )}
      </ul>

      <button
        onClick={onLogout}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-[15px] font-medium hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
      >
        <LogOut className="w-4 h-4" />
        Log out
      </button>
    </div>
  );
}

function ProfileRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof User;
  label: string;
  value: string;
}) {
  return (
    <li className="flex items-start gap-3">
      <Icon className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
      <div>
        <p className="text-[12px] text-zinc-500 dark:text-zinc-400">{label}</p>
        <p className="text-[14px] text-zinc-900 dark:text-zinc-50">{value}</p>
      </div>
    </li>
  );
}
