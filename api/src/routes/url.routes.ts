import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  generateShortKey,
  isValidCustomAlias,
  RESERVED_ALIASES,
} from "../utils/short-key.js";

export const urlRouter = Router();

const appBaseUrl = process.env.APP_BASE_URL || "http://localhost:4000";

// create short url schema
const createShortUrlSchema = z.object({
  longUrl: z.string().url(),
  customAlias: z.string().optional(),
  expiresAt: z.coerce.date().optional(),
});

async function createUniqueShortKey() {
  for (let attempt = 0; attempt < 5; attempt++) {
    const shortKey = generateShortKey(7);

    const existing = await prisma.shortUrl.findUnique({
      where: {
        shortKey,
      },
    });

    if (!existing) {
      return shortKey;
    }

    throw new Error("Failed to create unique short key");
  }
}

urlRouter.post("/", requireAuth, async (req, res) => {
  // validate request body
  const parsedBody = createShortUrlSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: "Invalid request body",
      errors: z.flattenError(parsedBody.error).fieldErrors,
    });
  }

  const { longUrl, customAlias, expiresAt } = parsedBody.data;

  let shortKey: string;

  if (customAlias) {
    if (!isValidCustomAlias(customAlias)) {
      return res.status(400).json({
        message:
          "Invalid custom alias must be alphanumeric and can only contain hyphens and underscores",
      });
    }

    if (RESERVED_ALIASES.has(customAlias.toLocaleLowerCase())) {
      return res.status(400).json({
        message: "Custom alias cannot be a reserved alias",
      });
    }

    const existingAlias = await prisma.shortUrl.findUnique({
      where: {
        shortKey: customAlias,
      },
    });

    if (existingAlias) {
      return res.status(400).json({
        message: "Custom alias already exists",
      });
    }

    shortKey = customAlias;
  } else {
    shortKey = (await createUniqueShortKey()) as string;
  }

  const shortUrl = await prisma.shortUrl.create({
    data: {
      shortKey,
      longUrl,
      userId: req.user?.userId as string,
      ...(expiresAt ? { expiresAt } : {}),
    },
  });

  return res.status(201).json({
    id: shortUrl.id,
    shortKey: shortUrl.shortKey,
    longUrl: shortUrl.longUrl,
    shortUrl: `${appBaseUrl}/${shortUrl.shortKey}`,
    expiresAt: shortUrl.expiresAt,
    createdAt: shortUrl.createdAt,
  });
});

urlRouter.get("/", requireAuth, async (req, res) => {
  const urls = await prisma.shortUrl.findMany({
    where: {
      userId: req.user?.userId as string,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
  return res.status(200).json({ urls });
});

urlRouter.get("/:id", requireAuth, async (req, res) => {
  const { id } = req.params;

  const shortUrl = await prisma.shortUrl.findFirst({
    where: {
      id,
      userId: req.user?.userId as string,
    },
  });

  if (!shortUrl) {
    return res.status(404).json({
      message: "URL not found",
    });
  }

  return res.json({
    shortUrl,
  });
});

urlRouter.patch("/:id/disable", requireAuth, async (req, res) => {
  const url = await prisma.shortUrl.findFirst({
    where: {
      id: req.params.id as string,
      userId: req.user!.userId,
    },
  });

  if (!url) {
    return res.status(404).json({
      message: "URL not found",
    });
  }

  const updatedUrl = await prisma.shortUrl.update({
    where: {
      id: url.id,
    },
    data: {
      isActive: false,
    },
  });

  return res.json({ url: updatedUrl });
});

urlRouter.delete("/:id", requireAuth, async (req, res) => {
  const url = await prisma.shortUrl.findFirst({
    where: {
      id: req.params.id as string,
      userId: req.user!.userId,
    },
  });

  if (!url) {
    return res.status(404).json({
      message: "URL not found",
    });
  }

  await prisma.shortUrl.delete({
    where: {
      id: url.id,
    },
  });

  return res.json({
    message: "URL deleted",
  });
});

urlRouter.get("/:id/analytics", requireAuth, async (req, res) => {
  const url = await prisma.shortUrl.findFirst({
    where: {
      id: req.params.id as string,
      userId: req.user!.userId,
    },
  });

  if (!url) {
    return res.status(404).json({
      message: "URL not found",
    });
  }

  const recentClicks = await prisma.clickEvent.findMany({
    where: {
      shortUrlId: url.id,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 50,
  });

  const clicksByDay = await prisma.$queryRaw<{ day: Date; count: bigint }[]>`
      SELECT DATE("createdAt") as day, COUNT(*) as count
      FROM "ClickEvent"
      WHERE "shortUrlId" = ${url.id}
      GROUP BY DATE("createdAt")
      ORDER BY day DESC
      LIMIT 14
    `;

  return res.json({
    url,
    totalClicks: url.clickCount,
    recentClicks,
    clicksByDay: clicksByDay.map((row) => ({
      day: row.day,
      count: Number(row.count),
    })),
  });
});
