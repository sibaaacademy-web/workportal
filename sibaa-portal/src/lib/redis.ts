import { Redis } from "@upstash/redis";

// Mendukung otomatis baik KV_REST_API_* (bawaan Vercel Upstash Integration)
// maupun UPSTASH_REDIS_REST_*
const redisUrl =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const redisToken =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

if (!redisUrl || !redisToken) {
  console.warn(
    "[SIBAA PORTAL] KV_REST_API_URL / KV_REST_API_TOKEN belum dikonfigurasi!"
  );
}

export const redis = new Redis({
  url: redisUrl || "https://example.upstash.io",
  token: redisToken || "missing-token",
});

export const isRedisConfigured = Boolean(redisUrl && redisToken);
export const PORTAL_DATA_KEY = "sibaa:workportal:v6:data";
