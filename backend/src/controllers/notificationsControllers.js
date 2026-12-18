import crypto from "crypto";
import Notification from "../models/Notification.js";
import FeelingCard from "../models/FeelingCard.js";
import DiaryEntry from "../models/DiaryEntry.js";
import { isMongoConnected } from "../config/db.js";
import { getMemoryStore, saveMemoryStore } from "../config/memoryStore.js";

export const pushNotification = async ({
  userId,
  type,
  cardId = "",
  actorId = "",
  actorName = "",
  cardTitle = "",
  message,
}) => {
  if (!userId || (actorId && String(userId) === String(actorId))) return null;

  const dedupe = type === "circle_invite" || type === "like";
  const cid = String(cardId);
  const aid = String(actorId);

  if (isMongoConnected()) {
    try {
      if (dedupe && aid) {
        return await Notification.findOneAndUpdate(
          { userId, type, cardId: cid, actorId: aid },
          {
            $set: {
              actorName,
              cardTitle,
              message,
              read: false,
            },
          },
          { upsert: true, new: true }
        );
      }
      return await Notification.create({
        userId,
        type,
        cardId: cid,
        actorId: aid,
        actorName,
        cardTitle,
        message,
        read: false,
      });
    } catch (err) {
      console.warn("Không tạo được thông báo:", err.message);
      return null;
    }
  }

  const store = getMemoryStore();
  if (!Array.isArray(store.notifications)) store.notifications = [];
  if (dedupe && aid) {
    const existingIdx = store.notifications.findIndex(
      (n) =>
        String(n.userId) === String(userId) &&
        n.type === type &&
        String(n.cardId) === cid &&
        String(n.actorId) === aid
    );
    if (existingIdx !== -1) {
      const [existing] = store.notifications.splice(existingIdx, 1);
      const refreshed = {
        ...existing,
        actorName,
        cardTitle,
        message,
        read: false,
        createdAt: new Date().toISOString(),
      };
      store.notifications.unshift(refreshed);
      saveMemoryStore();
      return refreshed;
    }
  }
  const item = {
    _id: crypto.randomUUID(),
    userId: String(userId),
    type,
    cardId: cid,
    actorId: aid,
    actorName,
    cardTitle,
    message,
    read: false,
    createdAt: new Date().toISOString(),
  };
  store.notifications.unshift(item);
  let seenForUser = 0;
  store.notifications = store.notifications.filter((n) => {
    if (String(n.userId) !== String(userId)) return true;
    seenForUser += 1;
    return seenForUser <= 100;
  });
  saveMemoryStore();
  return item;
};

export const removeCircleInviteNotifications = async ({
  circleId,
  userId = "",
}) => {
  const cid = String(circleId || "");
  if (!cid) return;

  if (isMongoConnected()) {
    try {
      const filter = { type: "circle_invite", cardId: cid };
      if (userId) filter.userId = userId;
      await Notification.deleteMany(filter);
    } catch (err) {
      console.warn(
        "Không dọn được thông báo lời mời vòng tròn:",
        err.message
      );
    }
    return;
  }

  const store = getMemoryStore();
  if (!Array.isArray(store.notifications)) return;
  const uid = userId ? String(userId) : "";
  const prevLen = store.notifications.length;
  store.notifications = store.notifications.filter(
    (n) =>
      !(
        n.type === "circle_invite" &&
        String(n.cardId) === cid &&
        (!uid || String(n.userId) === uid)
      )
  );
  if (store.notifications.length !== prevLen) {
    saveMemoryStore();
  }
};

export const getMyNotifications = async (req, res) => {
  try {
    let stored = [];
    let userCards = [];
    let storedUnread = 0;

    if (isMongoConnected()) {
      let unreadDocs = 0;
      [stored, userCards, unreadDocs] = await Promise.all([
        Notification.find({ userId: req.userId })
          .sort({ createdAt: -1 })
          .limit(40)
          .lean(),
        FeelingCard.find({ userId: req.userId }).sort({ followUpDate: 1 }).lean(),
        Notification.countDocuments({ userId: req.userId, read: false }),
      ]);
      storedUnread = unreadDocs;
    } else {
      const store = getMemoryStore();
      const mine = (store.notifications || []).filter(
        (n) => String(n.userId) === String(req.userId)
      );
      storedUnread = mine.filter((n) => !n.read).length;
      stored = mine
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 40);
      userCards = (store.feelingCards || []).filter(
        (c) => String(c.userId) === String(req.userId)
      );
    }

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const dueReminders = userCards
      .filter(
        (c) =>
          !(c.afterFeeling && String(c.afterFeeling).trim()) &&
          new Date(c.followUpDate) <= endOfToday
      )
      .map((c) => ({
        _id: `due-${c._id}`,
        type: "due_card",
        cardId: String(c._id),
        cardTitle: c.title,
        message: `Thẻ “${c.title}” đã tới hạn viết phần Sau — quay lại nhìn xem cảm giác nay đã khác thế nào nhé.`,
        read: false,
        synthetic: true,
        createdAt: c.followUpDate,
      }));

    const formattedStored = stored.map((n) => ({
      _id: String(n._id),
      type: n.type,
      cardId: String(n.cardId || ""),
      actorName: n.actorName || "",
      cardTitle: n.cardTitle || "",
      message: n.message,
      read: Boolean(n.read),
      synthetic: false,
      createdAt: n.createdAt,
    }));

    const notifications = [...dueReminders, ...formattedStored];
    const unreadCount = dueReminders.length + storedUnread;

    return res.status(200).json({ notifications, unreadCount });
  } catch (error) {
    console.error("Lỗi getMyNotifications:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi tải thông báo." });
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    if (isMongoConnected()) {
      await Notification.updateMany(
        { userId: req.userId, read: false },
        { $set: { read: true } }
      );
    } else {
      const store = getMemoryStore();
      (store.notifications || []).forEach((n) => {
        if (String(n.userId) === String(req.userId)) {
          n.read = true;
        }
      });
      saveMemoryStore();
    }
    return res.status(200).json({ message: "Đã đánh dấu đã đọc." });
  } catch (error) {
    console.error("Lỗi markAllNotificationsRead:", error);
    return res
      .status(500)
      .json({ message: "Không cập nhật được trạng thái thông báo." });
  }
};

// Xuất toàn bộ dữ liệu cá nhân (thẻ cảm xúc + nhật kí) ra file JSON
export const exportPersonalData = async (req, res) => {
  try {
    let cards = [];
    let diaryEntries = [];

    if (isMongoConnected()) {
      [cards, diaryEntries] = await Promise.all([
        FeelingCard.find({ userId: req.userId }).sort({ createdAt: -1 }).lean(),
        DiaryEntry.find({ userId: req.userId }).sort({ date: -1 }).lean(),
      ]);
    } else {
      const store = getMemoryStore();
      cards = (store.feelingCards || [])
        .filter((c) => String(c.userId) === String(req.userId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      diaryEntries = (store.diaryEntries || [])
        .filter((d) => String(d.userId) === String(req.userId))
        .sort((a, b) => b.date.localeCompare(a.date));
    }

    return res.status(200).json({
      exportedAt: new Date().toISOString(),
      app: "FirstFeels",
      version: "2.0",
      feelingCards: cards.map((c) => ({
        title: c.title,
        imagined: c.imagined,
        actualFeeling: c.actualFeeling || "",
        strangeLevel: c.strangeLevel,
        topic: c.topic || "",
        followUpDate: c.followUpDate,
        afterFeeling: c.afterFeeling || "",
        afterStrangeLevel: c.afterStrangeLevel,
        afterAt: c.afterAt || null,
        shared: Boolean(c.shared),
        visibility: c.visibility || (c.shared ? "public" : "private"),
        circleIds: Array.isArray(c.circleIds) ? c.circleIds : [],
        photos: Array.isArray(c.photos) ? c.photos : [],
        createdAt: c.createdAt,
      })),
      diaryEntries: diaryEntries.map((d) => ({
        date: d.date,
        title: d.title || "",
        mood: d.mood || "",
        content: d.content,
        photos: Array.isArray(d.photos) ? d.photos : [],
        createdAt: d.createdAt,
      })),
    });
  } catch (error) {
    console.error("Lỗi exportPersonalData:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi xuất dữ liệu cá nhân." });
  }
};
