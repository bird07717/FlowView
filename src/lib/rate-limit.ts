export interface RateLimitSnapshot {
  allowed: boolean;
  reason?: string;
  retryAfterSec?: number;
  burstLimit: number;
  burstRemaining: number;
  windowMinutes: number;
  windowLimit: number;
  windowRemaining: number;
  dailyLimit: number;
  dailyRemaining: number;
  dailyDate: string;
}

interface RateLimitStore {
  ipTimestamps: Map<string, number[]>;
  dailyDate: string;
  dailyCount: number;
}

const BURST_WINDOW_MS = 30 * 1000;
const BURST_LIMIT = Number(process.env.AI_RATE_LIMIT_BURST ?? 6);
const WINDOW_MS = 10 * 60 * 1000;
const WINDOW_LIMIT = Number(process.env.AI_RATE_LIMIT_MAX_PER_WINDOW ?? 25);
const DAILY_LIMIT = Number(process.env.AI_DAILY_MAX_CALLS ?? 300);

const GLOBAL_KEY = "__flowview_ai_rate_limiter__";

function getBeijingDateString(): string {
  const formatter = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date()).replace(/\//g, "-");
}

function getStore(): RateLimitStore {
  const g = globalThis as unknown as Record<string, RateLimitStore | undefined>;
  const today = getBeijingDateString();
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = {
      ipTimestamps: new Map(),
      dailyDate: today,
      dailyCount: 0,
    };
  }
  const store = g[GLOBAL_KEY]!;
  if (store.dailyDate !== today) {
    store.dailyDate = today;
    store.dailyCount = 0;
  }
  return store;
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "local-client";
}

function pruneTimestamps(list: number[], now: number): number[] {
  const cutoff = now - WINDOW_MS;
  return list.filter((ts) => ts > cutoff);
}

function computeSnapshot(
  store: RateLimitStore,
  ip: string,
  now: number
): { snapshot: RateLimitSnapshot; recent: number[] } {
  const raw = store.ipTimestamps.get(ip) ?? [];
  const recent = pruneTimestamps(raw, now);
  if (recent.length !== raw.length) {
    if (recent.length === 0) store.ipTimestamps.delete(ip);
    else store.ipTimestamps.set(ip, recent);
  }

  const burstHits = recent.filter((ts) => ts > now - BURST_WINDOW_MS);
  const burstRemaining = Math.max(0, BURST_LIMIT - burstHits.length);
  const windowRemaining = Math.max(0, WINDOW_LIMIT - recent.length);
  const dailyRemaining = Math.max(0, DAILY_LIMIT - store.dailyCount);

  if (store.dailyCount >= DAILY_LIMIT) {
    return {
      recent,
      snapshot: {
        allowed: false,
        reason: `今日全站 AI 调用额度（${DAILY_LIMIT} 次）已用尽，已自动切入本地规则兜底引擎。`,
        retryAfterSec: 3600,
        burstLimit: BURST_LIMIT,
        burstRemaining,
        windowMinutes: 10,
        windowLimit: WINDOW_LIMIT,
        windowRemaining,
        dailyLimit: DAILY_LIMIT,
        dailyRemaining: 0,
        dailyDate: store.dailyDate,
      },
    };
  }

  if (burstHits.length >= BURST_LIMIT) {
    const oldestBurst = Math.min(...burstHits);
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldestBurst + BURST_WINDOW_MS - now) / 1000)
    );
    return {
      recent,
      snapshot: {
        allowed: false,
        reason: `操作过于频繁（30 秒内最多 ${BURST_LIMIT} 次 AI 调用），请 ${retryAfterSec} 秒后再试，当前已自动切换本地兜底。`,
        retryAfterSec,
        burstLimit: BURST_LIMIT,
        burstRemaining: 0,
        windowMinutes: 10,
        windowLimit: WINDOW_LIMIT,
        windowRemaining,
        dailyLimit: DAILY_LIMIT,
        dailyRemaining,
        dailyDate: store.dailyDate,
      },
    };
  }

  if (recent.length >= WINDOW_LIMIT) {
    const oldest = Math.min(...recent);
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + WINDOW_MS - now) / 1000)
    );
    return {
      recent,
      snapshot: {
        allowed: false,
        reason: `已达 10 分钟窗口调用上限（${WINDOW_LIMIT} 次），请约 ${Math.ceil(retryAfterSec / 60)} 分钟后再试，当前已自动切换本地兜底。`,
        retryAfterSec,
        burstLimit: BURST_LIMIT,
        burstRemaining,
        windowMinutes: 10,
        windowLimit: WINDOW_LIMIT,
        windowRemaining: 0,
        dailyLimit: DAILY_LIMIT,
        dailyRemaining,
        dailyDate: store.dailyDate,
      },
    };
  }

  return {
    recent,
    snapshot: {
      allowed: true,
      burstLimit: BURST_LIMIT,
      burstRemaining,
      windowMinutes: 10,
      windowLimit: WINDOW_LIMIT,
      windowRemaining,
      dailyLimit: DAILY_LIMIT,
      dailyRemaining,
      dailyDate: store.dailyDate,
    },
  };
}

export function peekRateLimitStatus(req: Request): RateLimitSnapshot {
  const store = getStore();
  const ip = getClientIp(req);
  return computeSnapshot(store, ip, Date.now()).snapshot;
}

export function checkAndConsumeRateLimit(req: Request): RateLimitSnapshot {
  const store = getStore();
  const ip = getClientIp(req);
  const now = Date.now();
  const { snapshot, recent } = computeSnapshot(store, ip, now);

  if (!snapshot.allowed) {
    return snapshot;
  }

  recent.push(now);
  store.ipTimestamps.set(ip, recent);
  store.dailyCount += 1;

  // Periodic cleanup to avoid unbounded map growth
  if (store.ipTimestamps.size > 2000) {
    for (const [k, timestamps] of store.ipTimestamps.entries()) {
      const pruned = pruneTimestamps(timestamps, now);
      if (pruned.length === 0) store.ipTimestamps.delete(k);
      else store.ipTimestamps.set(k, pruned);
    }
  }

  return {
    ...snapshot,
    burstRemaining: Math.max(0, snapshot.burstRemaining - 1),
    windowRemaining: Math.max(0, snapshot.windowRemaining - 1),
    dailyRemaining: Math.max(0, snapshot.dailyRemaining - 1),
  };
}

export function clampInputText(text: string | undefined, maxChars = 12000): string {
  if (!text) return "";
  return text.length > maxChars ? `${text.slice(0, maxChars)}\n…（内容过长已自动截断）` : text;
}
