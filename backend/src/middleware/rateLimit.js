import RateLimitHit from "../models/RateLimitHit.js";
import { isMongoConnected } from "../config/db.js";

export const getClientIp = (req) => {
  if (process.env.VERCEL) {
    const realIp = String(req.headers["x-real-ip"] || "").trim();
    if (realIp) return realIp;
    const vercelFwd = String(req.headers["x-vercel-forwarded-for"] || "")
      .split(",")[0]
      .trim();
    if (vercelFwd) return vercelFwd;
  }
  return String(req.socket?.remoteAddress || req.ip || "unknown");
};

const readMemoryStore = (hits, key, now) => {
  const current = hits.get(key);
  if (!current || current.resetAt <= now) return null;
  return current;
};

const hitMemoryStore = (hits, key, now, windowMs) => {
  if (hits.size > 5000) {
    for (const [entryKey, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(entryKey);
    }
  }
  const current = hits.get(key);
  if (!current || current.resetAt <= now) {
    const next = { count: 1, resetAt: now + windowMs };
    hits.set(key, next);
    return next;
  }
  current.count += 1;
  return current;
};

const readMongoStore = async (key, now) => {
  const doc = await RateLimitHit.findOne({
    key,
    resetAt: { $gt: new Date(now) },
  }).lean();
  if (!doc) return null;
  return {
    count: doc.count || 0,
    resetAt: doc.resetAt ? new Date(doc.resetAt).getTime() : now,
  };
};

const resetMongoStore = async (key) => {
  await RateLimitHit.deleteOne({ key });
};

const hitMongoStore = async (key, now, windowMs) => {
  const nowDate = new Date(now);
  let doc = await RateLimitHit.findOneAndUpdate(
    { key, resetAt: { $gt: nowDate } },
    { $inc: { count: 1 } },
    { new: true }
  );

  if (!doc) {
    const nextResetAt = new Date(now + windowMs);
    try {
      doc = await RateLimitHit.findOneAndUpdate(
        { key, resetAt: { $lte: nowDate } },
        { $set: { count: 1, resetAt: nextResetAt } },
        { upsert: true, new: true }
      );
    } catch (err) {
      if (err?.code === 11000) {
        doc = await RateLimitHit.findOneAndUpdate(
          { key },
          { $inc: { count: 1 } },
          { new: true }
        );
      } else {
        throw err;
      }
    }
  }

  return {
    count: doc?.count || 1,
    resetAt: doc?.resetAt ? new Date(doc.resetAt).getTime() : now + windowMs,
  };
};

export const createRateLimiter = ({
  prefix = "global",
  windowMs = 15 * 60 * 1000,
  max = 20,
  message = "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.",
  keyGenerator = (req) => getClientIp(req),
  skipSuccessfulRequests = false,
  resetOnSuccess = false,
  mode = "block",
  delayStepMs = 250,
  maxDelayMs = 1500,
} = {}) => {
  const hits = new Map();

  const recordHit = async (key, now) => {
    if (isMongoConnected()) {
      try {
        return await hitMongoStore(key, now, windowMs);
      } catch (err) {
        console.warn("[rateLimit] Mongo fallback:", err.message);
        return hitMemoryStore(hits, key, now, windowMs);
      }
    }
    return hitMemoryStore(hits, key, now, windowMs);
  };

  const resetHit = async (key) => {
    hits.delete(key);
    if (isMongoConnected()) {
      try {
        await resetMongoStore(key);
      } catch {
        // Bỏ qua lỗi reset
      }
    }
  };

  const checkCurrent = async (key, now) => {
    if (isMongoConnected()) {
      try {
        return await readMongoStore(key, now);
      } catch (err) {
        console.warn("[rateLimit] Mongo read fallback:", err.message);
        return readMemoryStore(hits, key, now);
      }
    }
    return readMemoryStore(hits, key, now);
  };

  return async (req, res, next) => {
    const rawKey = keyGenerator ? keyGenerator(req) : getClientIp(req);
    if (!rawKey) return next();

    const now = Date.now();
    const key = `${prefix}:${rawKey}`;

    try {
      if (skipSuccessfulRequests) {
        const current = await checkCurrent(key, now);
        if (current && current.count >= max) {
          if (mode === "delay") {
            const delayMs = Math.min(
              maxDelayMs,
              (current.count - max + 1) * delayStepMs
            );
            res.set("X-RateLimit-Throttled", String(delayMs));
            await new Promise((resolve) => setTimeout(resolve, delayMs));
          } else {
            const retryAfterSec = Math.max(
              1,
              Math.ceil((current.resetAt - now) / 1000)
            );
            res.set("Retry-After", String(retryAfterSec));
            return res.status(429).json({ message });
          }
        }

        res.once("finish", () => {
          if (res.statusCode >= 400) {
            recordHit(key, Date.now()).catch(() => {});
          } else if (resetOnSuccess && res.statusCode < 400) {
            resetHit(key).catch(() => {});
          }
        });
        return next();
      }

      const record = await recordHit(key, now);
      if (record.count > max) {
        const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
        res.set("Retry-After", String(retryAfterSec));
        return res.status(429).json({ message });
      }

      return next();
    } catch (err) {
      console.error("[rateLimit] Unexpected error:", err.message);
      return next();
    }
  };
};

export const loginLimiter = createRateLimiter({
  prefix: "auth:login:ip",
  windowMs: 15 * 60 * 1000,
  max: 20,
  skipSuccessfulRequests: true,
  message: "Bạn thử đăng nhập quá nhiều lần. Vui lòng thử lại sau ít phút.",
});

export const loginAccountLimiter = createRateLimiter({
  prefix: "auth:login:ip_acct",
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  resetOnSuccess: true,
  mode: "block",
  keyGenerator: (req) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    return email ? `${getClientIp(req)}:${email}` : null;
  },
  message: "Bạn thử đăng nhập vào tài khoản này quá nhiều lần từ thiết bị hiện tại. Vui lòng thử lại sau ít phút.",
});

export const loginDistributedThrottle = createRateLimiter({
  prefix: "auth:login:acct_delay",
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  resetOnSuccess: true,
  mode: "delay",
  delayStepMs: 250,
  maxDelayMs: 1500,
  keyGenerator: (req) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    return email || null;
  },
});

export const registerLimiter = createRateLimiter({
  prefix: "auth:register",
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Bạn tạo tài khoản quá nhanh. Vui lòng thử lại sau ít phút.",
});

export const googleAuthLimiter = createRateLimiter({
  prefix: "auth:google",
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Bạn thao tác đăng nhập Google quá nhanh. Vui lòng thử lại sau.",
});

export const circleWriteLimiter = createRateLimiter({
  prefix: "circles:write",
  windowMs: 15 * 60 * 1000,
  max: 30,
  keyGenerator: (req) => (req.userId ? String(req.userId) : getClientIp(req)),
  message: "Bạn thao tác vòng tròn quá nhanh. Vui lòng thử lại sau ít phút.",
});

export const shareWriteLimiter = createRateLimiter({
  prefix: "share:write",
  windowMs: 15 * 60 * 1000,
  max: 40,
  keyGenerator: (req) => (req.userId ? String(req.userId) : getClientIp(req)),
  message: "Bạn tương tác thư viện chia sẻ quá nhanh. Vui lòng thử lại sau ít phút.",
});
