import { USER_KEY } from "@/lib/axios";

const QUEUE_KEY = "firstfeels-offline-queue";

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
  const next = [
    ...current,
    {
      id: `off-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: userId ? String(userId) : null,
      queuedAt: new Date().toISOString(),
      ...item,
    },
  ];
  localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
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

  for (const item of myQueue) {
    try {
      if (item.kind === "feeling") {
        await api.post("/feelings", item.payload);
        synced += 1;
      } else if (item.kind === "diary") {
        await api.post("/diary", item.payload);
        synced += 1;
      }
    } catch (err) {
      if (!err.response) {
        myRemaining.push(item);
      }
    }
  }

  localStorage.setItem(
    QUEUE_KEY,
    JSON.stringify([...otherUsersQueue, ...myRemaining])
  );
  window.dispatchEvent(new Event("firstfeels-offline-changed"));
  return { synced, remaining: myRemaining.length };
}
