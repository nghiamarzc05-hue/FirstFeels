import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { isMongoConnected } from "../config/db.js";
import { getMemoryStore, saveMemoryStore } from "../config/memoryStore.js";
import { getJwtSecret } from "../middleware/auth.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (userId) => {
  const secret = getJwtSecret();
  if (!secret) {
    throw new Error("MISSING_JWT_SECRET");
  }
  return jwt.sign({ userId: String(userId) }, secret, { expiresIn: "14d" });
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
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: "Email không đúng định dạng." });
    }
    if (typeof password !== "string" || password.length < 6) {
      return res
        .status(400)
        .json({ message: "Mật khẩu cần ít nhất 6 ký tự." });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    if (isMongoConnected()) {
      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(409).json({ message: "Email này đã được đăng ký." });
      }
      const user = await User.create({ displayName, email, passwordHash });
      const token = signToken(user._id);
      return res.status(201).json({ token, user: formatUser(user) });
    }

    const store = getMemoryStore();
    if (store.users.some((u) => u.email === email)) {
      return res.status(409).json({ message: "Email này đã được đăng ký." });
    }

    const now = new Date().toISOString();
    const newUser = {
      _id: crypto.randomUUID(),
      displayName,
      email,
      passwordHash,
      createdAt: now,
      updatedAt: now,
    };
    store.users.push(newUser);
    saveMemoryStore();

    const token = signToken(newUser._id);
    return res.status(201).json({ token, user: formatUser(newUser) });
  } catch (error) {
    if (error.message === "MISSING_JWT_SECRET") {
      return res
        .status(500)
        .json({ message: "Thiếu cấu hình JWT_SECRET trên máy chủ." });
    }
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email này đã được đăng ký." });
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
      ? await User.findOne({ email })
      : store.users.find((u) => u.email === email);

    const usableHash =
      typeof user?.passwordHash === "string" && user.passwordHash.length > 0;

    if (user && (user.hasPassword === false || (user.hasPassword === undefined && user.googleId))) {
      return res.status(409).json({
        message:
          "Tài khoản này đăng nhập bằng Google. Hãy bấm nút Google bên dưới, hoặc đặt mật khẩu trong phần Cài đặt của app.",
      });
    }

    if (user && !usableHash) {
      return res.status(409).json({
        message:
          "Tài khoản này chưa có mật khẩu trên hệ thống. Hãy đặt lại mật khẩu (xem hướng dẫn reset mật khẩu), rồi đăng nhập lại.",
      });
    }

    let valid = false;
    if (user && usableHash) {
      valid = await verifyPassword(password, user.passwordHash);
    }

    if (!user || !valid) {
      return res
        .status(401)
        .json({ message: "Email hoặc mật khẩu chưa đúng." });
    }

    const token = signToken(user._id);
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

const googleMockAllowed = () =>
  !process.env.VERCEL &&
  process.env.NODE_ENV !== "production" &&
  !configuredGoogleClientId();

const isLoopbackRequest = (req) => {
  const address = String(req.socket?.remoteAddress || req.ip || "");
  return (
    address === "127.0.0.1" ||
    address === "::1" ||
    address === "::ffff:127.0.0.1"
  );
};

export const getAuthConfig = (req, res) => {
  const clientId = configuredGoogleClientId();
  const mockAllowed = googleMockAllowed();
  const oauthConfigured = Boolean(clientId);
  return res.status(200).json({
    googleEnabled: oauthConfigured || mockAllowed,
    googleMode: oauthConfigured ? "oauth" : mockAllowed ? "local-mock" : "disabled",
    oauthConfigured,
    googleClientId: oauthConfigured ? clientId : "",
  });
};

export const googleLogin = async (req, res) => {
  try {
    let email = "";
    let displayName = "";
    let googleId = "";

    const configuredClientId = configuredGoogleClientId();
    const credential = String(req.body?.credential || "").trim();
    if (credential) {
      if (!configuredClientId) {
        return res.status(503).json({
          message:
            "Đăng nhập Google chưa được cấu hình trên máy chủ này. Vui lòng đăng nhập bằng email và mật khẩu.",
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
      email = String(payload.email || "").trim().toLowerCase();
      displayName =
        String(payload.name || payload.given_name || "").trim() ||
        email.split("@")[0];
      googleId = String(payload.sub || "");
    } else if (googleMockAllowed() && isLoopbackRequest(req)) {
      // Chỉ cho đăng nhập Google nhanh khi chạy dev trên máy local (không phải production)
      email = String(req.body?.email || "").trim().toLowerCase();
      displayName =
        String(req.body?.displayName || "").trim() ||
        (email ? email.split("@")[0] : "");
      googleId = `local-google-${email}`;
    }

    if (!email) {
      return res.status(503).json({
        message:
          "Đăng nhập Google chưa được cấu hình trên máy chủ này. Vui lòng đăng nhập bằng email và mật khẩu.",
      });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res
        .status(400)
        .json({ message: "Email tài khoản Google không hợp lệ." });
    }

    const randomHash = await bcrypt.hash(crypto.randomUUID(), 8);

    if (isMongoConnected()) {
      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({
          displayName: displayName || "Người dùng Google",
          email,
          passwordHash: randomHash,
          googleId,
          hasPassword: false,
        });
      } else {
        if (!credential && !user.googleId) {
          return res.status(409).json({
            message:
              "Email này đã đăng ký bằng mật khẩu, vui lòng đăng nhập bằng mật khẩu.",
          });
        }
        if (googleId && !user.googleId) {
          user.googleId = googleId;
          await user.save();
        }
      }
      const token = signToken(user._id);
      return res.status(200).json({ token, user: formatUser(user) });
    }

    const store = getMemoryStore();
    let user = store.users.find((u) => u.email === email);
    if (!user) {
      const now = new Date().toISOString();
      user = {
        _id: crypto.randomUUID(),
        displayName: displayName || "Người dùng Google",
        email,
        passwordHash: randomHash,
        googleId,
        hasPassword: false,
        createdAt: now,
        updatedAt: now,
      };
      store.users.push(user);
      saveMemoryStore();
    } else if (!credential && !user.googleId) {
      return res.status(409).json({
        message:
          "Email này đã đăng ký bằng mật khẩu, vui lòng đăng nhập bằng mật khẩu.",
      });
    } else if (googleId && !user.googleId) {
      user.googleId = googleId;
      saveMemoryStore();
    }
    const token = signToken(user._id);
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

    if (isMongoConnected()) {
      const user = await User.findById(req.userId);
      if (!user) {
        return res.status(404).json({ message: "Không tìm thấy người dùng." });
      }
      if (typeof rawName === "string") {
        const trimmed = rawName.trim();
        if (!trimmed) {
          return res.status(400).json({ message: "Tên hiển thị không được để trống." });
        }
        user.displayName = trimmed;
      }
      if (newPassword) {
        if (typeof newPassword !== "string" || newPassword.length < 6) {
          return res.status(400).json({ message: "Mật khẩu mới cần ít nhất 6 ký tự." });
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
      return res.status(200).json({ user: formatUser(user) });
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
      user.displayName = trimmed;
    }
    if (newPassword) {
      if (typeof newPassword !== "string" || newPassword.length < 6) {
        return res.status(400).json({ message: "Mật khẩu mới cần ít nhất 6 ký tự." });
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

    return res.status(200).json({ user: formatUser(user) });
  } catch (error) {
    console.error("Lỗi updateProfileAndSettings:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi cập nhật cài đặt cá nhân." });
  }
};

export const savePushSubscription = async (req, res) => {
  try {
    const subscription = req.body?.subscription;
    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ message: "Thiếu thông tin Push Subscription." });
    }

    if (isMongoConnected()) {
      const user = await User.findById(req.userId);
      if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng." });
      const exists = (user.pushSubscriptions || []).some(
        (s) => s.endpoint === subscription.endpoint
      );
      if (!exists) {
        user.pushSubscriptions.push(subscription);
        await user.save();
      }
      return res.status(200).json({ saved: true });
    }

    const store = getMemoryStore();
    const user = store.users.find((u) => String(u._id) === String(req.userId));
    if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng." });
    if (!Array.isArray(user.pushSubscriptions)) user.pushSubscriptions = [];
    if (!user.pushSubscriptions.some((s) => s.endpoint === subscription.endpoint)) {
      user.pushSubscriptions.push(subscription);
      saveMemoryStore();
    }
    return res.status(200).json({ saved: true });
  } catch (error) {
    console.error("Lỗi savePushSubscription:", error);
    return res.status(500).json({ message: "Không lưu được đăng ký thông báo đẩy." });
  }
};
