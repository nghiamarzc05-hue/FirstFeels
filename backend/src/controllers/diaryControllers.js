import crypto from "crypto";
import mongoose from "mongoose";
import DiaryEntry from "../models/DiaryEntry.js";
import { isMongoConnected } from "../config/db.js";
import { getMemoryStore, saveMemoryStore } from "../config/memoryStore.js";
import { isDateStr } from "../lib/dates.js";

const MAX_PHOTOS = 4;
const SAFE_DATA_IMAGE_RE =
  /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_HTTPS_URL_RE = /^https:\/\/\S{1,2040}$/i;

const normalizeDateStr = (input) => {
  if (typeof input === "string" && isDateStr(input.trim())) {
    return input.trim();
  }
  const d = input ? new Date(input) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  const y = valid.getFullYear();
  const m = String(valid.getMonth() + 1).padStart(2, "0");
  const day = String(valid.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const sanitizePhotos = (rawPhotos) => {
  if (!Array.isArray(rawPhotos)) return [];
  return rawPhotos
    .map((p) => (typeof p === "string" ? p.trim() : ""))
    .filter(
      (p) =>
        (SAFE_DATA_IMAGE_RE.test(p) && p.length <= 2_500_000) ||
        (SAFE_HTTPS_URL_RE.test(p) && p.length <= 2048)
    )
    .slice(0, MAX_PHOTOS);
};

const serializeDiary = (entry) => ({
  _id: String(entry._id),
  userId: String(entry.userId),
  date: entry.date,
  title: entry.title || "",
  mood: entry.mood || "",
  content: entry.content,
  photos: Array.isArray(entry.photos) ? entry.photos : [],
  createdAt: entry.createdAt,
  updatedAt: entry.updatedAt,
});

export const getMyDiaryEntries = async (req, res) => {
  try {
    let entries = [];
    if (isMongoConnected()) {
      entries = await DiaryEntry.find({ userId: req.userId })
        .sort({ date: -1, createdAt: -1 })
        .lean();
    } else {
      const { diaryEntries } = getMemoryStore();
      entries = diaryEntries
        .filter((e) => String(e.userId) === String(req.userId))
        .sort((a, b) => b.date.localeCompare(a.date));
    }

    return res.status(200).json({
      entries: entries.map(serializeDiary),
    });
  } catch (error) {
    console.error("Lỗi getMyDiaryEntries:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi tải nhật kí." });
  }
};

// Tạo mới hoặc cập nhật bài nhật ký theo ngày (mỗi ngày tối đa 1 bài / người dùng)
export const upsertDiaryEntry = async (req, res) => {
  try {
    const date = normalizeDateStr(req.body?.date);
    const title = String(req.body?.title || "").trim();
    const mood = String(req.body?.mood || "").trim();
    const content = String(req.body?.content || "").trim();
    const photos = sanitizePhotos(req.body?.photos);

    if (!content) {
      return res
        .status(400)
        .json({ message: "Vui lòng viết vài dòng nội dung nhật kí." });
    }
    if (title.length > 200 || mood.length > 60 || content.length > 10000) {
      return res
        .status(400)
        .json({ message: "Nội dung nhật kí vượt quá giới hạn ký tự cho phép." });
    }

    if (isMongoConnected()) {
      const existing = await DiaryEntry.findOne({ userId: req.userId, date });
      if (existing) {
        existing.title = title;
        existing.mood = mood;
        existing.content = content;
        existing.photos = photos;
        await existing.save();
        return res
          .status(200)
          .json({ entry: serializeDiary(existing), updated: true });
      }
      const created = await DiaryEntry.create({
        userId: req.userId,
        date,
        title,
        mood,
        content,
        photos,
      });
      return res
        .status(201)
        .json({ entry: serializeDiary(created), updated: false });
    }

    const store = getMemoryStore();
    const idx = store.diaryEntries.findIndex(
      (e) =>
        String(e.userId) === String(req.userId) && String(e.date) === date
    );
    const now = new Date().toISOString();

    if (idx !== -1) {
      store.diaryEntries[idx] = {
        ...store.diaryEntries[idx],
        title,
        mood,
        content,
        photos,
        updatedAt: now,
      };
      saveMemoryStore();
      return res.status(200).json({
        entry: serializeDiary(store.diaryEntries[idx]),
        updated: true,
      });
    }

    const newEntry = {
      _id: crypto.randomUUID(),
      userId: String(req.userId),
      date,
      title,
      mood,
      content,
      photos,
      createdAt: now,
      updatedAt: now,
    };
    store.diaryEntries.push(newEntry);
    saveMemoryStore();

    return res
      .status(201)
      .json({ entry: serializeDiary(newEntry), updated: false });
  } catch (error) {
    console.error("Lỗi upsertDiaryEntry:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi lưu bài nhật kí." });
  }
};

export const updateDiaryEntryById = async (req, res) => {
  try {
    const { id } = req.params;
    const content = String(req.body?.content || "").trim();
    const title = String(req.body?.title || "").trim();
    const mood = String(req.body?.mood || "").trim();
    const photos = sanitizePhotos(req.body?.photos);

    if (!content) {
      return res
        .status(400)
        .json({ message: "Nội dung nhật kí không được để trống." });
    }

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy bài nhật kí." });
      }
      const updated = await DiaryEntry.findOneAndUpdate(
        { _id: id, userId: req.userId },
        { title, mood, content, photos },
        { new: true }
      );
      if (!updated) {
        return res.status(404).json({ message: "Không tìm thấy bài nhật kí." });
      }
      return res.status(200).json({ entry: serializeDiary(updated) });
    }

    const store = getMemoryStore();
    const idx = store.diaryEntries.findIndex(
      (e) =>
        String(e._id) === String(id) && String(e.userId) === String(req.userId)
    );
    if (idx === -1) {
      return res.status(404).json({ message: "Không tìm thấy bài nhật kí." });
    }

    store.diaryEntries[idx] = {
      ...store.diaryEntries[idx],
      title,
      mood,
      content,
      photos,
      updatedAt: new Date().toISOString(),
    };
    saveMemoryStore();

    return res
      .status(200)
      .json({ entry: serializeDiary(store.diaryEntries[idx]) });
  } catch (error) {
    console.error("Lỗi updateDiaryEntryById:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi sửa bài nhật kí." });
  }
};

export const deleteDiaryEntry = async (req, res) => {
  try {
    const { id } = req.params;

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy bài nhật kí." });
      }
      const deleted = await DiaryEntry.findOneAndDelete({
        _id: id,
        userId: req.userId,
      });
      if (!deleted) {
        return res.status(404).json({ message: "Không tìm thấy bài nhật kí." });
      }
      return res.status(200).json({ message: "Đã xoá bài nhật kí." });
    }

    const store = getMemoryStore();
    const idx = store.diaryEntries.findIndex(
      (e) =>
        String(e._id) === String(id) && String(e.userId) === String(req.userId)
    );
    if (idx === -1) {
      return res.status(404).json({ message: "Không tìm thấy bài nhật kí." });
    }
    store.diaryEntries.splice(idx, 1);
    saveMemoryStore();

    return res.status(200).json({ message: "Đã xoá bài nhật kí." });
  } catch (error) {
    console.error("Lỗi deleteDiaryEntry:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi xoá bài nhật kí." });
  }
};
