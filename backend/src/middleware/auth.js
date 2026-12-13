import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { isMongoConnected } from "../config/db.js";

let warnedFallbackSecret = false;

export const getJwtSecret = () => {
  const secret = (process.env.JWT_SECRET || "").trim();
  if (secret) return secret;
  if (!process.env.VERCEL && process.env.NODE_ENV !== "production") {
    if (!warnedFallbackSecret) {
      warnedFallbackSecret = true;
      console.warn(
        "[auth] CẢNH BÁO: chưa đặt JWT_SECRET, đang dùng secret dev mặc định. Chỉ dùng cho máy local — khi deploy (kể cả VPS/staging) phải đặt JWT_SECRET thật."
      );
    }
    return "firstfeels-local-fallback-secret-2026";
  }
  return "";
};

export const requireAuth = (req, res, next) => {
  const secret = getJwtSecret();
  if (!secret) {
    return res
      .status(500)
      .json({ message: "Thiếu cấu hình JWT_SECRET trên máy chủ." });
  }

  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ message: "Vui lòng đăng nhập để tiếp tục." });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res
      .status(401)
      .json({ message: "Vui lòng đăng nhập để tiếp tục." });
  }

  try {
    const payload = jwt.verify(token, secret);
    req.userId = String(payload.userId);
    if (isMongoConnected() && !mongoose.Types.ObjectId.isValid(req.userId)) {
      return res.status(401).json({
        message:
          "Phiên đăng nhập không khớp cơ sở dữ liệu hiện tại, vui lòng đăng nhập lại.",
      });
    }
    next();
  } catch {
    return res
      .status(401)
      .json({ message: "Phiên đăng nhập đã hết hạn hoặc không hợp lệ." });
  }
};
