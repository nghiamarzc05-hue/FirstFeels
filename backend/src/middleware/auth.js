import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import { isJtiRevoked } from "../models/RevokedToken.js";
import { isMongoConnected } from "../config/db.js";
import { getMemoryStore } from "../config/memoryStore.js";

export const getJwtSecret = () => (process.env.JWT_SECRET || "").trim();

export const requireAuth = async (req, res, next) => {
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

    let currentTokenVersion = null;
    if (isMongoConnected()) {
      const user = await User.findById(req.userId).select("tokenVersion").lean();
      if (!user) {
        return res
          .status(401)
          .json({ message: "Phiên đăng nhập không hợp lệ hoặc tài khoản không tồn tại." });
      }
      currentTokenVersion = Number(user.tokenVersion || 0);
    } else {
      const { users } = getMemoryStore();
      const user = users.find((u) => String(u._id) === req.userId);
      if (!user) {
        return res
          .status(401)
          .json({ message: "Phiên đăng nhập không hợp lệ hoặc tài khoản không tồn tại." });
      }
      currentTokenVersion = Number(user.tokenVersion || 0);
    }

    if (Number(payload.tv ?? 0) !== currentTokenVersion) {
      return res
        .status(401)
        .json({ message: "Phiên đăng nhập đã hết hiệu lực, vui lòng đăng nhập lại." });
    }

    if (payload.jti && (await isJtiRevoked(String(payload.jti)))) {
      return res
        .status(401)
        .json({ message: "Phiên đăng nhập đã đăng xuất, vui lòng đăng nhập lại." });
    }

    req.tokenPayload = payload;
    return next();
  } catch {
    return res
      .status(401)
      .json({ message: "Phiên đăng nhập đã hết hạn hoặc không hợp lệ." });
  }
};
