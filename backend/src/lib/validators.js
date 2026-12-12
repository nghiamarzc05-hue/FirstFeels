const isNumericString = (value) =>
  typeof value === "string" && /^[+-]?\d+(\.\d+)?$/.test(value.trim());

export const text = (value, max) => {
  const s = String(value ?? "").trim();
  return s.length > max ? null : s;
};

export const num = (value, min, max) => {
  if (typeof value !== "number" && !isNumericString(value)) return null;
  const n = typeof value === "number" ? value : Number(value.trim());
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
};

export const int = (value, min, max) => {
  if (typeof value !== "number" && !isNumericString(value)) return null;
  if (typeof value === "string" && !/^[+-]?\d+$/.test(value.trim())) return null;
  const n = typeof value === "number" ? value : Number(value.trim());
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
};

export const oneOf = (value, list) =>
  list.includes(String(value ?? "")) ? String(value) : null;

export const isMonthStr = (value) =>
  typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value.trim());

export const has = (body, key) =>
  Object.prototype.hasOwnProperty.call(body || {}, key);

export const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
