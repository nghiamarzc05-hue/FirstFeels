import { USER_KEY } from "@/lib/axios";

const QUEUE_KEY = "firstfeels-offline-queue";
const MAX_QUEUE_ITEMS = 25;
const MAX_QUEUE_CHARS = 1_800_000;

function readAllQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function getCurrentUserId() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?._id ? String(parsed._id) : null;
  } catch {
    return null;
  }
}

export function getOfflineQueue(userId = getCurrentUserId()) {
  const all = readAllQueue();
  if (!userId) return [];
  return all.filter((item) => !item.userId || String(item.userId) === String(userId));
}

export function enqueueOfflineItem(item, userId = getCurrentUserId()) {
  const current = readAllQueue();
  const baseEntry = {
    id: `off-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userId: userId ? String(userId) : null,
    queuedAt: new Date().toISOString(),
    ...item,
  };

  let next = [...current, baseEntry].slice(-MAX_QUEUE_ITEMS);
  let serialized = JSON.stringify(next);

  if (serialized.length > MAX_QUEUE_CHARS && Array.isArray(baseEntry.payload?.photos) && baseEntry.payload.photos.length > 0) {
    console.warn("[offline] Hàng đợi vượt ngưỡng dung lượng, tự động bỏ ảnh đính kèm để giữ nội dung chữ.");
    const textOnlyEntry = {
      ...baseEntry,
      payload: { ...baseEntry.payload, photos: [], photosStripped: true },
    };
    next = [...current, textOnlyEntry].slice(-MAX_QUEUE_ITEMS);
    serialized = JSON.stringify(next);
  }

  while (serialized.length > MAX_QUEUE_CHARS && next.length > 1) {
    next = next.slice(1);
    serialized = JSON.stringify(next);
  }

  try {
    localStorage.setItem(QUEUE_KEY, serialized);
  } catch (err) {
    if (Array.isArray(baseEntry.payload?.photos) && baseEntry.payload.photos.length > 0) {
      const textOnlyEntry = {
        ...baseEntry,
        payload: { ...baseEntry.payload, photos: [], photosStripped: true },
      };
      next = [...current.slice(-Math.max(0, MAX_QUEUE_ITEMS - 1)), textOnlyEntry];
      try {
        localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
      } catch (retryErr) {
        console.warn("[offline] Không đủ bộ nhớ trình duyệt để lưu hàng đợi offline:", retryErr?.message || retryErr);
      }
    } else {
      console.warn("[offline] Không đủ bộ nhớ trình duyệt để lưu hàng đợi offline:", err?.message || err);
    }
  }
  window.dispatchEvent(new Event("firstfeels-offline-changed"));
  return getOfflineQueue(userId);
}

export async function syncOfflineQueue(api, userId = getCurrentUserId()) {
  const all = readAllQueue();
  if (!userId || all.length === 0) return { synced: 0, remaining: 0 };

  const myQueue = all.filter(
    (item) => !item.userId || String(item.userId) === String(userId)
  );
  const otherUsersQueue = all.filter(
    (item) => item.userId && String(item.userId) !== String(userId)
  );

  if (myQueue.length === 0) return { synced: 0, remaining: 0 };

  const myRemaining = [];
  let synced = 0;
  let dropped = 0;

  const isPermanentFailure = (status) =>
    typeof status === "number" &&
    status >= 400 &&
    status < 500 &&
    status !== 401 &&
    status !== 403 &&
    status !== 408 &&
    status !== 429;

  for (const item of myQueue) {
    try {
      if (item.kind === "feeling") {
        await api.post("/feelings", item.payload);
        synced += 1;
      } else if (item.kind === "diary") {
        await api.post("/diary", item.payload);
        synced += 1;
      } else {
        dropped += 1;
        console.warn("[offline] Bỏ mục không xác định loại:", item.kind);
      }
    } catch (err) {
      const status = err?.response?.status;
      if (isPermanentFailure(status)) {
        dropped += 1;
        console.warn(
          `[offline] Bỏ mục ${item.kind} vì máy chủ từ chối (${status}):`,
          err?.response?.data?.message || ""
        );
      } else {
        myRemaining.push(item);
        console.warn(
          `[offline] Giữ lại mục ${item.kind} để thử lại sau:`,
          status || err?.message || "không có phản hồi"
        );
      }
    }
  }

  localStorage.setItem(
    QUEUE_KEY,
    JSON.stringify([...otherUsersQueue, ...myRemaining])
  );
  window.dispatchEvent(new Event("firstfeels-offline-changed"));
  return { synced, remaining: myRemaining.length, dropped };
}

export function clearOfflineQueue(userId = getCurrentUserId()) {
  try {
    const all = readAllQueue();
    if (!userId) {
      localStorage.removeItem(QUEUE_KEY);
    } else {
      const remaining = all.filter(
        (item) => item.userId && String(item.userId) !== String(userId)
      );
      if (remaining.length === 0) {
        localStorage.removeItem(QUEUE_KEY);
      } else {
        localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
      }
    }
    window.dispatchEvent(new Event("firstfeels-offline-changed"));
  } catch {
    // Bỏ qua
  }
}
