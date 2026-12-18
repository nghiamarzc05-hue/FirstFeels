import crypto from "crypto";
import mongoose from "mongoose";
import FeelingCard from "../models/FeelingCard.js";
import CardReply from "../models/CardReply.js";
import Circle from "../models/Circle.js";
import Follow from "../models/Follow.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import DailySuggestion from "../models/DailySuggestion.js";
import { isMongoConnected } from "../config/db.js";
import { getMemoryStore, saveMemoryStore } from "../config/memoryStore.js";
import { findUserByIdAnyMode } from "./authControllers.js";
import { pushNotification } from "./notificationsControllers.js";
import {
  FREE_DAILY_REFRESH_LIMIT,
  VALID_REGIONS,
  normalizeRegion,
  parseTzOffsetMinutes,
  getDateKeyForTz,
  generatePersonalizedSuggestions,
} from "../lib/suggestions.js";

const clampPercent = (val, fallback = 50) => {
  const n = Number(val);
  if (Number.isNaN(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
};

const MAX_CARD_PHOTOS = 4;
const SAFE_DATA_IMAGE_RE =
  /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_HTTPS_URL_RE = /^https:\/\/\S{1,2040}$/i;

const sanitizeCardPhotos = (rawPhotos) => {
  if (!Array.isArray(rawPhotos)) return [];
  return rawPhotos
    .map((p) => (typeof p === "string" ? p.trim() : ""))
    .filter(
      (p) =>
        (SAFE_DATA_IMAGE_RE.test(p) && p.length <= 2_500_000) ||
        (SAFE_HTTPS_URL_RE.test(p) && p.length <= 2048)
    )
    .slice(0, MAX_CARD_PHOTOS);
};

const computeFollowUpDate = (preset, customDate) => {
  const now = new Date();
  if (preset === "custom" && customDate) {
    const parsed = new Date(customDate);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (preset === "today") {
    return now;
  }
  const result = new Date(now);
  switch (preset) {
    case "1w":
      result.setDate(result.getDate() + 7);
      break;
    case "2w":
      result.setDate(result.getDate() + 14);
      break;
    case "3m":
      result.setMonth(result.getMonth() + 3);
      break;
    case "1m":
    default:
      result.setMonth(result.getMonth() + 1);
      break;
  }
  return result;
};

const isCardDue = (card) => {
  if (card.afterFeeling && String(card.afterFeeling).trim()) return false;
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  return new Date(card.followUpDate) <= endOfToday;
};

const filterOwnedCircleIds = async (userId, rawIds) => {
  if (!Array.isArray(rawIds) || rawIds.length === 0) return [];
  const requested = Array.from(new Set(rawIds.map(String).filter(Boolean)));
  if (requested.length === 0) return [];

  if (isMongoConnected()) {
    const validObjIds = requested.filter((id) =>
      mongoose.Types.ObjectId.isValid(id)
    );
    if (validObjIds.length === 0) return [];
    const owned = await Circle.find({
      _id: { $in: validObjIds },
      ownerId: userId,
    })
      .select("_id")
      .lean();
    return owned.map((c) => String(c._id));
  }

  const store = getMemoryStore();
  const ownedSet = new Set(
    (store.circles || [])
      .filter((c) => String(c.ownerId) === String(userId))
      .map((c) => String(c._id))
  );
  return requested.filter((id) => ownedSet.has(id));
};

const notifyFollowersOnNewSharedCard = async (authorId, card) => {
  try {
    let followerIds = [];
    if (isMongoConnected()) {
      const follows = await Follow.find({ followingId: authorId })
        .select("followerId")
        .lean();
      followerIds = follows.map((f) => String(f.followerId));
    } else {
      const store = getMemoryStore();
      followerIds = (store.follows || [])
        .filter((f) => String(f.followingId) === String(authorId))
        .map((f) => String(f.followerId));
    }
    if (followerIds.length === 0) return;

    const author = await findUserByIdAnyMode(authorId);
    const authorName = author?.displayName || "Người bạn theo dõi";
    await Promise.all(
      followerIds.map((fid) =>
        pushNotification({
          userId: fid,
          type: "new_shared_card",
          cardId: card._id,
          actorId: authorId,
          actorName: authorName,
          cardTitle: card.title,
          message: `${authorName} vừa chia sẻ một lần đầu mới: “${card.title}”.`,
        })
      )
    );
  } catch (err) {
    console.warn("Lỗi thông báo follower:", err.message);
  }
};

export const serializeFeelingCard = (card, currentUserId) => {
  const likes = Array.isArray(card.likes) ? card.likes.map(String) : [];
  const visibility =
    card.visibility || (card.shared ? "public" : "private");
  return {
    _id: String(card._id),
    userId: String(card.userId),
    title: card.title,
    imagined: card.imagined,
    actualFeeling: card.actualFeeling || "",
    strangeLevel: clampPercent(card.strangeLevel, 50),
    topic: card.topic || "",
    followUpDate: card.followUpDate,
    afterFeeling: card.afterFeeling || "",
    afterStrangeLevel:
      card.afterStrangeLevel === null || card.afterStrangeLevel === undefined
        ? null
        : clampPercent(card.afterStrangeLevel, 30),
    afterAt: card.afterAt || null,
    shared: Boolean(card.shared || visibility === "public"),
    visibility,
    circleIds: Array.isArray(card.circleIds) ? card.circleIds.map(String) : [],
    sharedAt: card.sharedAt || null,
    likesCount: likes.length,
    likedByMe: currentUserId ? likes.includes(String(currentUserId)) : false,
    photos: Array.isArray(card.photos) ? card.photos : [],
    isDue: isCardDue(card),
    createdAt: card.createdAt,
    updatedAt: card.updatedAt,
  };
};

const buildEmotionCurve = (cards) => {
  const now = new Date();
  const currentDay = now.getDay();
  const mondayOffset = currentDay === 0 ? 6 : currentDay - 1;
  const startOfThisWeek = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - mondayOffset,
    0,
    0,
    0,
    0
  );

  const weeks = [];
  for (let i = 3; i >= 0; i -= 1) {
    const start = new Date(startOfThisWeek);
    start.setDate(start.getDate() - i * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    const inWeek = cards.filter((c) => {
      const t = new Date(c.createdAt).getTime();
      return t >= start.getTime() && t < end.getTime();
    });

    const count = inWeek.length;
    const avgStrange =
      count > 0
        ? Math.round(
            inWeek.reduce((sum, c) => sum + clampPercent(c.strangeLevel, 50), 0) /
              count
          )
        : null;

    const label =
      i === 0 ? "Tuần này" : `Tuần ${start.getDate()}/${start.getMonth() + 1}`;

    weeks.push({
      label,
      startDate: start.toISOString(),
      count,
      avgStrange,
    });
  }

  // Biểu đồ theo 6 tháng gần nhất
  const monthly = [];
  for (let i = 5; i >= 0; i -= 1) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const inMonth = cards.filter((c) => {
      const t = new Date(c.createdAt).getTime();
      return t >= start.getTime() && t < end.getTime();
    });
    const count = inMonth.length;
    const avgStrange =
      count > 0
        ? Math.round(
            inMonth.reduce((sum, c) => sum + clampPercent(c.strangeLevel, 50), 0) /
              count
          )
        : null;
    monthly.push({
      label: `T${start.getMonth() + 1}`,
      count,
      avgStrange,
    });
  }

  // Độ lạ trung bình theo từng chủ đề
  const topicMap = new Map();
  for (const c of cards) {
    const topicName = (c.topic || "").trim() || "Chưa gắn chủ đề";
    if (!topicMap.has(topicName)) {
      topicMap.set(topicName, { sumBefore: 0, sumAfter: 0, afterCount: 0, count: 0 });
    }
    const entry = topicMap.get(topicName);
    entry.count += 1;
    entry.sumBefore += clampPercent(c.strangeLevel, 50);
    if (c.afterStrangeLevel !== null && c.afterStrangeLevel !== undefined) {
      entry.sumAfter += clampPercent(c.afterStrangeLevel, 30);
      entry.afterCount += 1;
    }
  }
  const byTopic = Array.from(topicMap.entries())
    .map(([topic, s]) => ({
      topic,
      count: s.count,
      avgStrange: Math.round(s.sumBefore / s.count),
      avgAfterStrange: s.afterCount > 0 ? Math.round(s.sumAfter / s.afterCount) : null,
    }))
    .sort((a, b) => b.count - a.count);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthCount = cards.filter(
    (c) => new Date(c.createdAt) >= startOfMonth
  ).length;

  return { weeks, monthly, byTopic, monthCount };
};

const findOnThisDays = (cards) => {
  const now = new Date();
  const curMonth = now.getMonth();
  const curDate = now.getDate();
  const curYear = now.getFullYear();

  const matches = cards.filter((c) => {
    const d = new Date(c.createdAt);
    return (
      d.getFullYear() < curYear &&
      d.getMonth() === curMonth &&
      d.getDate() === curDate
    );
  });

  matches.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return matches;
};

export const getMyFeelings = async (req, res) => {
  try {
    const topicFilter = String(req.query?.topic || "").trim();
    let rawCards = [];

    if (isMongoConnected()) {
      rawCards = await FeelingCard.find({ userId: req.userId })
        .sort({ createdAt: -1 })
        .lean();
    } else {
      const { feelingCards } = getMemoryStore();
      rawCards = feelingCards
        .filter((c) => String(c.userId) === String(req.userId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    const onThisDayList = findOnThisDays(rawCards);
    const curve = buildEmotionCurve(rawCards);

    const filtered =
      topicFilter && topicFilter !== "Tất cả"
        ? rawCards.filter((c) => c.topic === topicFilter)
        : rawCards;

    return res.status(200).json({
      cards: filtered.map((c) => serializeFeelingCard(c, req.userId)),
      allCount: rawCards.length,
      onThisDay: onThisDayList[0]
        ? serializeFeelingCard(onThisDayList[0], req.userId)
        : null,
      onThisDays: onThisDayList.map((c) => serializeFeelingCard(c, req.userId)),
      curve,
    });
  } catch (error) {
    console.error("Lỗi getMyFeelings:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi tải danh sách thẻ cảm xúc." });
  }
};

export const createFeelingCard = async (req, res) => {
  try {
    const title = String(req.body?.title || "").trim();
    const imagined = String(req.body?.imagined || "").trim();
    const actualFeeling = String(req.body?.actualFeeling || "").trim();
    const strangeLevel = clampPercent(req.body?.strangeLevel, 80);
    const reqVisibility = req.body?.visibility;
    if (
      reqVisibility !== undefined &&
      reqVisibility !== "private" &&
      reqVisibility !== "circle" &&
      reqVisibility !== "public"
    ) {
      return res.status(400).json({ message: "Chế độ hiển thị không hợp lệ." });
    }
    if (
      req.body?.shared !== undefined &&
      typeof req.body.shared !== "boolean"
    ) {
      return res
        .status(400)
        .json({ message: "Trường shared phải là kiểu boolean (true/false)." });
    }
    const shared =
      reqVisibility === "public" ||
      (reqVisibility === undefined && req.body?.shared === true);
    const visibility =
      reqVisibility === "circle"
        ? "circle"
        : shared
        ? "public"
        : "private";
    const circleIds =
      visibility === "circle"
        ? await filterOwnedCircleIds(req.userId, req.body?.circleIds)
        : [];
    if (visibility === "circle" && circleIds.length === 0) {
      return res.status(400).json({
        message: "Vui lòng chọn ít nhất một vòng tròn hợp lệ của bạn.",
      });
    }
    const rawTopic = String(req.body?.topic || "").trim();
    const topic =
      visibility !== "private" ? rawTopic || "Khác" : rawTopic || "";
    const remindPreset = String(req.body?.remindPreset || "1m");
    const followUpDate = computeFollowUpDate(remindPreset, req.body?.followUpDate);
    const photos = sanitizeCardPhotos(req.body?.photos);

    if (!title) {
      return res
        .status(400)
        .json({ message: "Vui lòng điền “Việc gì lần đầu?”." });
    }
    if (title.length > 200) {
      return res.status(400).json({ message: "Tiêu đề tối đa 200 ký tự." });
    }
    if (!imagined) {
      return res
        .status(400)
        .json({ message: "Vui lòng điền “Trước đó mình tưởng nó sẽ…”." });
    }
    if (imagined.length > 4000 || actualFeeling.length > 4000) {
      return res
        .status(400)
        .json({ message: "Nội dung cảm xúc tối đa 4000 ký tự." });
    }
    if (topic.length > 60) {
      return res.status(400).json({ message: "Chủ đề tối đa 60 ký tự." });
    }

    const now = new Date();
    const clientRequestId = String(
      req.headers["x-idempotency-key"] || req.body?.clientRequestId || ""
    )
      .trim()
      .slice(0, 100);

    if (isMongoConnected()) {
      if (clientRequestId) {
        const existingDup = await FeelingCard.findOne({
          userId: req.userId,
          clientRequestId,
        });
        if (existingDup) {
          return res.status(200).json({
            card: serializeFeelingCard(existingDup, req.userId),
            deduplicated: true,
          });
        }
      }
      let created;
      try {
        created = await FeelingCard.create({
          userId: req.userId,
          title,
          imagined,
          actualFeeling,
          strangeLevel,
          topic,
          followUpDate,
          afterFeeling: "",
          afterStrangeLevel: null,
          afterAt: null,
          shared,
          visibility,
          circleIds,
          sharedAt: visibility !== "private" ? now : null,
          likes: [],
          photos,
          clientRequestId,
        });
      } catch (err) {
        if (err?.code === 11000 && clientRequestId) {
          const existingDup = await FeelingCard.findOne({
            userId: req.userId,
            clientRequestId,
          });
          if (existingDup) {
            return res.status(200).json({
              card: serializeFeelingCard(existingDup, req.userId),
              deduplicated: true,
            });
          }
        }
        throw err;
      }
      if (shared) {
        await notifyFollowersOnNewSharedCard(req.userId, created);
      }
      return res
        .status(201)
        .json({ card: serializeFeelingCard(created, req.userId) });
    }

    const store = getMemoryStore();
    if (clientRequestId) {
      const existingDup = store.feelingCards.find(
        (c) =>
          String(c.userId) === String(req.userId) &&
          c.clientRequestId &&
          c.clientRequestId === clientRequestId
      );
      if (existingDup) {
        return res.status(200).json({
          card: serializeFeelingCard(existingDup, req.userId),
          deduplicated: true,
        });
      }
    }
    const newCard = {
      _id: crypto.randomUUID(),
      userId: String(req.userId),
      title,
      imagined,
      actualFeeling,
      strangeLevel,
      topic,
      followUpDate: followUpDate.toISOString(),
      afterFeeling: "",
      afterStrangeLevel: null,
      afterAt: null,
      shared,
      visibility,
      circleIds,
      sharedAt: visibility !== "private" ? now.toISOString() : null,
      likes: [],
      photos,
      clientRequestId,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    store.feelingCards.unshift(newCard);
    saveMemoryStore();

    if (shared) {
      await notifyFollowersOnNewSharedCard(req.userId, newCard);
    }

    return res
      .status(201)
      .json({ card: serializeFeelingCard(newCard, req.userId) });
  } catch (error) {
    console.error("Lỗi createFeelingCard:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi lưu thẻ lần đầu." });
  }
};

export const writeAfterFeeling = async (req, res) => {
  try {
    const { id } = req.params;
    const afterFeeling = String(req.body?.afterFeeling || "").trim();
    const afterStrangeLevel = clampPercent(req.body?.afterStrangeLevel, 30);

    if (!afterFeeling) {
      return res
        .status(400)
        .json({ message: "Vui lòng viết cảm giác sau khi đã quen." });
    }
    if (afterFeeling.length > 4000) {
      return res
        .status(400)
        .json({ message: "Cảm giác phần Sau tối đa 4000 ký tự." });
    }

    const now = new Date();

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy thẻ cảm xúc." });
      }
      const updated = await FeelingCard.findOneAndUpdate(
        { _id: id, userId: req.userId },
        {
          afterFeeling,
          afterStrangeLevel,
          afterAt: now,
        },
        { new: true }
      );
      if (!updated) {
        return res.status(404).json({ message: "Không tìm thấy thẻ cảm xúc." });
      }
      return res
        .status(200)
        .json({ card: serializeFeelingCard(updated, req.userId) });
    }

    const store = getMemoryStore();
    const idx = store.feelingCards.findIndex(
      (c) => String(c._id) === String(id) && String(c.userId) === String(req.userId)
    );
    if (idx === -1) {
      return res.status(404).json({ message: "Không tìm thấy thẻ cảm xúc." });
    }

    store.feelingCards[idx] = {
      ...store.feelingCards[idx],
      afterFeeling,
      afterStrangeLevel,
      afterAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    saveMemoryStore();

    return res
      .status(200)
      .json({ card: serializeFeelingCard(store.feelingCards[idx], req.userId) });
  } catch (error) {
    console.error("Lỗi writeAfterFeeling:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi lưu phần Sau." });
  }
};

export const updateFeelingCard = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};

    if (typeof req.body?.title === "string") {
      const t = req.body.title.trim();
      if (!t) {
        return res.status(400).json({ message: "Tiêu đề không được để trống." });
      }
      if (t.length > 200) {
        return res.status(400).json({ message: "Tiêu đề tối đa 200 ký tự." });
      }
      updates.title = t;
    }
    if (typeof req.body?.imagined === "string") {
      const im = req.body.imagined.trim();
      if (!im) {
        return res
          .status(400)
          .json({ message: "Phần tưởng tượng trước đó không được để trống." });
      }
      if (im.length > 4000) {
        return res
          .status(400)
          .json({ message: "Nội dung phần Trước tối đa 4000 ký tự." });
      }
      updates.imagined = im;
    }
    if (typeof req.body?.actualFeeling === "string") {
      const af = req.body.actualFeeling.trim();
      if (af.length > 4000) {
        return res
          .status(400)
          .json({ message: "Cảm giác lúc trải qua tối đa 4000 ký tự." });
      }
      updates.actualFeeling = af;
    }
    if (req.body?.strangeLevel !== undefined) {
      updates.strangeLevel = clampPercent(req.body.strangeLevel, 50);
    }
    if (typeof req.body?.topic === "string") {
      const tp = req.body.topic.trim();
      if (tp.length > 60) {
        return res.status(400).json({ message: "Chủ đề tối đa 60 ký tự." });
      }
      updates.topic = tp;
    }
    if (
      req.body?.shared !== undefined &&
      typeof req.body.shared !== "boolean"
    ) {
      return res
        .status(400)
        .json({ message: "Trường shared phải là kiểu boolean (true/false)." });
    }
    if (
      req.body?.visibility !== undefined &&
      req.body.visibility !== "private" &&
      req.body.visibility !== "circle" &&
      req.body.visibility !== "public"
    ) {
      return res.status(400).json({ message: "Chế độ hiển thị không hợp lệ." });
    }
    if (typeof req.body?.shared === "boolean") {
      updates.shared = req.body.shared;
      updates.visibility = req.body.shared ? "public" : "private";
      if (req.body.shared) {
        updates.sharedAt = new Date();
        if (updates.topic === "") {
          updates.topic = "Khác";
        }
      } else {
        updates.sharedAt = null;
        updates.circleIds = [];
      }
    }
    if (
      req.body?.visibility === "private" ||
      req.body?.visibility === "circle" ||
      req.body?.visibility === "public"
    ) {
      updates.visibility = req.body.visibility;
      updates.shared = req.body.visibility === "public";
      updates.sharedAt = req.body.visibility !== "private" ? new Date() : null;
      if (req.body.visibility === "circle") {
        if (!Array.isArray(req.body.circleIds)) {
          return res.status(400).json({
            message: "Vui lòng chọn ít nhất một vòng tròn hợp lệ của bạn.",
          });
        }
        updates.circleIds = await filterOwnedCircleIds(
          req.userId,
          req.body.circleIds
        );
        if (updates.circleIds.length === 0) {
          return res.status(400).json({
            message: "Vui lòng chọn ít nhất một vòng tròn hợp lệ của bạn.",
          });
        }
      } else if (req.body.visibility !== "circle") {
        updates.circleIds = [];
      }
    }

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy thẻ cảm xúc." });
      }
      const existing = await FeelingCard.findOne({ _id: id, userId: req.userId });
      if (!existing) {
        return res.status(404).json({ message: "Không tìm thấy thẻ cảm xúc." });
      }
      const wasShared = Boolean(existing.shared);
      if (updates.shared && !updates.topic && !existing.topic) {
        updates.topic = "Khác";
      }
      Object.assign(existing, updates);
      await existing.save();
      if (updates.shared && !wasShared) {
        await notifyFollowersOnNewSharedCard(req.userId, existing);
      }
      return res
        .status(200)
        .json({ card: serializeFeelingCard(existing, req.userId) });
    }

    const store = getMemoryStore();
    const idx = store.feelingCards.findIndex(
      (c) => String(c._id) === String(id) && String(c.userId) === String(req.userId)
    );
    if (idx === -1) {
      return res.status(404).json({ message: "Không tìm thấy thẻ cảm xúc." });
    }

    const current = store.feelingCards[idx];
    const nextTopic =
      updates.shared && !(updates.topic || current.topic)
        ? "Khác"
        : updates.topic !== undefined
        ? updates.topic
        : current.topic;

    const wasShared = Boolean(current.shared);
    store.feelingCards[idx] = {
      ...current,
      ...updates,
      topic: nextTopic,
      sharedAt:
        updates.sharedAt instanceof Date
          ? updates.sharedAt.toISOString()
          : updates.sharedAt !== undefined
          ? updates.sharedAt
          : current.sharedAt,
      updatedAt: new Date().toISOString(),
    };
    saveMemoryStore();

    if (updates.shared && !wasShared) {
      await notifyFollowersOnNewSharedCard(req.userId, store.feelingCards[idx]);
    }

    return res
      .status(200)
      .json({ card: serializeFeelingCard(store.feelingCards[idx], req.userId) });
  } catch (error) {
    console.error("Lỗi updateFeelingCard:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi cập nhật thẻ cảm xúc." });
  }
};

export const deleteFeelingCard = async (req, res) => {
  try {
    const { id } = req.params;

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy thẻ cảm xúc." });
      }
      const deleted = await FeelingCard.findOneAndDelete({
        _id: id,
        userId: req.userId,
      });
      if (!deleted) {
        return res.status(404).json({ message: "Không tìm thấy thẻ cảm xúc." });
      }
      await Promise.all([
        CardReply.deleteMany({ cardId: id }),
        Notification.deleteMany({ cardId: String(id) }),
        User.updateMany(
          { bookmarkedCardIds: String(id) },
          { $pull: { bookmarkedCardIds: String(id) } }
        ),
      ]);
      return res.status(200).json({ message: "Đã xoá thẻ cảm xúc." });
    }

    const store = getMemoryStore();
    const idx = store.feelingCards.findIndex(
      (c) => String(c._id) === String(id) && String(c.userId) === String(req.userId)
    );
    if (idx === -1) {
      return res.status(404).json({ message: "Không tìm thấy thẻ cảm xúc." });
    }
    store.feelingCards.splice(idx, 1);
    store.cardReplies = (store.cardReplies || []).filter(
      (r) => String(r.cardId) !== String(id)
    );
    store.notifications = (store.notifications || []).filter(
      (n) => String(n.cardId) !== String(id)
    );
    (store.users || []).forEach((u) => {
      if (Array.isArray(u.bookmarkedCardIds)) {
        u.bookmarkedCardIds = u.bookmarkedCardIds.filter(
          (cid) => String(cid) !== String(id)
        );
      }
    });
    saveMemoryStore();

    return res.status(200).json({ message: "Đã xoá thẻ cảm xúc." });
  } catch (error) {
    console.error("Lỗi deleteFeelingCard:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi xoá thẻ cảm xúc." });
  }
};

export const getYearReview = async (req, res) => {
  try {
    const year =
      parseInt(req.query.year, 10) || new Date().getFullYear();

    let rawCards = [];
    if (isMongoConnected()) {
      rawCards = await FeelingCard.find({ userId: req.userId })
        .sort({ createdAt: -1 })
        .lean();
    } else {
      const { feelingCards } = getMemoryStore();
      rawCards = feelingCards.filter(
        (c) => String(c.userId) === String(req.userId)
      );
    }

    const inYear = rawCards.filter(
      (c) => new Date(c.createdAt).getFullYear() === year
    );

    const totalFirsts = inYear.length;
    const completedPairs = inYear.filter(
      (c) => c.afterFeeling && String(c.afterFeeling).trim()
    ).length;

    let strangest = null;
    let mostMemorable = null;
    const topicCounts = {};

    for (const c of inYear) {
      const s = clampPercent(c.strangeLevel, 50);
      if (!strangest || s > clampPercent(strangest.strangeLevel, 0)) {
        strangest = c;
      }

      const topic = (c.topic || "").trim() || "Khác";
      topicCounts[topic] = (topicCounts[topic] || 0) + 1;

      const score =
        (c.afterFeeling && c.afterStrangeLevel !== null
          ? Math.max(0, s - clampPercent(c.afterStrangeLevel, s)) + 30
          : 0) +
        (Array.isArray(c.likes) ? c.likes.length * 5 : 0);
      const bestScore = mostMemorable
        ? (mostMemorable.afterFeeling && mostMemorable.afterStrangeLevel !== null
            ? Math.max(
                0,
                clampPercent(mostMemorable.strangeLevel, 50) -
                  clampPercent(mostMemorable.afterStrangeLevel, 50)
              ) + 30
            : 0) +
          (Array.isArray(mostMemorable.likes)
            ? mostMemorable.likes.length * 5
            : 0)
        : -1;

      if (!mostMemorable || score > bestScore) {
        mostMemorable = c;
      }
    }

    return res.status(200).json({
      year,
      totalFirsts,
      completedPairs,
      strangestCard: strangest
        ? serializeFeelingCard(strangest, req.userId)
        : null,
      mostMemorableCard: mostMemorable
        ? serializeFeelingCard(mostMemorable, req.userId)
        : null,
      topicCounts,
    });
  } catch (error) {
    console.error("Lỗi getYearReview:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi tổng kết năm." });
  }
};

const buildSuggestionQuota = (record, dateKey) => {
  const refreshUsed =
    record?.dateKey === dateKey ? Number(record.refreshCount || 0) : 0;
  const remainingFree = Math.max(0, FREE_DAILY_REFRESH_LIMIT - refreshUsed);
  return {
    dateKey,
    freeRefreshLimit: FREE_DAILY_REFRESH_LIMIT,
    refreshUsed,
    remainingFree,
    locked: remainingFree === 0,
    proAvailable: false,
  };
};

const loadUserCardsForSuggestions = async (userId) => {
  if (isMongoConnected()) {
    return FeelingCard.find({ userId })
      .sort({ createdAt: -1 })
      .limit(30)
      .select("title topic strangeLevel")
      .lean();
  }
  const store = getMemoryStore();
  return store.feelingCards
    .filter((c) => String(c.userId) === String(userId))
    .slice(0, 30);
};

const resolveAndPersistUserRegion = async (userId, requestedRegion) => {
  const hasExplicit =
    typeof requestedRegion === "string" &&
    VALID_REGIONS.includes(requestedRegion.trim());
  if (hasExplicit) {
    const region = requestedRegion.trim();
    if (isMongoConnected()) {
      await User.findByIdAndUpdate(userId, {
        $set: { "preferences.region": region },
      });
    } else {
      const store = getMemoryStore();
      const user = store.users.find((u) => String(u._id) === String(userId));
      if (user) {
        user.preferences = { ...(user.preferences || {}), region };
        saveMemoryStore();
      }
    }
    return region;
  }

  const user = await findUserByIdAnyMode(userId);
  return normalizeRegion(user?.preferences?.region);
};

const getOrCreateDailySuggestionRecord = async (
  userId,
  dateKey,
  region = "VN"
) => {
  const safeRegion = normalizeRegion(region);

  if (isMongoConnected()) {
    let doc = await DailySuggestion.findOne({ userId });
    const isSameDay = doc && doc.dateKey === dateKey;
    const prevCache =
      isSameDay && doc.regionCache && typeof doc.regionCache === "object"
        ? doc.regionCache
        : {};
    const cached = prevCache[safeRegion];
    const hasValidCached =
      cached && Array.isArray(cached.items) && cached.items.length === 3;

    if (hasValidCached) {
      if (doc.region !== safeRegion) {
        doc = await DailySuggestion.findOneAndUpdate(
          { userId },
          {
            $set: {
              region: safeRegion,
              items: cached.items,
              source: cached.source || "smart",
            },
          },
          { new: true }
        );
      }
      return doc;
    }

    const cards = await loadUserCardsForSuggestions(userId);
    const { items, source } = await generatePersonalizedSuggestions({
      cards,
      excludeTitles: [],
      seedKey: `${userId}:${dateKey}:${safeRegion}:0`,
      region: safeRegion,
    });
    const nextCache = { ...prevCache, [safeRegion]: { items, source } };
    const seenTitles = isSameDay
      ? [
          ...new Set([
            ...(doc.seenTitles || []),
            ...items.map((i) => i.title),
          ]),
        ]
      : items.map((i) => i.title);
    const refreshCount = isSameDay ? Number(doc.refreshCount || 0) : 0;

    doc = await DailySuggestion.findOneAndUpdate(
      { userId },
      {
        $set: {
          dateKey,
          region: safeRegion,
          items,
          seenTitles,
          refreshCount,
          source,
          regionCache: nextCache,
        },
      },
      { upsert: true, new: true }
    );
    return doc;
  }

  const store = getMemoryStore();
  if (!Array.isArray(store.dailySuggestions)) {
    store.dailySuggestions = [];
  }
  let rec = store.dailySuggestions.find(
    (r) => String(r.userId) === String(userId)
  );
  const isSameDay = rec && rec.dateKey === dateKey;
  const prevCache =
    isSameDay && rec.regionCache && typeof rec.regionCache === "object"
      ? rec.regionCache
      : {};
  const cached = prevCache[safeRegion];
  const hasValidCached =
    cached && Array.isArray(cached.items) && cached.items.length === 3;

  if (hasValidCached) {
    if (rec.region !== safeRegion) {
      rec.region = safeRegion;
      rec.items = cached.items;
      rec.source = cached.source || "smart";
      saveMemoryStore();
    }
    return rec;
  }

  const cards = await loadUserCardsForSuggestions(userId);
  const { items, source } = await generatePersonalizedSuggestions({
    cards,
    excludeTitles: [],
    seedKey: `${userId}:${dateKey}:${safeRegion}:0`,
    region: safeRegion,
  });
  const nextCache = { ...prevCache, [safeRegion]: { items, source } };
  const seenTitles = isSameDay
    ? [
        ...new Set([
          ...(rec.seenTitles || []),
          ...items.map((i) => i.title),
        ]),
      ]
    : items.map((i) => i.title);
  const refreshCount = isSameDay ? Number(rec.refreshCount || 0) : 0;

  const next = {
    userId: String(userId),
    dateKey,
    region: safeRegion,
    items,
    seenTitles,
    refreshCount,
    source,
    regionCache: nextCache,
  };
  if (rec) {
    Object.assign(rec, next);
  } else {
    store.dailySuggestions.push(next);
    rec = next;
  }
  saveMemoryStore();
  return rec;
};

export const getDailySuggestions = async (req, res) => {
  try {
    const tz = parseTzOffsetMinutes(req.query?.tz);
    const dateKey = getDateKeyForTz(tz);
    const region = await resolveAndPersistUserRegion(
      req.userId,
      req.query?.region
    );
    const record = await getOrCreateDailySuggestionRecord(
      req.userId,
      dateKey,
      region
    );

    return res.status(200).json({
      items: record.items,
      source: record.source || "smart",
      region,
      quota: buildSuggestionQuota(record, dateKey),
    });
  } catch (error) {
    console.error("Lỗi getDailySuggestions:", error);
    return res
      .status(500)
      .json({ message: "Không tải được gợi ý hôm nay." });
  }
};

export const refreshDailySuggestions = async (req, res) => {
  try {
    const tz = parseTzOffsetMinutes(req.body?.tz ?? req.query?.tz);
    const dateKey = getDateKeyForTz(tz);
    const region = await resolveAndPersistUserRegion(
      req.userId,
      req.body?.region ?? req.query?.region
    );
    const record = await getOrCreateDailySuggestionRecord(
      req.userId,
      dateKey,
      region
    );

    if (Number(record.refreshCount || 0) >= FREE_DAILY_REFRESH_LIMIT) {
      return res.status(402).json({
        message:
          "Hôm nay bạn đã dùng hết 1/1 lượt đổi gợi ý miễn phí. Lượt đổi thứ 2 trở đi thuộc gói Pro (tạm khóa vì chưa mở thanh toán) — lượt miễn phí sẽ tự reset vào ngày mai.",
        code: "PRO_REQUIRED",
        region,
        quota: buildSuggestionQuota(record, dateKey),
      });
    }

    const nextCount = Number(record.refreshCount || 0) + 1;
    const cards = await loadUserCardsForSuggestions(req.userId);
    const excludeTitles = [
      ...(record.seenTitles || []),
      ...(record.items || []).map((i) => i.title),
    ];
    const { items, source } = await generatePersonalizedSuggestions({
      cards,
      excludeTitles,
      seedKey: `${req.userId}:${dateKey}:${region}:${nextCount}`,
      region,
    });
    const seenTitles = [
      ...new Set([...(record.seenTitles || []), ...items.map((i) => i.title)]),
    ];
    const nextCache = {
      ...(record.regionCache && typeof record.regionCache === "object"
        ? record.regionCache
        : {}),
      [region]: { items, source },
    };

    if (isMongoConnected()) {
      await DailySuggestion.findOneAndUpdate(
        { userId: req.userId },
        {
          $set: {
            dateKey,
            region,
            items,
            seenTitles,
            refreshCount: nextCount,
            source,
            regionCache: nextCache,
          },
        },
        { upsert: true, new: true }
      );
    } else {
      record.dateKey = dateKey;
      record.region = region;
      record.items = items;
      record.seenTitles = seenTitles;
      record.refreshCount = nextCount;
      record.source = source;
      record.regionCache = nextCache;
      saveMemoryStore();
    }

    return res.status(200).json({
      items,
      source,
      region,
      quota: buildSuggestionQuota({ dateKey, refreshCount: nextCount }, dateKey),
    });
  } catch (error) {
    console.error("Lỗi refreshDailySuggestions:", error);
    return res
      .status(500)
      .json({ message: "Không đổi được gợi ý lúc này." });
  }
};
