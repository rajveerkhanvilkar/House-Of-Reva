interface BucketEntry {
  timestamps: number[];
  blockedUntil: number;
}

const buckets = new Map<string, BucketEntry>();

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  blockDurationMs?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Sliding-window in-memory rate limiter for authentication & admin mutation endpoints.
 * Protects single-instance and edge-warmed Node processes; pair with Upstash Redis in multi-region production.
 */
export function checkRateLimit(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  const entry = buckets.get(key) ?? { timestamps: [], blockedUntil: 0 };

  if (entry.blockedUntil > now) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.blockedUntil - now) / 1000)),
    };
  }

  const windowStart = now - config.windowMs;
  entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

  if (entry.timestamps.length >= config.maxRequests) {
    const blockDuration = config.blockDurationMs ?? config.windowMs;
    entry.blockedUntil = now + blockDuration;
    buckets.set(key, entry);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(blockDuration / 1000)),
    };
  }

  entry.timestamps.push(now);
  buckets.set(key, entry);

  // Periodic cleanup to keep memory bounded
  if (buckets.size > 5000) {
    for (const [k, v] of buckets.entries()) {
      if (v.blockedUntil <= now && (v.timestamps.length === 0 || v.timestamps[v.timestamps.length - 1] <= windowStart)) {
        buckets.delete(k);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, config.maxRequests - entry.timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimit(key: string): void {
  buckets.delete(key);
}
