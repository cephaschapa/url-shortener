import "dotenv/config";
import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth.routes.js";
import { urlRouter } from "./routes/url.routes.js";
import { prisma } from "./lib/prisma.js";
import { redisConnection, clickAnalyticsQueue } from "./jobs/queue.js";

const app = express();
const port = Number(process.env.PORT || 4000);
const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";

app.set("trust proxy", 1);

app.use(
  cors({
    origin: frontendUrl,
    credentials: true,
  }),
);

app.use(express.json());

app.get("/health", (_req, res) => {
  return res.json({
    status: "ok",
    service: "url-shortener-api",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRouter);
app.use("/api/urls", urlRouter);

app.get("/:shortKey", async (req, res) => {
  const { shortKey } = req.params;

  if (shortKey.startsWith("api")) {
    return res.status(404).json({
      message: "Not found",
    });
  }

  const cacheKey = `short_url:${shortKey}`;

  let mapping: {
    id: string;
    shortKey: string;
    longUrl: string;
    expiresAt: string | null;
    isActive: boolean;
  } | null = null;

  try {
    const cached = await redisConnection.get(cacheKey);

    if (cached) {
      mapping = JSON.parse(cached);
    }
  } catch (error) {
    console.error("Redis read failed:", error);
  }

  if (!mapping) {
    const url = await prisma.shortUrl.findUnique({
      where: {
        shortKey,
      },
    });

    if (!url) {
      return res.status(404).json({
        message: "Short URL not found",
      });
    }

    mapping = {
      id: url.id,
      shortKey: url.shortKey,
      longUrl: url.longUrl,
      expiresAt: url.expiresAt ? url.expiresAt.toISOString() : null,
      isActive: url.isActive,
    };

    try {
      await redisConnection.set(
        cacheKey,
        JSON.stringify(mapping),
        "EX",
        60 * 60,
      );
    } catch (error) {
      console.error("Redis write failed:", error);
    }
  }

  if (!mapping.isActive) {
    return res.status(404).json({
      message: "Short URL not found",
    });
  }

  if (mapping.expiresAt && new Date(mapping.expiresAt) < new Date()) {
    return res.status(410).json({
      message: "Short URL has expired",
    });
  }

  await clickAnalyticsQueue.add("record-click", {
    shortUrlId: mapping.id,
    shortKey: mapping.shortKey,
    ipAddress: req.ip as string,
    userAgent: req.headers["user-agent"] as string,
    referrer: (req.headers.referer || req.headers.referrer) as string,
  });

  return res.redirect(302, mapping.longUrl);
});

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(err);

    return res.status(500).json({
      message: err.message || "Internal server error",
    });
  },
);

app.listen(port, () => {
  console.log(`URL Shortener API running on http://localhost:${port}`);
});
