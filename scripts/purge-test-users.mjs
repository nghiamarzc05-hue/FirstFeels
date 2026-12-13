import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const loadEnvFile = (file) => {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
};

loadEnvFile(path.join(root, ".env"));

const importDep = async (name) => {
  try {
    return await import(name);
  } catch {
    return await import(pathToFileURL(path.join(root, "backend", "node_modules", name, "index.js")).href);
  }
};

const TEST_DOMAINS = [
  "@firstfeels-test.local",
  "@test.local",
  "@smoke.local",
  "@harness.local",
  "@x.local",
  "@t.local",
];

const uri = (process.env.MONGO_URI || process.env.MONGODB_CONNECTIONSTRING || "").trim();
if (!uri) {
  console.error(
    "Không thấy MONGO_URI. Tạo file .env ở thư mục gốc repo (đã gitignore) với dòng MONGO_URI=mongodb+srv://... rồi chạy lại."
  );
  process.exit(1);
}

const confirm = process.argv.includes("--confirm");
const mongoose = (await importDep("mongoose")).default;

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;
  const users = db.collection("users");

  const all = await users.find({}, { projection: { email: 1 } }).toArray();
  const targets = all.filter((u) =>
    TEST_DOMAINS.some((domain) => String(u.email || "").endsWith(domain))
  );

  console.log(`Tìm thấy ${targets.length} tài khoản test (trong tổng ${all.length} user).`);
  for (const user of targets) console.log(`  - ${user.email}`);

  if (targets.length === 0) {
    await mongoose.disconnect();
    process.exit(0);
  }

  if (!confirm) {
    console.log("\nĐây là chế độ xem trước, chưa xoá gì.");
    console.log("Chạy lại với --confirm để xoá các tài khoản test và dữ liệu của chúng.");
    await mongoose.disconnect();
    process.exit(0);
  }

  const ids = targets.map((u) => u._id);
  const collections = [
    "feelingCards",
    "cardReplies",
    "diaryEntries",
    "transactions",
    "recurringCosts",
    "notifications",
    "circles",
    "follows",
    "workouts",
    "sleepLogs",
    "weightLogs",
    "tasks",
    "meals",
    "lifeSettings",
  ];

  const removed = { users: (await users.deleteMany({ _id: { $in: ids } })).deletedCount };
  for (const name of collections) {
    try {
      removed[name] = (await db.collection(name).deleteMany({ userId: { $in: ids } })).deletedCount;
    } catch (error) {
      console.error(`[purge] Bỏ qua ${name}:`, error.message);
    }
  }

  console.log("\nĐã xoá:", JSON.stringify(removed));
  await mongoose.disconnect();
  process.exit(0);
} catch (error) {
  console.error("Dọn tài khoản test thất bại:", error.message);
  try {
    await mongoose.disconnect();
  } catch {
    /* đã ngắt */
  }
  process.exit(1);
}
