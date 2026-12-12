export const text = (value, max) => {
  const s = String(value ?? "").trim();
  return s.length > max ? null : s;
};

export const num = (value, min, max) => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
};

export const int = (value, min, max) => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
};

export const oneOf = (value, list) =>
  list.includes(String(value ?? "")) ? String(value) : null;

export const has = (body, key) =>
  Object.prototype.hasOwnProperty.call(body || {}, key);

export const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
