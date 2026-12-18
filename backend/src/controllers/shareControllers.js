import crypto from "crypto";
import mongoose from "mongoose";
import FeelingCard from "../models/FeelingCard.js";
import CardReply from "../models/CardReply.js";
import Circle from "../models/Circle.js";
import Follow from "../models/Follow.js";
import User from "../models/User.js";
import { isMongoConnected } from "../config/db.js";
import { getMemoryStore, saveMemoryStore } from "../config/memoryStore.js";
import { findUserByIdAnyMode } from "./authControllers.js";
import { pushNotification } from "./notificationsControllers.js";

const buildUserMap = async (userIds) => {
  const uniqueIds = Array.from(new Set(userIds.map(String).filter(Boolean)));
  const map = new Map();
  if (uniqueIds.length === 0) return map;

  if (isMongoConnected()) {
    const validObjIds = uniqueIds.filter((id) =>
      mongoose.Types.ObjectId.isValid(id)
    );
    if (validObjIds.length > 0) {
      const users = await User.find({ _id: { $in: validObjIds } })
        .select("displayName")
        .lean();
      users.forEach((u) => {
        map.set(String(u._id), u.displayName || "Người dùng");
      });
    }
  } else {
    const { users } = getMemoryStore();
    users.forEach((u) => {
      if (uniqueIds.includes(String(u._id))) {
        map.set(String(u._id), u.displayName || u.name || "Người dùng");
      }
    });
  }
  return map;
};

const getAccessibleCircleIds = async (userId) => {
  const uid = String(userId);
  if (isMongoConnected()) {
    const circles = await Circle.find({
      $or: [{ ownerId: userId }, { memberIds: uid }],
    })
      .select("_id")
      .lean();
    return new Set(circles.map((c) => String(c._id)));
  }
  const store = getMemoryStore();
  return new Set(
    (store.circles || [])
      .filter(
        (c) =>
          String(c.ownerId) === uid ||
          (Array.isArray(c.memberIds) && c.memberIds.map(String).includes(uid))
      )
      .map((c) => String(c._id))
  );
};

const getFollowingIdSet = async (userId) => {
  if (isMongoConnected()) {
    const list = await Follow.find({ followerId: userId })
      .select("followingId")
      .lean();
    return new Set(list.map((f) => String(f.followingId)));
  }
  const store = getMemoryStore();
  return new Set(
    (store.follows || [])
      .filter((f) => String(f.followerId) === String(userId))
      .map((f) => String(f.followingId))
  );
};

const canUserAccessCardInLibrary = async (card, userId) => {
  if (Boolean(card.shared) || card.visibility === "public") return true;
  if (card.visibility === "circle") {
    if (String(card.userId) === String(userId)) return true;
    const accessible = await getAccessibleCircleIds(userId);
    return (card.circleIds || []).some((cid) => accessible.has(String(cid)));
  }
  return false;
};

export const getSharedCards = async (req, res) => {
  try {
    const topicFilter = String(req.query.topic || "").trim();
    const keyword = String(req.query.q || "").trim().slice(0, 100).toLowerCase();
    const sortBy = String(req.query.sort || "newest").trim();
    const scope = String(req.query.scope || "all").trim(); // all | following | circle | bookmarked

    if (!["all", "following", "circle", "bookmarked"].includes(scope)) {
      return res.status(400).json({ message: "Phạm vi lọc thư viện không hợp lệ." });
    }
    if (!["newest", "top", "likes"].includes(sortBy)) {
      return res.status(400).json({ message: "Kiểu sắp xếp thư viện không hợp lệ." });
    }

    let page = 1;
    let limit = 20;
    if (req.query.page !== undefined) {
      const p = Number(req.query.page);
      if (!Number.isInteger(p) || p < 1) {
        return res.status(400).json({ message: "Tham số page phải là số nguyên >= 1." });
      }
      page = p;
    }
    if (req.query.limit !== undefined) {
      const l = Number(req.query.limit);
      if (!Number.isInteger(l) || l < 1) {
        return res.status(400).json({ message: "Tham số limit phải là số nguyên >= 1." });
      }
      limit = Math.min(50, l);
    }

    const [accessibleCircleIds, followingIds] = await Promise.all([
      getAccessibleCircleIds(req.userId),
      getFollowingIdSet(req.userId),
    ]);

    const currentUser = await findUserByIdAnyMode(req.userId);
    const bookmarkedSet = new Set(
      (currentUser?.bookmarkedCardIds || []).map(String)
    );

    let sharedCards = [];
    let replies = [];

    if (isMongoConnected()) {
      const circleIdArray = Array.from(accessibleCircleIds);
      const visibilityQuery = {
        $or: [
          { shared: true },
          { visibility: "public" },
          { visibility: "circle", userId: req.userId },
          ...(circleIdArray.length > 0
            ? [{ visibility: "circle", circleIds: { $in: circleIdArray } }]
            : []),
        ],
      };
      const query =
        topicFilter && topicFilter !== "Tất cả"
          ? { $and: [visibilityQuery, { topic: topicFilter }] }
          : visibilityQuery;

      sharedCards = await FeelingCard.find(query)
        .sort({ sharedAt: -1, createdAt: -1 })
        .lean();
    } else {
      const store = getMemoryStore();
      sharedCards = store.feelingCards
        .filter((c) => {
          if (Boolean(c.shared) || c.visibility === "public") return true;
          if (c.visibility === "circle") {
            if (String(c.userId) === String(req.userId)) return true;
            return (c.circleIds || []).some((cid) =>
              accessibleCircleIds.has(String(cid))
            );
          }
          return false;
        })
        .filter((c) =>
          topicFilter && topicFilter !== "Tất cả" ? c.topic === topicFilter : true
        )
        .sort(
          (a, b) =>
            new Date(b.sharedAt || b.createdAt) -
            new Date(a.sharedAt || a.createdAt)
        );
    }

    if (scope === "following") {
      sharedCards = sharedCards.filter((c) =>
        followingIds.has(String(c.userId))
      );
    } else if (scope === "circle") {
      sharedCards = sharedCards.filter((c) => c.visibility === "circle");
    } else if (scope === "bookmarked") {
      sharedCards = sharedCards.filter((c) => bookmarkedSet.has(String(c._id)));
    }

    if (keyword) {
      sharedCards = sharedCards.filter((c) => {
        const hay = `${c.title || ""} ${c.imagined || ""} ${
          c.actualFeeling || ""
        } ${c.afterFeeling || ""} ${c.topic || ""}`.toLowerCase();
        return hay.includes(keyword);
      });
    }

    if (sortBy === "top" || sortBy === "likes") {
      sharedCards = [...sharedCards].sort((a, b) => {
        const la = Array.isArray(a.likes) ? a.likes.length : 0;
        const lb = Array.isArray(b.likes) ? b.likes.length : 0;
        if (lb !== la) return lb - la;
        return (
          new Date(b.sharedAt || b.createdAt) -
          new Date(a.sharedAt || a.createdAt)
        );
      });
    }

    const total = sharedCards.length;
    const start = (page - 1) * limit;
    const pageCards = sharedCards.slice(start, start + limit);
    const hasMore = start + pageCards.length < total;

    if (pageCards.length > 0) {
      if (isMongoConnected()) {
        replies = await CardReply.find({
          cardId: { $in: pageCards.map((c) => c._id) },
        })
          .sort({ createdAt: 1 })
          .lean();
      } else {
        const store = getMemoryStore();
        const pageIdSet = new Set(pageCards.map((c) => String(c._id)));
        replies = store.cardReplies
          .filter((r) => pageIdSet.has(String(r.cardId)))
          .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      }
    }

    const allUserIds = [
      ...pageCards.map((c) => String(c.userId)),
      ...replies.map((r) => String(r.userId)),
    ];
    const userMap = await buildUserMap(allUserIds);

    const repliesByCard = new Map();
    for (const r of replies) {
      const cid = String(r.cardId);
      if (!repliesByCard.has(cid)) repliesByCard.set(cid, []);
      repliesByCard.get(cid).push({
        _id: String(r._id),
        cardId: cid,
        userId: String(r.userId),
        authorName: userMap.get(String(r.userId)) || "Người đọc",
        isOwnReply: String(r.userId) === String(req.userId),
        content: r.content,
        createdAt: r.createdAt,
      });
    }

    const result = pageCards.map((c) => {
      const likes = Array.isArray(c.likes) ? c.likes.map(String) : [];
      const cid = String(c._id);
      return {
        _id: cid,
        userId: String(c.userId),
        authorName: userMap.get(String(c.userId)) || "Người dùng",
        isOwn: String(c.userId) === String(req.userId),
        isFollowingAuthor: followingIds.has(String(c.userId)),
        visibility: c.visibility || (c.shared ? "public" : "private"),
        title: c.title,
        imagined: c.imagined,
        actualFeeling: c.actualFeeling || "",
        strangeLevel: Math.max(0, Math.min(100, Math.round(Number(c.strangeLevel) || 0))),
        topic: c.topic || "Khác",
        afterFeeling: c.afterFeeling || "",
        afterStrangeLevel:
          c.afterStrangeLevel === null || c.afterStrangeLevel === undefined
            ? null
            : Math.max(0, Math.min(100, Math.round(Number(c.afterStrangeLevel) || 0))),
        afterAt: c.afterAt || null,
        sharedAt: c.sharedAt || c.createdAt,
        createdAt: c.createdAt,
        photos: Array.isArray(c.photos) ? c.photos : [],
        likesCount: likes.length,
        likedByMe: likes.includes(String(req.userId)),
        bookmarkedByMe: bookmarkedSet.has(cid),
        replies: repliesByCard.get(cid) || [],
      };
    });

    return res.status(200).json({
      cards: result,
      pagination: { page, limit, total, hasMore },
    });
  } catch (error) {
    console.error("Lỗi getSharedCards:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi tải Thư viện chia sẻ." });
  }
};

export const toggleLikeSharedCard = async (req, res) => {
  try {
    const { id } = req.params;
    const uid = String(req.userId);

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy thẻ chia sẻ." });
      }
      const card = await FeelingCard.findById(id);
      if (!card || !(await canUserAccessCardInLibrary(card, uid))) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy thẻ chia sẻ." });
      }

      const currentLikes = Array.isArray(card.likes)
        ? card.likes.map(String)
        : [];
      const hasLiked = currentLikes.includes(uid);
      card.likes = hasLiked
        ? currentLikes.filter((x) => x !== uid)
        : [...currentLikes, uid];
      await card.save();

      if (!hasLiked) {
        const actor = await findUserByIdAnyMode(uid);
        const actorName = actor?.displayName || "Ai đó";
        await pushNotification({
          userId: card.userId,
          type: "like",
          cardId: card._id,
          actorId: uid,
          actorName,
          cardTitle: card.title,
          message: `${actorName} đã thả tim cho thẻ “${card.title}” của bạn.`,
        });
      }

      return res.status(200).json({
        likesCount: card.likes.length,
        likedByMe: !hasLiked,
      });
    }

    const store = getMemoryStore();
    const card = store.feelingCards.find((c) => String(c._id) === String(id));
    if (!card || !(await canUserAccessCardInLibrary(card, req.userId))) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy thẻ chia sẻ." });
    }

    const currentLikes = Array.isArray(card.likes)
      ? card.likes.map(String)
      : [];
    const hasLiked = currentLikes.includes(uid);
    card.likes = hasLiked
      ? currentLikes.filter((x) => x !== uid)
      : [...currentLikes, uid];
    saveMemoryStore();

    if (!hasLiked) {
      const actor = await findUserByIdAnyMode(uid);
      const actorName = actor?.displayName || "Ai đó";
      await pushNotification({
        userId: card.userId,
        type: "like",
        cardId: card._id,
        actorId: uid,
        actorName,
        cardTitle: card.title,
        message: `${actorName} đã thả tim cho thẻ “${card.title}” của bạn.`,
      });
    }

    return res.status(200).json({
      likesCount: card.likes.length,
      likedByMe: !hasLiked,
    });
  } catch (error) {
    console.error("Lỗi toggleLikeSharedCard:", error);
    return res.status(500).json({ message: "Lỗi hệ thống khi thả tim." });
  }
};

export const addReplyToSharedCard = async (req, res) => {
  try {
    const { id } = req.params;
    const content = String(req.body?.content || "").trim();

    if (!content) {
      return res
        .status(400)
        .json({ message: "Vui lòng viết vài chữ trước khi gửi trả lời." });
    }
    if (content.length > 1000) {
      return res
        .status(400)
        .json({ message: "Câu trả lời tối đa 1000 ký tự." });
    }

    const me = await findUserByIdAnyMode(req.userId);
    const authorName = me?.displayName || me?.name || "Người đọc";

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy thẻ chia sẻ." });
      }
      const card = await FeelingCard.findById(id).lean();
      if (!card || !(await canUserAccessCardInLibrary(card, req.userId))) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy thẻ chia sẻ." });
      }

      const created = await CardReply.create({
        cardId: id,
        userId: req.userId,
        content,
      });

      await pushNotification({
        userId: card.userId,
        type: "reply",
        cardId: card._id,
        actorId: req.userId,
        actorName: authorName,
        cardTitle: card.title,
        message: `${authorName} đã trả lời thẻ “${card.title}”: “${content.slice(
          0,
          60
        )}”`,
      });

      return res.status(201).json({
        reply: {
          _id: String(created._id),
          cardId: String(created.cardId),
          userId: String(created.userId),
          authorName,
          isOwnReply: true,
          content: created.content,
          createdAt: created.createdAt,
        },
      });
    }

    const store = getMemoryStore();
    const card = store.feelingCards.find((c) => String(c._id) === String(id));
    if (!card || !(await canUserAccessCardInLibrary(card, req.userId))) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy thẻ chia sẻ." });
    }

    const newReply = {
      _id: crypto.randomUUID(),
      cardId: String(id),
      userId: String(req.userId),
      content,
      createdAt: new Date().toISOString(),
    };
    store.cardReplies.push(newReply);
    saveMemoryStore();

    await pushNotification({
      userId: card.userId,
      type: "reply",
      cardId: card._id,
      actorId: req.userId,
      actorName: authorName,
      cardTitle: card.title,
      message: `${authorName} đã trả lời thẻ “${card.title}”: “${content.slice(
        0,
        60
      )}”`,
    });

    return res.status(201).json({
      reply: {
        ...newReply,
        authorName,
        isOwnReply: true,
      },
    });
  } catch (error) {
    console.error("Lỗi addReplyToSharedCard:", error);
    return res.status(500).json({ message: "Lỗi hệ thống khi gửi trả lời." });
  }
};

export const toggleFollowAuthor = async (req, res) => {
  try {
    const { targetUserId } = req.params;
    if (String(targetUserId) === String(req.userId)) {
      return res
        .status(400)
        .json({ message: "Bạn không thể tự theo dõi chính mình." });
    }

    const targetExists = await findUserByIdAnyMode(targetUserId);
    if (!targetExists) {
      return res.status(404).json({ message: "Không tìm thấy tác giả." });
    }

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
        return res.status(404).json({ message: "Không tìm thấy tác giả." });
      }
      const existing = await Follow.findOne({
        followerId: req.userId,
        followingId: targetUserId,
      });
      if (existing) {
        await Follow.deleteOne({ _id: existing._id });
        return res.status(200).json({ following: false });
      }
      await Follow.create({ followerId: req.userId, followingId: targetUserId });
      return res.status(200).json({ following: true });
    }

    const store = getMemoryStore();
    if (!Array.isArray(store.follows)) store.follows = [];
    const idx = store.follows.findIndex(
      (f) =>
        String(f.followerId) === String(req.userId) &&
        String(f.followingId) === String(targetUserId)
    );
    if (idx !== -1) {
      store.follows.splice(idx, 1);
      saveMemoryStore();
      return res.status(200).json({ following: false });
    }

    store.follows.push({
      _id: crypto.randomUUID(),
      followerId: String(req.userId),
      followingId: String(targetUserId),
      createdAt: new Date().toISOString(),
    });
    saveMemoryStore();
    return res.status(200).json({ following: true });
  } catch (error) {
    console.error("Lỗi toggleFollowAuthor:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi cập nhật theo dõi." });
  }
};

export const toggleBookmarkSharedCard = async (req, res) => {
  try {
    const { id } = req.params;
    const cid = String(id);

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy thẻ chia sẻ." });
      }
      const card = await FeelingCard.findById(id).lean();
      if (!card || !(await canUserAccessCardInLibrary(card, req.userId))) {
        return res.status(404).json({ message: "Không tìm thấy thẻ chia sẻ." });
      }
      const user = await User.findById(req.userId);
      if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng." });

      const current = (user.bookmarkedCardIds || []).map(String);
      const exists = current.includes(cid);
      if (!exists && current.length >= 500) {
        return res
          .status(400)
          .json({ message: "Bạn chỉ có thể lưu tối đa 500 thẻ để đọc lại." });
      }
      user.bookmarkedCardIds = exists
        ? current.filter((x) => x !== cid)
        : [...current, cid];
      await user.save();

      return res.status(200).json({ bookmarked: !exists });
    }

    const store = getMemoryStore();
    const card = store.feelingCards.find((c) => String(c._id) === cid);
    if (!card || !(await canUserAccessCardInLibrary(card, req.userId))) {
      return res.status(404).json({ message: "Không tìm thấy thẻ chia sẻ." });
    }
    const user = store.users.find((u) => String(u._id) === String(req.userId));
    if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng." });

    const current = (user.bookmarkedCardIds || []).map(String);
    const exists = current.includes(cid);
    if (!exists && current.length >= 500) {
      return res
        .status(400)
        .json({ message: "Bạn chỉ có thể lưu tối đa 500 thẻ để đọc lại." });
    }
    user.bookmarkedCardIds = exists
      ? current.filter((x) => x !== cid)
      : [...current, cid];
    saveMemoryStore();

    return res.status(200).json({ bookmarked: !exists });
  } catch (error) {
    console.error("Lỗi toggleBookmarkSharedCard:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi lưu thẻ vào danh sách đọc lại." });
  }
};
