const getClientIp = (req) => {
  const fwd = String(req.headers["x-forwarded-for"] || "")
    .split(",")[0]
    .trim();
  return fwd || String(req.ip || req.socket?.remoteAddress || "unknown");
};

export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 20,
  message = "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.",
} = {}) => {
  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const ip = getClientIp(req);

    // Dọn dẹp các khóa cũ khi map lớn dần để tránh rò rỉ bộ nhớ
    if (hits.size > 1000) {
      for (const [key, entry] of hits.entries()) {
        if (entry.resetAt <= now) hits.delete(key);
      }
    }

    let entry = hits.get(ip);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
    }

    entry.count += 1;
    hits.set(ip, entry);

    if (entry.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.set("Retry-After", String(retryAfterSec));
      return res.status(429).json({ message });
    }

    return next();
  };
};

export const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Bạn thử đăng nhập quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.",
});

export const registerLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Bạn tạo tài khoản quá nhiều lần liên tiếp. Vui lòng đợi ít phút rồi thử lại.",
});

export const googleAuthLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Quá nhiều lượt xác thực Google liên tiếp. Vui lòng thử lại sau ít phút.",
});
