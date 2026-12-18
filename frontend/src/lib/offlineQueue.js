import { TOKEN_KEY, USER_KEY } from "@/lib/axios";

const QUEUE_KEY = "firstfeels-offline-queue";
const DEAD_LETTER_KEY = "firstfeels-offline-dead-letter";
const SYNC_LOCK_KEY = "firstfeels-offline-sync-lock";
const MAX_QUEUE_ITEMS = 25;
const MAX_QUEUE_CHARS = 1_800_000;
const MAX_DEAD_LETTER_ITEMS = 20;
const SYNC_LOCK_TTL_MS = 30_000;
const MAX_ATTEMPTS = 5;

function writeStorageSafe(key, serialized) {
  try {
    localStorage.setItem(key, serialized);
    return true;
  } catch (err) {
    console.warn("[offline] Không ghi được localStorage:", key, err?.message || err);
    return false;
  }
}

function removeStorageSafe(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (err) {
    console.warn("[offline] Không xoá được localStorage:", key, err?.message || err);
    return false;
  }
}

function readJsonArray(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readAllQueue() {
  return readJsonArray(QUEUE_KEY);
}

function getTokenUserId() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    const parts = String(token).split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const decoded = JSON.parse(atob(padded));
    return decoded?.userId ? String(decoded.userId) : null;
  } catch {
    return null;
  }
}

function getCurrentUserId() {
  const fromToken = getTokenUserId();
  if (fromToken) return fromToken;
  try {
    const raw = localStorage.getItem(USER_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?._id ? String(parsed._id) : null;
  } catch {
    return null;
  }
}

function makeClientRequestId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function acquireSyncLock(ownerId) {
  const now = Date.now();
  try {
    const raw = localStorage.getItem(SYNC_LOCK_KEY);
    if (raw) {
      const existing = JSON.parse(raw);
      if (
        existing &&
        existing.owner &&
        existing.owner !== ownerId &&
        Number(existing.expiresAt || 0) > now
      ) {
        return false;
      }
    }
    return writeStorageSafe(
      SYNC_LOCK_KEY,
      JSON.stringify({ owner: ownerId, expiresAt: now + SYNC_LOCK_TTL_MS })
    );
  } catch {
    return true;
  }
}

function releaseSyncLock(ownerId) {
  try {
    const raw = localStorage.getItem(SYNC_LOCK_KEY);
    if (!raw) return;
    const existing = JSON.parse(raw);
    if (!existing || existing.owner === ownerId) {
      removeStorageSafe(SYNC_LOCK_KEY);
    }
  } catch {
    removeStorageSafe(SYNC_LOCK_KEY);
  }
}

export function getOfflineQueue(userId = getCurrentUserId()) {
  const all = readAllQueue();
  if (!userId) return [];
  return all.filter(
    (item) => Boolean(item.userId) && String(item.userId) === String(userId)
  );
}

export function getDeadLetterQueue(userId = getCurrentUserId()) {
  const all = readJsonArray(DEAD_LETTER_KEY);
  if (!userId) return [];
  return all.filter(
    (item) => Boolean(item.userId) && String(item.userId) === String(userId)
  );
}

export function clearDeadLetterQueue(userId = getCurrentUserId()) {
  const all = readJsonArray(DEAD_LETTER_KEY);
  if (!userId) {
    removeStorageSafe(DEAD_LETTER_KEY);
  } else {
    const remaining = all.filter(
      (item) => item.userId && String(item.userId) !== String(userId)
    );
    if (remaining.length === 0) {
      removeStorageSafe(DEAD_LETTER_KEY);
    } else {
      writeStorageSafe(DEAD_LETTER_KEY, JSON.stringify(remaining));
    }
  }
  window.dispatchEvent(new Event("firstfeels-offline-changed"));
}

function appendDeadLetter(item, reason, status) {
  const current = readJsonArray(DEAD_LETTER_KEY);
  const entry = {
    id: item.id,
    userId: item.userId ? String(item.userId) : null,
    kind: item.kind,
    payload: item.payload,
    failedAt: new Date().toISOString(),
    reason: String(reason || "Không đồng bộ được"),
    status: status || null,
  };
  const next = [...current.filter((d) => d.id !== entry.id), entry].slice(
    -MAX_DEAD_LETTER_ITEMS
  );
  writeStorageSafe(DEAD_LETTER_KEY, JSON.stringify(next));
}

export function enqueueOfflineItem(item, userId = getCurrentUserId()) {
  const resolvedUserId = getTokenUserId() || (userId ? String(userId) : getCurrentUserId());
  if (!resolvedUserId) {
    return {
      ok: false,
      saved: false,
      photosStripped: false,
      trimmedOldest: false,
      error: "MISSING_USER_ID",
      queue: [],
    };
  }

  const current = readAllQueue();
  const clientRequestId = item.clientRequestId || makeClientRequestId();
  const baseEntry = {
    id: `off-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    clientRequestId,
    userId: resolvedUserId,
    queuedAt: new Date().toISOString(),
    attempts: 0,
    nextRetryAt: 0,
    lastError: "",
    ...item,
  };

  let photosStripped = false;
  let trimmedOldest = current.length >= MAX_QUEUE_ITEMS;
  let next = [...current, baseEntry].slice(-MAX_QUEUE_ITEMS);
  let serialized = JSON.stringify(next);

  if (
    serialized.length > MAX_QUEUE_CHARS &&
    Array.isArray(baseEntry.payload?.photos) &&
    baseEntry.payload.photos.length > 0
  ) {
    console.warn(
      "[offline] Hàng đợi vượt ngưỡng dung lượng, tự động bỏ ảnh đính kèm để giữ nội dung chữ."
    );
    photosStripped = true;
    const textOnlyEntry = {
      ...baseEntry,
      payload: { ...baseEntry.payload, photos: [], photosStripped: true },
    };
    next = [...current, textOnlyEntry].slice(-MAX_QUEUE_ITEMS);
    serialized = JSON.stringify(next);
  }

  while (serialized.length > MAX_QUEUE_CHARS && next.length > 1) {
    trimmedOldest = true;
    next = next.slice(1);
    serialized = JSON.stringify(next);
  }

  let saved = writeStorageSafe(QUEUE_KEY, serialized);
  if (!saved && Array.isArray(baseEntry.payload?.photos) && baseEntry.payload.photos.length > 0) {
    photosStripped = true;
    const textOnlyEntry = {
      ...baseEntry,
      payload: { ...baseEntry.payload, photos: [], photosStripped: true },
    };
    next = [...current.slice(-Math.max(0, MAX_QUEUE_ITEMS - 1)), textOnlyEntry];
    saved = writeStorageSafe(QUEUE_KEY, JSON.stringify(next));
  }

  if (!saved) {
    return {
      ok: false,
      saved: false,
      photosStripped,
      trimmedOldest,
      error: "QUOTA_EXCEEDED",
      queue: getOfflineQueue(resolvedUserId),
    };
  }

  window.dispatchEvent(new Event("firstfeels-offline-changed"));
  return {
    ok: true,
    saved: true,
    photosStripped,
    trimmedOldest,
    error: null,
    queue: getOfflineQueue(resolvedUserId),
  };
}

export async function syncOfflineQueue(
  api,
  userId = getCurrentUserId(),
  { force = false } = {}
) {
  const tokenUserId = getTokenUserId();
  if (!tokenUserId || !userId || String(tokenUserId) !== String(userId)) {
    return {
      synced: 0,
      remaining: userId ? getOfflineQueue(userId).length : 0,
      deadLettered: 0,
      deadLetterItems: [],
      skippedAuthMismatch: true,
    };
  }

  const all = readAllQueue();
  if (all.length === 0) {
    return { synced: 0, remaining: 0, deadLettered: 0, deadLetterItems: [] };
  }

  const myQueue = all.filter(
    (item) => Boolean(item.userId) && String(item.userId) === String(tokenUserId)
  );
  if (myQueue.length === 0) {
    return { synced: 0, remaining: 0, deadLettered: 0, deadLetterItems: [] };
  }

  const lockOwner = `sync-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  if (!acquireSyncLock(lockOwner)) {
    return {
      synced: 0,
      remaining: myQueue.length,
      deadLettered: 0,
      deadLetterItems: [],
      locked: true,
    };
  }

  const syncedIds = new Set();
  const deadLetterIds = new Set();
  const updatedById = new Map();
  const deadLetterItems = [];
  let synced = 0;

  const isPermanentFailure = (status) =>
    typeof status === "number" &&
    status >= 400 &&
    status < 500 &&
    status !== 401 &&
    status !== 403 &&
    status !== 408 &&
    status !== 429;

  try {
    const now = Date.now();
    for (const item of myQueue) {
      if (!force && Number(item.nextRetryAt || 0) > now) {
        updatedById.set(item.id, item);
        continue;
      }

      const reqConfig = {
        headers: {
          "X-Idempotency-Key": String(item.clientRequestId || item.id),
        },
      };

      try {
        if (item.kind === "feeling") {
          await api.post("/feelings", item.payload, reqConfig);
          synced += 1;
          syncedIds.add(item.id);
        } else if (item.kind === "diary") {
          await api.post("/diary", item.payload, reqConfig);
          synced += 1;
          syncedIds.add(item.id);
        } else {
          const reason = "Mục offline không rõ loại";
          deadLetterIds.add(item.id);
          appendDeadLetter(item, reason, null);
          deadLetterItems.push({
            id: item.id,
            kind: item.kind,
            title: item.payload?.title || "",
            reason,
            status: null,
          });
        }
      } catch (err) {
        const status = err?.response?.status;
        const errMsg =
          err?.response?.data?.message || err?.message || "không có phản hồi";
        if (isPermanentFailure(status)) {
          deadLetterIds.add(item.id);
          appendDeadLetter(item, errMsg, status);
          deadLetterItems.push({
            id: item.id,
            kind: item.kind,
            title: item.payload?.title || "",
            reason: errMsg,
            status,
          });
          console.warn(
            `[offline] Chuyển mục ${item.kind} sang dead-letter (${status}):`,
            errMsg
          );
        } else {
          const nextAttempts = Number(item.attempts || 0) + 1;
          if (nextAttempts >= MAX_ATTEMPTS) {
            const reason = `Thử đồng bộ ${MAX_ATTEMPTS} lần không thành công: ${errMsg}`;
            deadLetterIds.add(item.id);
            appendDeadLetter(item, reason, status || null);
            deadLetterItems.push({
              id: item.id,
              kind: item.kind,
              title: item.payload?.title || "",
              reason,
              status: status || null,
            });
          } else {
            const backoffMs = Math.min(30 * 60_000, 15_000 * 2 ** (nextAttempts - 1));
            updatedById.set(item.id, {
              ...item,
              attempts: nextAttempts,
              nextRetryAt: Date.now() + backoffMs,
              lastError: errMsg,
            });
          }
          console.warn(
            `[offline] Giữ lại mục ${item.kind} để thử lại sau:`,
            status || errMsg
          );
        }
      }
    }

    const latestAll = readAllQueue();
    const merged = latestAll
      .filter((entry) => !syncedIds.has(entry.id) && !deadLetterIds.has(entry.id))
      .map((entry) => (updatedById.has(entry.id) ? updatedById.get(entry.id) : entry));

    if (merged.length === 0) {
      removeStorageSafe(QUEUE_KEY);
    } else {
      writeStorageSafe(QUEUE_KEY, JSON.stringify(merged));
    }
    window.dispatchEvent(new Event("firstfeels-offline-changed"));
    return {
      synced,
      remaining: getOfflineQueue(tokenUserId).length,
      deadLettered: deadLetterItems.length,
      deadLetterItems,
    };
  } finally {
    releaseSyncLock(lockOwner);
  }
}

export function clearOfflineQueue(userId = getCurrentUserId()) {
  const all = readAllQueue();
  if (!userId) {
    removeStorageSafe(QUEUE_KEY);
  } else {
    const remaining = all.filter(
      (item) => item.userId && String(item.userId) !== String(userId)
    );
    if (remaining.length === 0) {
      removeStorageSafe(QUEUE_KEY);
    } else {
      writeStorageSafe(QUEUE_KEY, JSON.stringify(remaining));
    }
  }
  window.dispatchEvent(new Event("firstfeels-offline-changed"));
}
