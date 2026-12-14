import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../../.data");
const DATA_FILE = path.join(DATA_DIR, "local-db.json");

const defaultData = () => ({
  users: [],
  feelingCards: [],
  cardReplies: [],
  diaryEntries: [],
  transactions: [],
  recurringCosts: [],
  notifications: [],
  circles: [],
  follows: [],
  workouts: [],
  sleepLogs: [],
  weightLogs: [],
  tasks: [],
  meals: [],
  lifeSettings: [],
  dailySuggestions: [],
});

let store = defaultData();

const loadFromDisk = () => {
  try {
    if (!process.env.VERCEL && fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw);
      store = { ...defaultData(), ...parsed };
    }
  } catch (err) {
    console.warn("[FirstFeels] Không đọc được local-db.json, khởi tạo mới:", err.message);
    store = defaultData();
  }
};

export const saveMemoryStore = () => {
  try {
    if (process.env.VERCEL) return;
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.warn("[FirstFeels] Không ghi được local-db.json:", err.message);
  }
};

loadFromDisk();

export const getMemoryStore = () => store;
