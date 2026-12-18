import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const loadEnvFile = (file) => {
  if (!fs.existsSync(file)) return;
  const raw = fs.readFileSync(file, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    if (process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
};

loadEnvFile(path.join(root, ".env"));

const importDep = async (name) => {
  try {
    return await import(name);
  } catch {
    const local = path.join(root, "backend", "node_modules", name, "index.js");
    return await import(pathToFileURL(local).href);
  }
};

const [emailArg, passwordArg] = process.argv.slice(2);
const email = String(emailArg || "").trim().toLowerCase();
const password = String(passwordArg || "");

if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
  console.error(
    "Dùng: node scripts/reset-password.mjs <email> <mat-khau-moi>\nVí dụ: node scripts/reset-password.mjs nghiamarzc05@gmail.com MatKhauMoi123"
  );
  process.exit(1);
}
if (password.length < 6) {
  console.error("Mật khẩu mới cần ít nhất 6 ký tự.");
  process.exit(1);
}

const uri = (process.env.MONGO_URI || process.env.MONGODB_CONNECTIONSTRING || "").trim();
if (!uri) {
  console.error(
    "Không thấy MONGO_URI. Tạo file .env ở thư mục gốc repo (đã gitignore) với dòng MONGO_URI=mongodb+srv://... rồi chạy lại.\nKhông dán URI vào chat hay commit."
  );
  process.exit(1);
}

const mongoose = (await importDep("mongoose")).default;
const bcrypt = (await importDep("bcryptjs")).default;

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const users = mongoose.connection.collection("users");
  const user = await users.findOne({ email });

  if (!user) {
    console.error(`Không tìm thấy tài khoản ${email} trong database. Không thay đổi gì.`);
    await mongoose.disconnect();
    process.exit(2);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await users.updateOne(
    { _id: user._id },
    {
      $set: { passwordHash, hasPassword: true, updatedAt: new Date() },
      $inc: { tokenVersion: 1 },
    }
  );

  console.log(`Đã đặt mật khẩu mới cho ${email}.`);
  console.log(
    JSON.stringify({
      daCapNhat: true,
      daThuHoiPhienCu: true,
      giuNguyenDuLieu: ["cảm xúc", "nhật ký", "chi tiêu", "Quản lý", "các user khác"],
      googleIdVanGiu: Boolean(user.googleId),
    })
  );
  console.log("Đăng nhập bằng email + mật khẩu mới, rồi đổi lại mật khẩu trong Cài đặt nếu muốn.");
  await mongoose.disconnect();
  process.exit(0);
} catch (error) {
  console.error("Reset mật khẩu thất bại:", error.message);
  try {
    await mongoose.disconnect();
  } catch {
    /* đã ngắt */
  }
  process.exit(1);
}
