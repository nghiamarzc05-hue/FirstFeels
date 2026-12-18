import crypto from "crypto";
import mongoose from "mongoose";
import Circle from "../models/Circle.js";
import FeelingCard from "../models/FeelingCard.js";
import User from "../models/User.js";
import { isMongoConnected } from "../config/db.js";
import { getMemoryStore, saveMemoryStore } from "../config/memoryStore.js";
import { findUserByIdAnyMode } from "./authControllers.js";
import {
  pushNotification,
  removeCircleInviteNotifications,
} from "./notificationsControllers.js";

const buildMemberDisplayMap = async (userIds) => {
  const uniqueIds = Array.from(new Set(userIds.map(String).filter(Boolean)));
  const map = new Map();
  if (uniqueIds.length === 0) return map;

  if (isMongoConnected()) {
    const validIds = uniqueIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length > 0) {
      const users = await User.find({ _id: { $in: validIds } })
        .select("displayName")
        .lean();
      users.forEach((u) => {
        map.set(String(u._id), {
          _id: String(u._id),
          displayName: u.displayName || "Người dùng",
        });
      });
    }
    return map;
  }

  const { users } = getMemoryStore();
  users.forEach((u) => {
    if (uniqueIds.includes(String(u._id))) {
      map.set(String(u._id), {
        _id: String(u._id),
        displayName: u.displayName || u.name || "Người dùng",
      });
    }
  });
  return map;
};

export const getMyCircles = async (req, res) => {
  try {
    const uid = String(req.userId);
    let circles = [];
    let pendingCircles = [];
    let joinedCircles = [];

    if (isMongoConnected()) {
      [circles, pendingCircles, joinedCircles] = await Promise.all([
        Circle.find({ ownerId: req.userId }).sort({ createdAt: -1 }).lean(),
        Circle.find({ pendingMemberIds: uid }).sort({ createdAt: -1 }).lean(),
        Circle.find({ memberIds: uid }).sort({ createdAt: -1 }).lean(),
      ]);
    } else {
      const store = getMemoryStore();
      circles = (store.circles || [])
        .filter((c) => String(c.ownerId) === uid)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      pendingCircles = (store.circles || [])
        .filter(
          (c) =>
            Array.isArray(c.pendingMemberIds) &&
            c.pendingMemberIds.map(String).includes(uid)
        )
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      joinedCircles = (store.circles || [])
        .filter(
          (c) =>
            Array.isArray(c.memberIds) && c.memberIds.map(String).includes(uid)
        )
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    const allIdsToResolve = [
      ...circles.flatMap((c) => (c.memberIds || []).map(String)),
      ...pendingCircles.map((c) => String(c.ownerId)),
      ...joinedCircles.map((c) => String(c.ownerId)),
    ];
    const displayMap = await buildMemberDisplayMap(allIdsToResolve);

    return res.status(200).json({
      circles: circles.map((c) => ({
        _id: String(c._id),
        name: c.name,
        memberIds: (c.memberIds || []).map(String),
        members: (c.memberIds || [])
          .map((id) => displayMap.get(String(id)))
          .filter(Boolean),
      })),
      invites: pendingCircles.map((c) => ({
        _id: String(c._id),
        name: c.name,
        ownerName: displayMap.get(String(c.ownerId))?.displayName || "Người dùng",
      })),
      joinedCircles: joinedCircles.map((c) => ({
        _id: String(c._id),
        name: c.name,
        ownerName: displayMap.get(String(c.ownerId))?.displayName || "Người dùng",
        memberCount: (c.memberIds || []).length,
      })),
    });
  } catch (error) {
    console.error("Lỗi getMyCircles:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi tải vòng tròn riêng tư." });
  }
};

export const createCircle = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    if (!name) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập tên vòng tròn (ví dụ: Bạn thân)." });
    }
    if (name.length > 80) {
      return res
        .status(400)
        .json({ message: "Tên vòng tròn tối đa 80 ký tự." });
    }

    const rawEmails = Array.isArray(req.body?.memberEmails)
      ? req.body.memberEmails
      : String(req.body?.memberEmails || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    if (rawEmails.length > 20) {
      return res
        .status(400)
        .json({ message: "Mỗi lần chỉ có thể mời tối đa 20 email." });
    }

    const emails = Array.from(
      new Set(rawEmails.map((e) => String(e).trim().toLowerCase()).filter(Boolean))
    );
    const invitedIds = [];

    if (emails.length > 0) {
      if (isMongoConnected()) {
        const foundUsers = await User.find({ email: { $in: emails } })
          .select("_id")
          .lean();
        foundUsers.forEach((u) => invitedIds.push(String(u._id)));
      } else {
        const { users } = getMemoryStore();
        users.forEach((u) => {
          if (emails.includes(String(u.email).toLowerCase())) {
            invitedIds.push(String(u._id));
          }
        });
      }
    }

    const uniquePendingIds = Array.from(new Set(invitedIds)).filter(
      (id) => id !== String(req.userId)
    );

    const actor = await findUserByIdAnyMode(req.userId);
    const actorName = actor?.displayName || actor?.name || "Một người bạn";

    let createdId = "";
    let createdName = name;

    if (isMongoConnected()) {
      const existingCount = await Circle.countDocuments({ ownerId: req.userId });
      if (existingCount >= 20) {
        return res
          .status(400)
          .json({ message: "Bạn chỉ có thể tạo tối đa 20 vòng tròn riêng tư." });
      }
      const created = await Circle.create({
        ownerId: req.userId,
        name,
        memberIds: [],
        pendingMemberIds: uniquePendingIds,
      });
      createdId = String(created._id);
      createdName = created.name;
    } else {
      const store = getMemoryStore();
      if (!Array.isArray(store.circles)) store.circles = [];
      const existingCount = store.circles.filter(
        (c) => String(c.ownerId) === String(req.userId)
      ).length;
      if (existingCount >= 20) {
        return res
          .status(400)
          .json({ message: "Bạn chỉ có thể tạo tối đa 20 vòng tròn riêng tư." });
      }
      const newCircle = {
        _id: crypto.randomUUID(),
        ownerId: String(req.userId),
        name,
        memberIds: [],
        pendingMemberIds: uniquePendingIds,
        createdAt: new Date().toISOString(),
      };
      store.circles.unshift(newCircle);
      saveMemoryStore();
      createdId = String(newCircle._id);
      createdName = newCircle.name;
    }

    await Promise.all(
      uniquePendingIds.map((targetId) =>
        pushNotification({
          userId: targetId,
          type: "circle_invite",
          cardId: createdId,
          actorId: String(req.userId),
          actorName,
          cardTitle: createdName,
          message: `${actorName} đã mời bạn tham gia vòng tròn riêng tư “${createdName}”.`,
        })
      )
    );

    return res.status(201).json({
      message:
        "Đã tạo vòng tròn. Nếu email hợp lệ có tài khoản FirstFeels, lời mời tham gia đã được gửi.",
      circle: {
        _id: createdId,
        name: createdName,
        memberIds: [],
      },
    });
  } catch (error) {
    console.error("Lỗi createCircle:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi tạo vòng tròn riêng tư." });
  }
};

export const addMemberToCircle = async (req, res) => {
  try {
    const { id } = req.params;
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập email hợp lệ của người bạn muốn mời." });
    }

    let circle = null;
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy vòng tròn." });
      }
      circle = await Circle.findOne({ _id: id, ownerId: req.userId });
    } else {
      const store = getMemoryStore();
      circle = (store.circles || []).find(
        (c) => String(c._id) === String(id) && String(c.ownerId) === String(req.userId)
      );
    }

    if (!circle) {
      return res.status(404).json({ message: "Không tìm thấy vòng tròn." });
    }

    let targetUser = null;
    if (isMongoConnected()) {
      targetUser = await User.findOne({ email }).select("_id").lean();
    } else {
      const { users } = getMemoryStore();
      targetUser = users.find((u) => String(u.email).toLowerCase() === email);
    }

    if (targetUser) {
      const targetId = String(targetUser._id);
      const isOwner = targetId === String(req.userId);
      const alreadyMember = (circle.memberIds || []).map(String).includes(targetId);
      const pendingList = Array.isArray(circle.pendingMemberIds)
        ? circle.pendingMemberIds.map(String)
        : [];
      const alreadyPending = pendingList.includes(targetId);

      if (!isOwner && !alreadyMember && !alreadyPending) {
        if (!Array.isArray(circle.pendingMemberIds)) circle.pendingMemberIds = [];
        circle.pendingMemberIds.push(targetId);
        if (isMongoConnected()) {
          await circle.save();
        } else {
          saveMemoryStore();
        }

        const actor = await findUserByIdAnyMode(req.userId);
        const actorName = actor?.displayName || actor?.name || "Một người bạn";
        await pushNotification({
          userId: targetId,
          type: "circle_invite",
          cardId: String(circle._id),
          actorId: String(req.userId),
          actorName,
          cardTitle: circle.name,
          message: `${actorName} đã mời bạn tham gia vòng tròn riêng tư “${circle.name}”.`,
        });
      }
    }

    // Luôn trả về phản hồi trung tính để không làm lộ email nào đã đăng ký
    return res.status(200).json({
      message: "Nếu tài khoản tồn tại, lời mời tham gia vòng tròn đã được gửi.",
      circle: {
        _id: String(circle._id),
        name: circle.name,
        memberIds: (circle.memberIds || []).map(String),
      },
    });
  } catch (error) {
    console.error("Lỗi addMemberToCircle:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi gửi lời mời tham gia vòng tròn." });
  }
};

export const acceptCircleInvite = async (req, res) => {
  try {
    const { id } = req.params;
    const uid = String(req.userId);

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy lời mời tham gia vòng tròn." });
      }
      const circle = await Circle.findOne({ _id: id, pendingMemberIds: uid });
      if (!circle) {
        return res.status(404).json({ message: "Không tìm thấy lời mời tham gia vòng tròn." });
      }
      circle.pendingMemberIds = (circle.pendingMemberIds || [])
        .map(String)
        .filter((pid) => pid !== uid);
      if (!(circle.memberIds || []).map(String).includes(uid)) {
        circle.memberIds.push(uid);
      }
      await circle.save();
      await removeCircleInviteNotifications({ circleId: id, userId: uid });
      return res.status(200).json({
        message: "Đã tham gia vòng tròn riêng tư.",
        circle: { _id: String(circle._id), name: circle.name },
      });
    }

    const store = getMemoryStore();
    const circle = (store.circles || []).find(
      (c) =>
        String(c._id) === String(id) &&
        Array.isArray(c.pendingMemberIds) &&
        c.pendingMemberIds.map(String).includes(uid)
    );
    if (!circle) {
      return res.status(404).json({ message: "Không tìm thấy lời mời tham gia vòng tròn." });
    }
    circle.pendingMemberIds = circle.pendingMemberIds
      .map(String)
      .filter((pid) => pid !== uid);
    if (!Array.isArray(circle.memberIds)) circle.memberIds = [];
    if (!circle.memberIds.map(String).includes(uid)) {
      circle.memberIds.push(uid);
    }
    saveMemoryStore();
    await removeCircleInviteNotifications({ circleId: id, userId: uid });
    return res.status(200).json({
      message: "Đã tham gia vòng tròn riêng tư.",
      circle: { _id: String(circle._id), name: circle.name },
    });
  } catch (error) {
    console.error("Lỗi acceptCircleInvite:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi chấp nhận lời mời vòng tròn." });
  }
};

export const declineCircleInvite = async (req, res) => {
  try {
    const { id } = req.params;
    const uid = String(req.userId);

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy lời mời tham gia vòng tròn." });
      }
      const circle = await Circle.findOne({ _id: id, pendingMemberIds: uid });
      if (!circle) {
        return res.status(404).json({ message: "Không tìm thấy lời mời tham gia vòng tròn." });
      }
      circle.pendingMemberIds = (circle.pendingMemberIds || [])
        .map(String)
        .filter((pid) => pid !== uid);
      await circle.save();
      await removeCircleInviteNotifications({ circleId: id, userId: uid });
      return res.status(200).json({ message: "Đã từ chối lời mời tham gia vòng tròn." });
    }

    const store = getMemoryStore();
    const circle = (store.circles || []).find(
      (c) =>
        String(c._id) === String(id) &&
        Array.isArray(c.pendingMemberIds) &&
        c.pendingMemberIds.map(String).includes(uid)
    );
    if (!circle) {
      return res.status(404).json({ message: "Không tìm thấy lời mời tham gia vòng tròn." });
    }
    circle.pendingMemberIds = circle.pendingMemberIds
      .map(String)
      .filter((pid) => pid !== uid);
    saveMemoryStore();
    await removeCircleInviteNotifications({ circleId: id, userId: uid });
    return res.status(200).json({ message: "Đã từ chối lời mời tham gia vòng tròn." });
  } catch (error) {
    console.error("Lỗi declineCircleInvite:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi từ chối lời mời vòng tròn." });
  }
};

export const leaveCircle = async (req, res) => {
  try {
    const { id } = req.params;
    const uid = String(req.userId);

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy vòng tròn." });
      }
      const circle = await Circle.findOneAndUpdate(
        { _id: id, memberIds: uid },
        { $pull: { memberIds: uid } },
        { new: true }
      );
      if (!circle) {
        return res.status(404).json({ message: "Không tìm thấy vòng tròn." });
      }
      await removeCircleInviteNotifications({ circleId: id, userId: uid });
      return res.status(200).json({ message: "Đã rời khỏi vòng tròn." });
    }

    const store = getMemoryStore();
    const circle = (store.circles || []).find(
      (c) =>
        String(c._id) === String(id) &&
        Array.isArray(c.memberIds) &&
        c.memberIds.map(String).includes(uid)
    );
    if (!circle) {
      return res.status(404).json({ message: "Không tìm thấy vòng tròn." });
    }
    circle.memberIds = circle.memberIds.map(String).filter((mid) => mid !== uid);
    saveMemoryStore();
    await removeCircleInviteNotifications({ circleId: id, userId: uid });
    return res.status(200).json({ message: "Đã rời khỏi vòng tròn." });
  } catch (error) {
    console.error("Lỗi leaveCircle:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi rời vòng tròn." });
  }
};

export const removeMemberFromCircle = async (req, res) => {
  try {
    const { id } = req.params;
    const targetMemberId = String(req.params.memberId || "").trim();
    if (!targetMemberId) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy thành viên trong vòng tròn." });
    }

    let circle = null;
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy vòng tròn." });
      }
      circle = await Circle.findOne({ _id: id, ownerId: req.userId });
    } else {
      const store = getMemoryStore();
      circle = (store.circles || []).find(
        (c) =>
          String(c._id) === String(id) &&
          String(c.ownerId) === String(req.userId)
      );
    }

    if (!circle) {
      return res.status(404).json({ message: "Không tìm thấy vòng tròn." });
    }

    const activeIds = (circle.memberIds || []).map(String);
    const pendingIds = (circle.pendingMemberIds || []).map(String);
    if (
      !activeIds.includes(targetMemberId) &&
      !pendingIds.includes(targetMemberId)
    ) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy thành viên trong vòng tròn." });
    }

    circle.memberIds = activeIds.filter((mid) => mid !== targetMemberId);
    circle.pendingMemberIds = pendingIds.filter((pid) => pid !== targetMemberId);
    if (isMongoConnected()) {
      await circle.save();
    } else {
      saveMemoryStore();
    }

    await removeCircleInviteNotifications({
      circleId: id,
      userId: targetMemberId,
    });

    return res.status(200).json({
      message: "Đã gỡ thành viên khỏi vòng tròn.",
      circle: {
        _id: String(circle._id),
        name: circle.name,
        memberIds: (circle.memberIds || []).map(String),
      },
    });
  } catch (error) {
    console.error("Lỗi removeMemberFromCircle:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi gỡ thành viên khỏi vòng tròn." });
  }
};

export const deleteCircle = async (req, res) => {
  try {
    const { id } = req.params;
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy vòng tròn." });
      }
      const deleted = await Circle.findOneAndDelete({
        _id: id,
        ownerId: req.userId,
      });
      if (!deleted) {
        return res.status(404).json({ message: "Không tìm thấy vòng tròn." });
      }
      await FeelingCard.updateMany(
        { userId: req.userId, circleIds: String(id) },
        { $pull: { circleIds: String(id) } }
      );
      await removeCircleInviteNotifications({ circleId: id });
      return res.status(200).json({ message: "Đã xoá vòng tròn." });
    }

    const store = getMemoryStore();
    const idx = (store.circles || []).findIndex(
      (c) => String(c._id) === String(id) && String(c.ownerId) === String(req.userId)
    );
    if (idx === -1) {
      return res.status(404).json({ message: "Không tìm thấy vòng tròn." });
    }
    store.circles.splice(idx, 1);
    (store.feelingCards || []).forEach((card) => {
      if (
        String(card.userId) === String(req.userId) &&
        Array.isArray(card.circleIds)
      ) {
        card.circleIds = card.circleIds.filter((cid) => String(cid) !== String(id));
      }
    });
    saveMemoryStore();
    await removeCircleInviteNotifications({ circleId: id });
    return res.status(200).json({ message: "Đã xoá vòng tròn." });
  } catch (error) {
    console.error("Lỗi deleteCircle:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi xoá vòng tròn." });
  }
};
