const pad = (n) => String(n).padStart(2, "0");

export const WEEKDAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export const isDateStr = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
  );
};

export const isDateTimeStr = (value) => {
  if (typeof value !== "string") return false;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!match) return false;
  const [, y, mo, d, h, mi] = match.map(Number);
  if (!isDateStr(`${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`)) {
    return false;
  }
  return h <= 23 && mi <= 59;
};

export const toDateStr = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const parseDate = (value) => {
  const [y, m, d] = String(value).split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (value, amount) => {
  const d = parseDate(value);
  d.setDate(d.getDate() + amount);
  return toDateStr(d);
};

export const startOfWeek = (value) => {
  const d = parseDate(value);
  return addDays(value, -((d.getDay() + 6) % 7));
};

export const weekDays = (start) =>
  Array.from({ length: 7 }, (_, i) => addDays(start, i));

export const todayFromReq = (req) => {
  const q = String(req.query?.date || "").trim();
  return isDateStr(q) ? q : toDateStr();
};

export const nowFromReq = (req) => {
  const raw = String(req.query?.now || "").trim();
  const tz = tzFromReq(req);
  if (!raw) return Date.now();
  if (tz !== null && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw)) {
    return toClientMs(raw, tz);
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? Date.now() : parsed.getTime();
};

export const tzFromReq = (req) => {
  const raw = Number(req.query?.tz);
  return Number.isFinite(raw) && Math.abs(raw) <= 900 ? Math.round(raw) : null;
};

// Giờ local "YYYY-MM-DDTHH:mm" + số phút lệch múi giờ (đông dương) → mốc UTC thật
export const toClientMs = (dateTimeStr, tzMinutes = 0) => {
  if (typeof dateTimeStr !== "string") return null;
  const base = Date.parse(`${dateTimeStr}Z`);
  if (Number.isNaN(base)) return null;
  return base - Number(tzMinutes) * 60000;
};

export const badDateParam = (req) => {
  const raw = String(req.query?.date ?? "").trim();
  return raw && !isDateStr(raw) ? "Tham số date không đúng định dạng YYYY-MM-DD." : null;
};

export const badNowParam = (req) => {
  const raw = String(req.query?.now ?? "").trim();
  if (!raw) return null;
  return Number.isNaN(new Date(raw).getTime())
    ? "Tham số now không đúng định dạng ngày giờ."
    : null;
};

export const badTzParam = (req) => {
  const raw = String(req.query?.tz ?? "").trim();
  if (!raw) return null;
  const value = Number(raw);
  if (!Number.isInteger(value) || Math.abs(value) > 900) {
    return "Tham số tz phải là số phút lệch múi giờ trong khoảng -900..900.";
  }
  return null;
};

export const overdueMs = (task, nowMs = Date.now(), tz = null) => {
  if (!task?.dueAt) return Number.POSITIVE_INFINITY;
  const dueMs =
    tz === null
      ? new Date(task.dueAt).getTime()
      : toClientMs(task.dueAt, tz);
  return Number.isNaN(dueMs) ? Number.POSITIVE_INFINITY : dueMs - nowMs;
};

export const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
