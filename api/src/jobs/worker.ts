import "dotenv/config";
import { Worker } from "bullmq";
import { prisma } from "../lib/prisma.js";
import { type ClickAnalyticsJob, redisConnection } from "./queue.js";

const worker = new Worker<ClickAnalyticsJob>(
  "click-analytics",
  async (job) => {
    const { shortUrlId, shortKey, ipAddress, userAgent, referrer } = job.data;

    await prisma.$transaction([
      prisma.clickEvent.create({
        data: {
          shortUrlId,
          shortKey,
          ipAddress: ipAddress || null,
          userAgent: userAgent || null,
          referrer: referrer || null,
        },
      }),
      prisma.shortUrl.update({
        where: { id: shortUrlId },
        data: { clickCount: { increment: 1 } },
      }),
    ]);
  },
  { connection: redisConnection },
);

worker.on("failed", (job, error) => {
  console.error("Click analytics job failed", { jobId: job?.id, error });
});

console.log("Click analytics worker started");
