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
};

export function getRedisClient() {
  const url =
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    return new Redis({ url, token });
  }
  return null;
}

export async function loadPortalStore() {
  const redis = getRedisClient();
  if (!redis) {
    return { ...memoryData, storage: "local" };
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
    ] = await Promise.all([
      redis.get("sibaa_users"),
      redis.get("sibaa_divisions"),
      redis.get("sibaa_links"),
      redis.get("sibaa_messages"),
      redis.get("sibaa_deadlines"),
      redis.get("sibaa_tasks"),
      redis.get("sibaa_notifications"),
      redis.get("sibaa_presence"),
    ]);

    const initOps = [];
    if (!users || !Array.isArray(users) || users.length === 0) {
      users = [...INITIAL_USERS];
      initOps.push(redis.set("sibaa_users", users));
    }
    if (!divisions || !Array.isArray(divisions) || divisions.length === 0) {
      divisions = [...INITIAL_DIVISIONS];
      initOps.push(redis.set("sibaa_divisions", divisions));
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
      storage: "cloud",
    };
  } catch (err) {
    return { ...memoryData, storage: "local" };
  }
}

export async function savePortalStore(partial) {
  const redis = getRedisClient();

  if (redis) {
    const ops = [];
    if (partial.users !== undefined) ops.push(redis.set("sibaa_users", partial.users));
    if (partial.divisions !== undefined) ops.push(redis.set("sibaa_divisions", partial.divisions));
    if (partial.links !== undefined) ops.push(redis.set("sibaa_links", partial.links));
    if (partial.messages !== undefined) ops.push(redis.set("sibaa_messages", partial.messages));
    if (partial.deadlines !== undefined) ops.push(redis.set("sibaa_deadlines", partial.deadlines));
    if (partial.tasks !== undefined) ops.push(redis.set("sibaa_tasks", partial.tasks));
    if (partial.notifications !== undefined) ops.push(redis.set("sibaa_notifications", partial.notifications));
    if (partial.presence !== undefined) ops.push(redis.set("sibaa_presence", partial.presence));
    if (ops.length > 0) {
      await Promise.all(ops);
    }
  } else {
    memoryData = { ...memoryData, ...partial };
  }
}

export async function resolveCurrentUser(cookieStore) {
  const userId = cookieStore.get("sibaa_user_id")?.value;
  const legacyRole = cookieStore.get("sibaa_auth")?.value;
  const store = await loadPortalStore();

  if (userId) {
    const found = store.users.find((u) => u.id === userId);
    if (found) {
      const { pin, ...safeUser } = found;
      return { user: safeUser, store };
    }
  }

  // Fallback for legacy cookie sessions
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
