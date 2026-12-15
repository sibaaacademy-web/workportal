import { Redis } from "@upstash/redis";
import {
  INITIAL_DIVISIONS,
  INITIAL_USERS,
  INITIAL_LINKS,
  INITIAL_MESSAGES,
  INITIAL_DEADLINES,
  INITIAL_TASKS,
  INITIAL_NOTIFICATIONS,
} from "./portalDefaults";

let memoryData = {
  users: [...INITIAL_USERS],
  divisions: [...INITIAL_DIVISIONS],
  links: [...INITIAL_LINKS],
  messages: [...INITIAL_MESSAGES],
  deadlines: [...INITIAL_DEADLINES],
  tasks: [...INITIAL_TASKS],
  notifications: [...INITIAL_NOTIFICATIONS],
  presence: {},
  payslips: [],
};

function sanitizeDivisions(divs) {
  if (!Array.isArray(divs) || divs.length === 0) return [...INITIAL_DIVISIONS];
  const seen = new Set();
  return divs.map((d, idx) => {
    let id = String(d.id || `div-${idx + 1}`);
    if (seen.has(id)) {
      id = `${id}-${idx + 1}`;
    }
    seen.add(id);
    return {
      ...d,
      id,
      name: d.name,
      color: d.color || "#73A270",
    };
  });
}

function cleanEnvValue(val) {
  if (!val) return "";
  return String(val).trim().replace(/^["']|["']$/g, "");
}

async function resolveRuntimeEnv() {
  let cfEnv = {};
  try {
    const cf = await import("@opennextjs/cloudflare");
    if (cf?.getCloudflareContext) {
      const ctx = await cf.getCloudflareContext({ async: true });
      cfEnv = ctx?.env || {};
    }
  } catch {
    // Abaikan jika berjalan di Vercel atau Node lokal
  }

  const url = cleanEnvValue(
    cfEnv.KV_REST_API_URL ||
      cfEnv.UPSTASH_REDIS_REST_URL ||
      process.env.KV_REST_API_URL ||
      process.env.UPSTASH_REDIS_REST_URL
  );

  const token = cleanEnvValue(
    cfEnv.KV_REST_API_TOKEN ||
      cfEnv.UPSTASH_REDIS_REST_TOKEN ||
      process.env.KV_REST_API_TOKEN ||
      process.env.UPSTASH_REDIS_REST_TOKEN
  );

  return { url, token };
}

export async function getRedisClient() {
  const { url, token } = await resolveRuntimeEnv();
  if (url && token) {
    return new Redis({
      url,
      token,
      cache: "no-store",
    });
  }
  return null;
}

export async function loadPortalStore() {
  const redis = await getRedisClient();
  if (!redis) {
    return {
      ...memoryData,
      divisions: sanitizeDivisions(memoryData.divisions),
      storage: "local",
    };
  }

  try {
    let [
      users,
      divisions,
      links,
      messages,
      deadlines,
      tasks,
      notifications,
      presence,
      payslips,
    ] = await Promise.all([
      redis.get("sibaa_users"),
      redis.get("sibaa_divisions"),
      redis.get("sibaa_links"),
      redis.get("sibaa_messages"),
      redis.get("sibaa_deadlines"),
      redis.get("sibaa_tasks"),
      redis.get("sibaa_notifications"),
      redis.get("sibaa_presence"),
      redis.get("sibaa_payslips"),
    ]);

    const initOps = [];
    if (!users || !Array.isArray(users) || users.length === 0) {
      users = [...INITIAL_USERS];
      initOps.push(redis.set("sibaa_users", users));
    }
    if (!divisions || !Array.isArray(divisions) || divisions.length === 0) {
      divisions = [...INITIAL_DIVISIONS];
      initOps.push(redis.set("sibaa_divisions", divisions));
    } else {
      divisions = sanitizeDivisions(divisions);
    }
    if (!links) {
      links = [...INITIAL_LINKS];
      initOps.push(redis.set("sibaa_links", links));
    }
    if (!messages) {
      messages = [...INITIAL_MESSAGES];
      initOps.push(redis.set("sibaa_messages", messages));
    }
    if (!deadlines) {
      deadlines = [...INITIAL_DEADLINES];
      initOps.push(redis.set("sibaa_deadlines", deadlines));
    }
    if (!tasks) {
      tasks = [...INITIAL_TASKS];
      initOps.push(redis.set("sibaa_tasks", tasks));
    }
    if (!notifications) {
      notifications = [...INITIAL_NOTIFICATIONS];
      initOps.push(redis.set("sibaa_notifications", notifications));
    }
    if (!presence || typeof presence !== "object") {
      presence = {};
      initOps.push(redis.set("sibaa_presence", presence));
    }
    if (!payslips || !Array.isArray(payslips)) {
      payslips = [];
      initOps.push(redis.set("sibaa_payslips", payslips));
    }

    if (initOps.length > 0) {
      await Promise.all(initOps);
    }

    return {
      users,
      divisions,
      links,
      messages,
      deadlines,
      tasks,
      notifications,
      presence,
      payslips,
      storage: "cloud",
    };
  } catch (err) {
    console.error("Redis loadPortalStore error:", err);
    return {
      ...memoryData,
      divisions: sanitizeDivisions(memoryData.divisions),
      storage: "local",
      storageError: err?.message || "Gagal terhubung ke Upstash Redis",
    };
  }
}

export async function savePortalStore(partial) {
  const redis = await getRedisClient();
  const normalizedPartial = { ...partial };
  if (normalizedPartial.divisions !== undefined) {
    normalizedPartial.divisions = sanitizeDivisions(normalizedPartial.divisions);
  }

  if (redis) {
    const ops = [];
    if (normalizedPartial.users !== undefined) ops.push(redis.set("sibaa_users", normalizedPartial.users));
    if (normalizedPartial.divisions !== undefined) ops.push(redis.set("sibaa_divisions", normalizedPartial.divisions));
    if (normalizedPartial.links !== undefined) ops.push(redis.set("sibaa_links", normalizedPartial.links));
    if (normalizedPartial.messages !== undefined) ops.push(redis.set("sibaa_messages", normalizedPartial.messages));
    if (normalizedPartial.deadlines !== undefined) ops.push(redis.set("sibaa_deadlines", normalizedPartial.deadlines));
    if (normalizedPartial.tasks !== undefined) ops.push(redis.set("sibaa_tasks", normalizedPartial.tasks));
    if (normalizedPartial.notifications !== undefined) ops.push(redis.set("sibaa_notifications", normalizedPartial.notifications));
    if (normalizedPartial.presence !== undefined) ops.push(redis.set("sibaa_presence", normalizedPartial.presence));
    if (normalizedPartial.payslips !== undefined) ops.push(redis.set("sibaa_payslips", normalizedPartial.payslips));
    if (ops.length > 0) {
      await Promise.all(ops);
    }
  } else {
    memoryData = { ...memoryData, ...normalizedPartial };
  }
}

export async function resolveCurrentUser(cookieStore, requestHeaders = null) {
  const userId =
    cookieStore?.get("sibaa_user_id")?.value ||
    requestHeaders?.get("x-user-id") ||
    "";
  const legacyRole =
    cookieStore?.get("sibaa_auth")?.value ||
    requestHeaders?.get("x-user-role") ||
    "";
  const store = await loadPortalStore();

  if (userId) {
    const found = store.users.find((u) => u.id === userId);
    if (found) {
      const { pin, ...safeUser } = found;
      return { user: safeUser, store };
    }
  }

  if (legacyRole === "admin") {
    const adminUser = store.users.find((u) => u.role === "admin") || store.users[0];
    const { pin, ...safeUser } = adminUser;
    return { user: safeUser, store };
  }
  if (legacyRole === "advisor") {
    const advUser = store.users.find((u) => u.role === "advisor");
    if (advUser) {
      const { pin, ...safeUser } = advUser;
      return { user: safeUser, store };
    }
  }
  if (legacyRole === "staff" || legacyRole === "authenticated") {
    const staffUser = store.users.find((u) => u.role === "staff");
    if (staffUser) {
      const { pin, ...safeUser } = staffUser;
      return { user: safeUser, store };
    }
  }

  return { user: null, store };
}
