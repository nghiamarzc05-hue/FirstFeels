import { toLocalDateString } from "@/lib/utils";

export const SPORTS = [
  "Gym",
  "Chạy bộ",
  "Đá banh",
  "Bơi",
  "Đạp xe",
  "Cầu lông",
  "Yoga",
];

export const MEAL_LABEL = {
  sang: "Sáng",
  trua: "Trưa",
  toi: "Tối",
  phu: "Phụ",
};

export const toDateStr = (d = new Date()) => toLocalDateString(d);

export const toLocalDateTimeStr = (d = new Date()) => {
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${toDateStr(d)}T${hh}:${mm}`;
};

export const tzOffsetMinutes = (d = new Date()) => -d.getTimezoneOffset();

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

export const weekOf = (start) =>
  Array.from({ length: 7 }, (_, i) => addDays(start, i));

export const defaultMealForHour = (hour = new Date().getHours()) => {
  if (hour < 10) return "sang";
  if (hour < 15) return "trua";
  if (hour < 21) return "toi";
  return "phu";
};

export const priorityScore = ({ impact, urgency, fit } = {}) => {
  const values = [impact, urgency, fit];
  if (values.some((v) => !Number.isInteger(v) || v < 1 || v > 5)) return null;
  const raw = impact * 0.5 + urgency * 0.3 + fit * 0.2;
  return Math.round(raw * 10) / 10;
};

export const formatHourMinute = (dueAt) =>
  dueAt && dueAt.length >= 16 ? dueAt.slice(11, 16) : "";

export const formatDueLabel = (dueAt, formatDayMonth) => {
  if (!dueAt) return "Không hẹn";
  return `${formatDayMonth(dueAt.slice(0, 10))} · ${formatHourMinute(dueAt)}`;
};
