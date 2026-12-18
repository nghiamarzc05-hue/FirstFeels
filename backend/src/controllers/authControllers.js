import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { revokeJti } from "../models/RevokedToken.js";
import { isMongoConnected } from "../config/db.js";
import { getMemoryStore, saveMemoryStore } from "../config/memoryStore.js";
import { getJwtSecret } from "../middleware/auth.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DUMMY_BCRYPT_HASH = bcrypt.hashSync("firstfeels-timing-guard", 10);
const NEUTRAL_REGISTER_RESPONSE = {
  accepted: true,
  message:
    "Yêu cầu đăng ký đã được tiếp nhận. Nếu email chưa có tài khoản, tài khoản mới đã sẵn sàng để đăng nhập; nếu email đã tồn tại trước đó, mật khẩu cũ vẫn được giữ nguyên.",
};

const signToken = (userId, tokenVersion = 0) => {
  const secret = getJwtSecret();
  if (!secret) {
    throw new Error("MISSING_JWT_SECRET");
  }
  return jwt.sign(
    {
      userId: String(userId),
      tv: Number(tokenVersion || 0),
      jti: crypto.randomUUID(),
    },
    secret,
    { expiresIn: "14d" }
  );
};

export const formatUser = (user) => {
  const displayName = user.displayName || user.name || "Người dùng";
  const prefs = user.preferences || {};
  return {
    _id: String(user._id),
    displayName,
    name: displayName,
    email: user.email,
    preferences: {
      language: prefs.language || "vi",
      theme: prefs.theme || "system",
      currency: prefs.currency || "JPY",
      region: prefs.region || "VN",
      browserReminder: Boolean(prefs.browserReminder),
    },
    createdAt: user.createdAt,
  };
};

export const findUserByIdAnyMode = async (userId) => {
  if (isMongoConnected()) {
    try {
      return await User.findById(userId).select("-passwordHash").lean();
    } catch {
      return null;
    }
  }
  const { users } = getMemoryStore();
  return users.find((u) => String(u._id) === String(userId)) || null;
};

const verifyPassword = async (rawPassword, passwordHash) => {
  if (typeof passwordHash !== "string" || !passwordHash) return false;
  try {
    return await bcrypt.compare(String(rawPassword || ""), passwordHash);
  } catch (error) {
    console.error("[auth] Lỗi so sánh mật khẩu:", error.message);
    return false;
  }
};

export const register = async (req, res) => {
  try {
    const rawName = req.body?.displayName ?? req.body?.name ?? "";
    const displayName = String(rawName).trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = req.body?.password;

    if (!displayName) {
      return res.status(400).json({ message: "Vui lòng nhập tên hiển thị." });
    }
    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: "Email không đúng định dạng." });
    }
    if (typeof password !== "string" || password.length < 6) {
      return res
        .status(400)
        .json({ message: "Mật khẩu cần ít nhất 6 ký tự." });
    }
    if (password.length > 128) {
      return res
        .status(400)
        .json({ message: "Mật khẩu tối đa 128 ký tự." });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    if (isMongoConnected()) {
      const existing = await User.findOne({ email });
      if (!existing) {
        await User.create({ displayName, email, passwordHash });
      }
      return res.status(202).json(NEUTRAL_REGISTER_RESPONSE);
    }

    const store = getMemoryStore();
    if (!store.users.some((u) => u.email === email)) {
      const now = new Date().toISOString();
      store.users.push({
        _id: crypto.randomUUID(),
        displayName,
        email,
        passwordHash,
        tokenVersion: 0,
        createdAt: now,
        updatedAt: now,
      });
      saveMemoryStore();
    }

    return res.status(202).json(NEUTRAL_REGISTER_RESPONSE);
  } catch (error) {
    if (error.message === "MISSING_JWT_SECRET") {
      return res
        .status(500)
        .json({ message: "Thiếu cấu hình JWT_SECRET trên máy chủ." });
    }
    if (error.code === 11000) {
      return res.status(202).json(NEUTRAL_REGISTER_RESPONSE);
    }
    console.error("Lỗi khi đăng ký:", error);
    return res.status(500).json({ message: "Lỗi hệ thống khi đăng ký." });
  }
};

export const login = async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = req.body?.password;

    if (!email || typeof password !== "string" || !password) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập đầy đủ email và mật khẩu." });
    }

    const store = getMemoryStore();
    const user = isMongoConnected()
      ? await User.findOne({ email }).select("+passwordHash")
      : store.users.find((u) => u.email === email);

    const isGoogleOnly =
      Boolean(user) &&
      (user.hasPassword === false ||
        (user.hasPassword === undefined && Boolean(user.googleId)));
    const usableHash =
      typeof user?.passwordHash === "string" && user.passwordHash.length > 0;

    // Luôn chạy bcrypt.compare (kể cả khi user không tồn tại / chỉ dùng Google) để cân bằng thời gian phản hồi
    const hashToCompare =
      user && usableHash && !isGoogleOnly ? user.passwordHash : DUMMY_BCRYPT_HASH;
    const matched = await verifyPassword(password, hashToCompare);
    const valid = Boolean(user && usableHash && !isGoogleOnly && matched);

    if (!valid) {
      return res.status(401).json({
        message:
          "Email hoặc mật khẩu chưa đúng. Nếu trước đó bạn dùng Google, hãy chọn đăng nhập bằng Google bên dưới.",
      });
    }

    const token = signToken(user._id, user.tokenVersion);
    return res.status(200).json({ token, user: formatUser(user) });
  } catch (error) {
    if (error.message === "MISSING_JWT_SECRET") {
      return res
        .status(500)
        .json({ message: "Thiếu cấu hình JWT_SECRET trên máy chủ." });
    }
    console.error("Lỗi khi đăng nhập:", error);
    return res.status(500).json({ message: "Lỗi hệ thống khi đăng nhập." });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await findUserByIdAnyMode(req.userId);
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng." });
    }
    return res.status(200).json({ user: formatUser(user) });
  } catch (error) {
    console.error("Lỗi khi lấy thông tin tài khoản:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi lấy thông tin tài khoản." });
  }
};

const configuredGoogleClientId = () =>
  String(process.env.GOOGLE_CLIENT_ID || "").trim();

export const getAuthConfig = (req, res) => {
  const clientId = configuredGoogleClientId();
  const oauthConfigured = Boolean(clientId);
  return res.status(200).json({
    googleEnabled: oauthConfigured,
    googleMode: oauthConfigured ? "oauth" : "disabled",
    oauthConfigured,
    googleClientId: oauthConfigured ? clientId : "",
  });
};

export const googleLogin = async (req, res) => {
  try {
    const configuredClientId = configuredGoogleClientId();
    if (!configuredClientId) {
      return res.status(503).json({
        message:
          "Đăng nhập Google chưa được cấu hình trên máy chủ này. Vui lòng đăng nhập bằng email và mật khẩu.",
      });
    }

    const credential = String(req.body?.credential || "").trim();
    if (!credential) {
      return res.status(400).json({
        message: "Thiếu thông tin xác thực từ Google.",
      });
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(
        credential
      )}`,
      { signal: AbortSignal.timeout(10000) }
    );
    if (!verifyRes.ok) {
      return res
        .status(401)
        .json({ message: "Token Google không hợp lệ hoặc đã hết hạn." });
    }
    const payload = await verifyRes.json();
    const validIssuers = new Set([
      "https://accounts.google.com",
      "accounts.google.com",
    ]);
    if (payload.iss && !validIssuers.has(String(payload.iss))) {
      return res
        .status(401)
        .json({ message: "Nguồn phát hành token Google không hợp lệ." });
    }
    if (payload.aud !== configuredClientId) {
      return res
        .status(401)
        .json({ message: "Client ID Google không khớp cấu hình." });
    }
    const isEmailVerified =
      payload.email_verified === true || payload.email_verified === "true";
    if (!isEmailVerified) {
      return res
        .status(401)
        .json({ message: "Tài khoản Google chưa xác minh email." });
    }
    const expSec = Number(payload.exp || 0);
    if (!Number.isFinite(expSec) || expSec * 1000 <= Date.now()) {
      return res.status(401).json({ message: "Token Google đã hết hạn." });
    }

    const email = String(payload.email || "").trim().toLowerCase();
    const displayName =
      String(payload.name || payload.given_name || "").trim() ||
      email.split("@")[0];
    const googleId = String(payload.sub || "");

    if (!email || !EMAIL_REGEX.test(email)) {
      return res
        .status(400)
        .json({ message: "Email tài khoản Google không hợp lệ." });
    }

    const randomHash = await bcrypt.hash(crypto.randomUUID(), 8);

    if (!googleId) {
      return res
        .status(401)
        .json({ message: "Không xác minh được mã định danh Google." });
    }

    if (isMongoConnected()) {
      let user = await User.findOne({ googleId });
      if (!user) {
        user = await User.findOne({ email });
      }
      if (!user) {
        user = await User.create({
          displayName: displayName || "Người dùng Google",
          email,
          passwordHash: randomHash,
          googleId,
          hasPassword: false,
        });
      } else {
        if (user.googleId && user.googleId !== googleId) {
          return res.status(403).json({
            message: "Tài khoản này đã liên kết với một tài khoản Google khác.",
          });
        }
        if (!user.googleId && user.hasPassword !== false) {
          return res.status(409).json({
            message:
              "Email này đã đăng ký bằng mật khẩu. Vui lòng đăng nhập bằng email và mật khẩu.",
          });
        }
        if (!user.googleId) {
          user.googleId = googleId;
          await user.save();
        }
      }
      const token = signToken(user._id, user.tokenVersion);
      return res.status(200).json({ token, user: formatUser(user) });
    }

    const store = getMemoryStore();
    let user = store.users.find((u) => u.googleId === googleId);
    if (!user) {
      user = store.users.find((u) => u.email === email);
    }
    if (!user) {
      const now = new Date().toISOString();
      user = {
        _id: crypto.randomUUID(),
        displayName: displayName || "Người dùng Google",
        email,
        passwordHash: randomHash,
        googleId,
        hasPassword: false,
        tokenVersion: 0,
        createdAt: now,
        updatedAt: now,
      };
      store.users.push(user);
      saveMemoryStore();
    } else {
      if (user.googleId && user.googleId !== googleId) {
        return res.status(403).json({
          message: "Tài khoản này đã liên kết với một tài khoản Google khác.",
        });
      }
      if (!user.googleId && user.hasPassword !== false) {
        return res.status(409).json({
          message:
            "Email này đã đăng ký bằng mật khẩu. Vui lòng đăng nhập bằng email và mật khẩu.",
        });
      }
      if (!user.googleId) {
        user.googleId = googleId;
        saveMemoryStore();
      }
    }
    const token = signToken(user._id, user.tokenVersion);
    return res.status(200).json({ token, user: formatUser(user) });
  } catch (error) {
    console.error("Lỗi googleLogin:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi đăng nhập bằng Google." });
  }
};

export const updateProfileAndSettings = async (req, res) => {
  try {
    const rawName = req.body?.displayName;
    const newPassword = req.body?.newPassword;
    const currentPassword = req.body?.currentPassword;
    const prefs = req.body?.preferences;

    let passwordChanged = false;

    if (isMongoConnected()) {
      const user = await User.findById(req.userId).select("+passwordHash");
      if (!user) {
        return res.status(404).json({ message: "Không tìm thấy người dùng." });
      }
      if (typeof rawName === "string") {
        const trimmed = rawName.trim();
        if (!trimmed) {
          return res.status(400).json({ message: "Tên hiển thị không được để trống." });
        }
        if (trimmed.length > 80) {
          return res.status(400).json({ message: "Tên hiển thị tối đa 80 ký tự." });
        }
        user.displayName = trimmed;
      }
      if (newPassword) {
        if (typeof newPassword !== "string" || newPassword.length < 6) {
          return res.status(400).json({ message: "Mật khẩu mới cần ít nhất 6 ký tự." });
        }
        if (newPassword.length > 128) {
          return res.status(400).json({ message: "Mật khẩu mới tối đa 128 ký tự." });
        }
        const needsCurrentCheck =
          user.hasPassword !== undefined ? Boolean(user.hasPassword) : !user.googleId;
        if (needsCurrentCheck) {
          const ok = await verifyPassword(currentPassword, user.passwordHash);
          if (!ok) {
            return res.status(400).json({ message: "Mật khẩu hiện tại chưa đúng." });
          }
        }
        user.passwordHash = await bcrypt.hash(newPassword, 10);
        user.hasPassword = true;
        user.tokenVersion = Number(user.tokenVersion || 0) + 1;
        passwordChanged = true;
      }
      if (prefs && typeof prefs === "object") {
        user.preferences = {
          language: ["vi", "ja", "en"].includes(prefs.language)
            ? prefs.language
            : user.preferences?.language || "vi",
          theme: ["system", "light", "dark"].includes(prefs.theme)
            ? prefs.theme
            : user.preferences?.theme || "system",
          currency: ["JPY", "VND", "USD"].includes(prefs.currency)
            ? prefs.currency
            : user.preferences?.currency || "JPY",
          region: ["VN", "JP", "ABROAD", "GLOBAL"].includes(prefs.region)
            ? prefs.region
            : user.preferences?.region || "VN",
          browserReminder:
            typeof prefs.browserReminder === "boolean"
              ? prefs.browserReminder
              : Boolean(user.preferences?.browserReminder),
        };
      }
      await user.save();
      return res.status(200).json({
        user: formatUser(user),
        ...(passwordChanged
          ? { token: signToken(user._id, user.tokenVersion) }
          : {}),
      });
    }

    const store = getMemoryStore();
    const idx = store.users.findIndex((u) => String(u._id) === String(req.userId));
    if (idx === -1) {
      return res.status(404).json({ message: "Không tìm thấy người dùng." });
    }
    const user = store.users[idx];

    if (typeof rawName === "string") {
      const trimmed = rawName.trim();
      if (!trimmed) {
        return res.status(400).json({ message: "Tên hiển thị không được để trống." });
      }
      if (trimmed.length > 80) {
        return res.status(400).json({ message: "Tên hiển thị tối đa 80 ký tự." });
      }
      user.displayName = trimmed;
    }
    if (newPassword) {
      if (typeof newPassword !== "string" || newPassword.length < 6) {
        return res.status(400).json({ message: "Mật khẩu mới cần ít nhất 6 ký tự." });
      }
      if (newPassword.length > 128) {
        return res.status(400).json({ message: "Mật khẩu mới tối đa 128 ký tự." });
      }
      const needsCurrentCheck =
        user.hasPassword !== undefined ? Boolean(user.hasPassword) : !user.googleId;
      if (needsCurrentCheck) {
        const ok = await verifyPassword(currentPassword, user.passwordHash);
        if (!ok) {
          return res.status(400).json({ message: "Mật khẩu hiện tại chưa đúng." });
        }
      }
      user.passwordHash = await bcrypt.hash(newPassword, 10);
      user.hasPassword = true;
      user.tokenVersion = Number(user.tokenVersion || 0) + 1;
      passwordChanged = true;
    }
    if (prefs && typeof prefs === "object") {
      const curPrefs = user.preferences || {};
      user.preferences = {
        language: ["vi", "ja", "en"].includes(prefs.language)
          ? prefs.language
          : curPrefs.language || "vi",
        theme: ["system", "light", "dark"].includes(prefs.theme)
          ? prefs.theme
          : curPrefs.theme || "system",
        currency: ["JPY", "VND", "USD"].includes(prefs.currency)
          ? prefs.currency
          : curPrefs.currency || "JPY",
        region: ["VN", "JP", "ABROAD", "GLOBAL"].includes(prefs.region)
          ? prefs.region
          : curPrefs.region || "VN",
        browserReminder:
          typeof prefs.browserReminder === "boolean"
            ? prefs.browserReminder
            : Boolean(curPrefs.browserReminder),
      };
    }
    user.updatedAt = new Date().toISOString();
    saveMemoryStore();

    return res.status(200).json({
      user: formatUser(user),
      ...(passwordChanged
        ? { token: signToken(user._id, user.tokenVersion) }
        : {}),
    });
  } catch (error) {
    console.error("Lỗi updateProfileAndSettings:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi cập nhật cài đặt cá nhân." });
  }
};

export const logout = async (req, res) => {
  try {
    const jti = req.tokenPayload?.jti ? String(req.tokenPayload.jti) : "";
    if (jti) {
      const expMs = Number(req.tokenPayload?.exp || 0) * 1000;
      const expDate = Number.isFinite(expMs) && expMs > 0 ? new Date(expMs) : null;
      await revokeJti(jti, expDate);
      return res.status(200).json({ message: "Đã đăng xuất." });
    }

    if (isMongoConnected()) {
      await User.findByIdAndUpdate(req.userId, { $inc: { tokenVersion: 1 } });
      return res.status(200).json({ message: "Đã đăng xuất." });
    }

    const store = getMemoryStore();
    const user = store.users.find((u) => String(u._id) === String(req.userId));
    if (user) {
      user.tokenVersion = Number(user.tokenVersion || 0) + 1;
      saveMemoryStore();
    }
    return res.status(200).json({ message: "Đã đăng xuất." });
  } catch (error) {
    console.error("Lỗi logout:", error);
    return res.status(500).json({ message: "Lỗi hệ thống khi đăng xuất." });
  }
};

export const logoutAll = async (req, res) => {
  try {
    if (isMongoConnected()) {
      await User.findByIdAndUpdate(req.userId, { $inc: { tokenVersion: 1 } });
      return res.status(200).json({ message: "Đã đăng xuất khỏi mọi thiết bị." });
    }

    const store = getMemoryStore();
    const user = store.users.find((u) => String(u._id) === String(req.userId));
    if (user) {
      user.tokenVersion = Number(user.tokenVersion || 0) + 1;
      saveMemoryStore();
    }
    return res.status(200).json({ message: "Đã đăng xuất khỏi mọi thiết bị." });
  } catch (error) {
    console.error("Lỗi logoutAll:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi đăng xuất mọi thiết bị." });
  }
};

export const savePushSubscription = async (req, res) => {
  try {
    const subscription = req.body?.subscription;
    if (
      !subscription ||
      typeof subscription !== "object" ||
      typeof subscription.endpoint !== "string" ||
      !subscription.endpoint.startsWith("https://") ||
      subscription.endpoint.length > 1024
    ) {
      return res
        .status(400)
        .json({ message: "Thông tin Push Subscription không hợp lệ." });
    }
    if (
      subscription.keys !== undefined &&
      (typeof subscription.keys !== "object" ||
        subscription.keys === null ||
        Array.isArray(subscription.keys))
    ) {
      return res
        .status(400)
        .json({ message: "Khoá Push Subscription không hợp lệ." });
    }

    const cleanSub = {
      endpoint: subscription.endpoint.trim(),
      ...(subscription.keys
        ? {
            keys: {
              p256dh: String(subscription.keys.p256dh || "").slice(0, 512),
              auth: String(subscription.keys.auth || "").slice(0, 512),
            },
          }
        : {}),
    };

    if (isMongoConnected()) {
      const user = await User.findById(req.userId);
      if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng." });
      const currentSubs = Array.isArray(user.pushSubscriptions)
        ? user.pushSubscriptions
        : [];
      const exists = currentSubs.some((s) => s.endpoint === cleanSub.endpoint);
      if (!exists) {
        user.pushSubscriptions = [...currentSubs.slice(-9), cleanSub];
        await user.save();
      }
      return res.status(200).json({ saved: true });
    }

    const store = getMemoryStore();
    const user = store.users.find((u) => String(u._id) === String(req.userId));
    if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng." });
    if (!Array.isArray(user.pushSubscriptions)) user.pushSubscriptions = [];
    if (!user.pushSubscriptions.some((s) => s.endpoint === cleanSub.endpoint)) {
      user.pushSubscriptions = [...user.pushSubscriptions.slice(-9), cleanSub];
      saveMemoryStore();
    }
    return res.status(200).json({ saved: true });
  } catch (error) {
    console.error("Lỗi savePushSubscription:", error);
    return res.status(500).json({ message: "Không lưu được đăng ký thông báo đẩy." });
  }
};
