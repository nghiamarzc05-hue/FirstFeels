import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import { getJwtSecret } from "./middleware/auth.js";
import authRouter from "./routes/authRouters.js";
import feelingsRouter from "./routes/feelingsRouters.js";
import moneyRouter from "./routes/moneyRouters.js";
import diaryRouter from "./routes/diaryRouters.js";
import shareRouter from "./routes/shareRouters.js";
import notificationsRouter from "./routes/notificationsRouters.js";
import circlesRouter from "./routes/circlesRouters.js";
import lifeRouter from "./routes/lifeRouters.js";
import dashboardRouter from "./routes/dashboardRouters.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

if (!getJwtSecret()) {
  console.error("LỖI CẤU HÌNH: Thiếu biến môi trường JWT_SECRET.");
  if (!process.env.VERCEL) {
    process.exit(1);
  }
} else if (
  process.env.NODE_ENV === "production" &&
  getJwtSecret().length < 16
) {
  console.warn(
    "[FirstFeels] CẢNH BÁO BẢO MẬT: JWT_SECRET đang ngắn hơn 16 ký tự."
  );
}

const PORT = process.env.PORT || 5001;
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (process.env.CLIENT_URL) {
    const allowed = process.env.CLIENT_URL.split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return allowed.includes(origin);
  }
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return process.env.NODE_ENV !== "production" || !process.env.VERCEL;
  }
  if (origin === "https://firstfeels.vercel.app") return true;
  if (
    process.env.VERCEL &&
    /^https:\/\/firstfeels-[a-z0-9-]+\.vercel\.app$/i.test(origin)
  ) {
    return true;
  }
  return false;
};

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.use(express.json({ limit: "12mb" }));
app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(async (req, res, next) => {
  const connected = await connectDB();
  const uriConfigured = Boolean(
    (process.env.MONGO_URI || process.env.MONGODB_CONNECTIONSTRING || "").trim()
  );
  if (!connected && uriConfigured) {
    return res
      .status(503)
      .json({ message: "Không kết nối được cơ sở dữ liệu MongoDB, vui lòng thử lại." });
  }
  next();
});

app.get("/api/health", (req, res) => {
  const hasMongo = Boolean(
    (process.env.MONGO_URI || process.env.MONGODB_CONNECTIONSTRING || "").trim()
  );
  const hasJwtSecret = Boolean(getJwtSecret());
  if (!hasJwtSecret) {
    return res.status(503).json({
      ok: false,
      app: "FirstFeels",
      mode: hasMongo ? "mongodb" : "in-memory",
      error: "MISSING_JWT_SECRET",
    });
  }
  return res.json({
    ok: true,
    app: "FirstFeels",
    mode: hasMongo ? "mongodb" : "in-memory",
  });
});

app.use("/api", (req, res, next) => {
  if (req.path === "/health") return next();
  if (!getJwtSecret()) {
    return res.status(500).json({
      message: "Thiếu cấu hình JWT_SECRET trên máy chủ.",
    });
  }
  return next();
});

app.use("/api/auth", authRouter);
app.use("/api/feelings", feelingsRouter);
app.use("/api/money", moneyRouter);
app.use("/api/diary", diaryRouter);
app.use("/api/share", shareRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/circles", circlesRouter);
app.use("/api/life", lifeRouter);
app.use("/api/dashboard", dashboardRouter);

app.use("/api", (req, res) => {
  res.status(404).json({ message: "Không tìm thấy đường dẫn API." });
});

app.use((err, req, res, next) => {
  if (err?.type === "entity.too.large") {
    return res
      .status(413)
      .json({ message: "Dữ liệu hoặc ảnh đính kèm quá lớn (tối đa 12MB)." });
  }
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ message: "Dữ liệu JSON gửi lên không hợp lệ." });
  }
  console.error("Unhandled Express error:", err);
  return res.status(500).json({ message: "Lỗi máy chủ nội bộ." });
});

if (!process.env.VERCEL) {
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`[FirstFeels] Backend đang chạy tại http://localhost:${PORT}`);
    });
  });
}

export default app;
