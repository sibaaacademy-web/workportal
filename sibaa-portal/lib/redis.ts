import { Redis } from "@upstash/redis";
import { DEFAULT_PORTAL_STATE, sanitizePortalState } from "./defaultData";
import { PortalState } from "@/types/portal";

const PORTAL_KEY = "sibaa:workportal:state:v1";

let memoryFallback: PortalState = structuredClone(DEFAULT_PORTAL_STATE);

function getRedisClient(): Redis | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    "";

  if (!url || !token || !url.startsWith("http")) {
    return null;
  }

  try {
    return new Redis({
      url: url.trim(),
      token: token.trim(),
    });
  } catch (err) {
    console.error("Failed to initialize Upstash Redis:", err);
    return null;
  }
}

export async function loadPortalState(): Promise<{
  state: PortalState;
  storageMode: "upstash-redis" | "memory-fallback";
}> {
  const redis = getRedisClient();
  if (!redis) {
    return { state: sanitizePortalState(memoryFallback), storageMode: "memory-fallback" };
  }

  try {
    const stored = await redis.get<PortalState>(PORTAL_KEY);
    if (!stored) {
      const initial = sanitizePortalState(DEFAULT_PORTAL_STATE);
      await redis.set(PORTAL_KEY, initial);
      return { state: initial, storageMode: "upstash-redis" };
    }
    return { state: sanitizePortalState(stored), storageMode: "upstash-redis" };
  } catch (error) {
    console.error("Redis GET error, using fallback:", error);
    return { state: sanitizePortalState(memoryFallback), storageMode: "memory-fallback" };
  }
}

export async function savePortalState(nextState: PortalState): Promise<{
  state: PortalState;
  storageMode: "upstash-redis" | "memory-fallback";
}> {
  const cleanState = sanitizePortalState({
    ...nextState,
    lastUpdated: new Date().toISOString(),
  });

  memoryFallback = cleanState;

  const redis = getRedisClient();
  if (!redis) {
    return { state: cleanState, storageMode: "memory-fallback" };
  }

  try {
    await redis.set(PORTAL_KEY, cleanState);
    return { state: cleanState, storageMode: "upstash-redis" };
  } catch (error) {
    console.error("Redis SET error, saved to fallback:", error);
    return { state: cleanState, storageMode: "memory-fallback" };
  }
}
