export type User = {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
};

export type ShortUrl = {
  id: string;
  shortKey: string;
  longUrl: string;
  userId: string | null;
  isActive: boolean;
  clickCount: number;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ClickEvent = {
  id: string;
  shortUrlId: string;
  shortKey: string;
  ipAddress: string | null;
  userAgent: string | null;
  referrer: string | null;
  createdAt: string;
};

export type UrlAnalytics = {
  url: ShortUrl;
  totalClicks: number;
  recentClicks: ClickEvent[];
  clicksByDay: { day: string; count: number }[];
};
