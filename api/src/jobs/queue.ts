import { Queue } from "bullmq";
import { Redis as IORedis } from "ioredis";

export const redisConnection = new IORedis({
  host: process.env.REDIS_HOST || "localhost",
  port: Number(process.env.REDIS_PORT || 6379),
  maxRetriesPerRequest: null,
});

export type ClickAnalyticsJob = {
  shortUrlId: string;
  shortKey: string;
  ipAddress: string;
  userAgent: string;
  referrer: string;
};

export const clickAnalyticsQueue = new Queue<ClickAnalyticsJob>(
  "click-analytics",
  {
    connection: redisConnection,
  },
);
