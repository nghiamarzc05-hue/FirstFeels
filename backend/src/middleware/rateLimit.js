import RateLimitHit from "../models/RateLimitHit.js";
import { isMongoConnected } from "../config/db.js";

const getClientIp = (req) => {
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
} = {}) => {
  const hits = new Map();

  return async (req, res, next) => {
    const now = Date.now();
    const ip = getClientIp(req);
    const key = `${prefix}:${ip}`;

    try {
      let record;
      if (isMongoConnected()) {
        try {
          record = await hitMongoStore(key, now, windowMs);
        } catch (err) {
          console.warn("[rateLimit] Mongo fallback:", err.message);
          record = hitMemoryStore(hits, key, now, windowMs);
        }
      } else {
        record = hitMemoryStore(hits, key, now, windowMs);
      }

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
  prefix: "auth:login",
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Bạn thử đăng nhập quá nhiều lần. Vui lòng thử lại sau ít phút.",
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
