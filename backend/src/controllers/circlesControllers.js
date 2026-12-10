import crypto from "crypto";
import mongoose from "mongoose";
import Circle from "../models/Circle.js";
import FeelingCard from "../models/FeelingCard.js";
import User from "../models/User.js";
import { isMongoConnected } from "../config/db.js";
import { getMemoryStore, saveMemoryStore } from "../config/memoryStore.js";

export const getMyCircles = async (req, res) => {
  try {
    let circles = [];
    if (isMongoConnected()) {
      circles = await Circle.find({ ownerId: req.userId })
        .sort({ createdAt: -1 })
        .lean();
    } else {
      const store = getMemoryStore();
      circles = (store.circles || [])
        .filter((c) => String(c.ownerId) === String(req.userId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    const allMemberIds = Array.from(
      new Set(circles.flatMap((c) => (c.memberIds || []).map(String)))
    );

    const memberMap = new Map();
    if (allMemberIds.length > 0) {
      if (isMongoConnected()) {
        const validIds = allMemberIds.filter((id) =>
          mongoose.Types.ObjectId.isValid(id)
        );
        const users = await User.find({ _id: { $in: validIds } })
          .select("displayName email")
          .lean();
        users.forEach((u) =>
          memberMap.set(String(u._id), {
            _id: String(u._id),
            displayName: u.displayName,
            email: u.email,
          })
        );
      } else {
        const { users } = getMemoryStore();
        users.forEach((u) => {
          if (allMemberIds.includes(String(u._id))) {
            memberMap.set(String(u._id), {
              _id: String(u._id),
              displayName: u.displayName || u.name,
              email: u.email,
            });
          }
        });
      }
    }

    return res.status(200).json({
      circles: circles.map((c) => ({
        _id: String(c._id),
        name: c.name,
        memberIds: (c.memberIds || []).map(String),
        members: (c.memberIds || [])
          .map((id) => memberMap.get(String(id)))
          .filter(Boolean),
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

    const rawEmails = Array.isArray(req.body?.memberEmails)
      ? req.body.memberEmails
      : String(req.body?.memberEmails || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    const emails = rawEmails.map((e) => String(e).trim().toLowerCase());
    const memberIds = [];

    if (emails.length > 0) {
      if (isMongoConnected()) {
        const foundUsers = await User.find({ email: { $in: emails } })
          .select("_id")
          .lean();
        foundUsers.forEach((u) => memberIds.push(String(u._id)));
      } else {
        const { users } = getMemoryStore();
        users.forEach((u) => {
          if (emails.includes(String(u.email).toLowerCase())) {
            memberIds.push(String(u._id));
          }
        });
      }
    }

    const uniqueMemberIds = Array.from(new Set(memberIds)).filter(
      (id) => id !== String(req.userId)
    );

    if (isMongoConnected()) {
      const created = await Circle.create({
        ownerId: req.userId,
        name,
        memberIds: uniqueMemberIds,
      });
      return res.status(201).json({
        circle: {
          _id: String(created._id),
          name: created.name,
          memberIds: created.memberIds,
        },
      });
    }

    const store = getMemoryStore();
    if (!Array.isArray(store.circles)) store.circles = [];
    const newCircle = {
      _id: crypto.randomUUID(),
      ownerId: String(req.userId),
      name,
      memberIds: uniqueMemberIds,
      createdAt: new Date().toISOString(),
    };
    store.circles.unshift(newCircle);
    saveMemoryStore();

    return res.status(201).json({ circle: newCircle });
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
    if (!email) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập email người bạn muốn thêm." });
    }

    let targetUser = null;
    if (isMongoConnected()) {
      targetUser = await User.findOne({ email }).select("_id displayName email").lean();
    } else {
      const { users } = getMemoryStore();
      targetUser = users.find((u) => String(u.email).toLowerCase() === email);
    }

    if (!targetUser) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy tài khoản với email này." });
    }

    const targetId = String(targetUser._id);
    if (targetId === String(req.userId)) {
      return res
        .status(400)
        .json({ message: "Bạn mặc định đã là chủ vòng tròn này." });
    }

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy vòng tròn." });
      }
      const circle = await Circle.findOne({ _id: id, ownerId: req.userId });
      if (!circle) {
        return res.status(404).json({ message: "Không tìm thấy vòng tròn." });
      }
      if (!circle.memberIds.includes(targetId)) {
        circle.memberIds.push(targetId);
        await circle.save();
      }
      return res.status(200).json({
        circle: {
          _id: String(circle._id),
          name: circle.name,
          memberIds: circle.memberIds,
        },
      });
    }

    const store = getMemoryStore();
    const circle = (store.circles || []).find(
      (c) => String(c._id) === String(id) && String(c.ownerId) === String(req.userId)
    );
    if (!circle) {
      return res.status(404).json({ message: "Không tìm thấy vòng tròn." });
    }
    if (!circle.memberIds.includes(targetId)) {
      circle.memberIds.push(targetId);
      saveMemoryStore();
    }

    return res.status(200).json({ circle });
  } catch (error) {
    console.error("Lỗi addMemberToCircle:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi thêm thành viên." });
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
    return res.status(200).json({ message: "Đã xoá vòng tròn." });
  } catch (error) {
    console.error("Lỗi deleteCircle:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi xoá vòng tròn." });
  }
};
