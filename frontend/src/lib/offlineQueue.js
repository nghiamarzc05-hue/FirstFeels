const QUEUE_KEY = "firstfeels-offline-queue";

export function getOfflineQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineItem(item) {
  const current = getOfflineQueue();
  const next = [
    ...current,
    {
      id: `off-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      queuedAt: new Date().toISOString(),
      ...item,
    },
  ];
  localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("firstfeels-offline-changed"));
  return next;
}

export async function syncOfflineQueue(api) {
  const queue = getOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  const remaining = [];
  let synced = 0;

  for (const item of queue) {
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
        remaining.push(item);
      }
    }
  }

  localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  window.dispatchEvent(new Event("firstfeels-offline-changed"));
  return { synced, remaining: remaining.length };
}
