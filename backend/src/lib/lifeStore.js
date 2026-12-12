import crypto from "crypto";
import mongoose from "mongoose";
import { isMongoConnected } from "../config/db.js";
import { getMemoryStore, saveMemoryStore } from "../config/memoryStore.js";
import LifeSetting from "../models/LifeSetting.js";

export const DEFAULT_SETTINGS = {
  proteinGoal: 100,
  foodBudget: 1500,
  defaultWorkoutType: "gym",
  defaultWorkoutMinutes: 40,
};

const pickNumber = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

export const formatSettings = (row) => {
  const r = row || {};
  return {
    proteinGoal: pickNumber(r.proteinGoal, DEFAULT_SETTINGS.proteinGoal),
    foodBudget: pickNumber(r.foodBudget, DEFAULT_SETTINGS.foodBudget),
    defaultWorkoutType:
      String(r.defaultWorkoutType || "").trim() ||
      DEFAULT_SETTINGS.defaultWorkoutType,
    defaultWorkoutMinutes:
      pickNumber(r.defaultWorkoutMinutes, DEFAULT_SETTINGS.defaultWorkoutMinutes) ||
      DEFAULT_SETTINGS.defaultWorkoutMinutes,
  };
};

const memoryRow = (store, key, userId, id) =>
  (store[key] || []).find(
    (row) =>
      String(row._id) === String(id) && String(row.userId) === String(userId)
  );

export const pub = (doc) => {
  const out = { ...doc, _id: String(doc._id), userId: String(doc.userId) };
  for (const key of Object.keys(out)) {
    if (out[key] instanceof Date) out[key] = out[key].toISOString();
  }
  return out;
};

export const listDocs = async (Model, key, userId) => {
  if (isMongoConnected()) {
    const rows = await Model.find({ userId }).lean();
    return rows.map(pub);
  }
  const store = getMemoryStore();
  return (store[key] || [])
    .filter((row) => String(row.userId) === String(userId))
    .map(pub);
};

export const createDoc = async (Model, key, userId, data) => {
  if (isMongoConnected()) {
    const created = await Model.create({ userId, ...data });
    return pub(created.toObject());
  }
  const store = getMemoryStore();
  const now = new Date().toISOString();
  const row = {
    _id: crypto.randomUUID(),
    userId: String(userId),
    ...data,
    createdAt: now,
    updatedAt: now,
  };
  store[key].push(row);
  saveMemoryStore();
  return pub(row);
};

export const getDoc = async (Model, key, userId, id) => {
  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const row = await Model.findOne({ _id: id, userId }).lean();
    return row ? pub(row) : null;
  }
  const store = getMemoryStore();
  const row = memoryRow(store, key, userId, id);
  return row ? pub(row) : null;
};

export const updateDoc = async (Model, key, userId, id, patch) => {  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const row = await Model.findOneAndUpdate({ _id: id, userId }, patch, {
      new: true,
    }).lean();
    return row ? pub(row) : null;
  }
  const store = getMemoryStore();
  const row = memoryRow(store, key, userId, id);
  if (!row) return null;
  Object.assign(row, patch, { updatedAt: new Date().toISOString() });
  saveMemoryStore();
  return pub(row);
};

export const deleteDoc = async (Model, key, userId, id) => {
  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const removed = await Model.findOneAndDelete({ _id: id, userId });
    return Boolean(removed);
  }
  const store = getMemoryStore();
  const idx = (store[key] || []).findIndex(
    (row) =>
      String(row._id) === String(id) && String(row.userId) === String(userId)
  );
  if (idx === -1) return false;
  store[key].splice(idx, 1);
  saveMemoryStore();
  return true;
};

export const getSettings = async (userId) => {
  if (isMongoConnected()) {
    const row = await LifeSetting.findOne({ userId }).lean();
    return formatSettings(row);
  }
  const store = getMemoryStore();
  return formatSettings(
    (store.lifeSettings || []).find(
      (row) => String(row.userId) === String(userId)
    )
  );
};

export const saveSettings = async (userId, patch) => {
  if (isMongoConnected()) {
    const row = await LifeSetting.findOneAndUpdate(
      { userId },
      { $set: { ...patch, userId } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();
    return formatSettings(row);
  }
  const store = getMemoryStore();
  let row = (store.lifeSettings || []).find(
    (item) => String(item.userId) === String(userId)
  );
  const now = new Date().toISOString();
  if (!row) {
    row = {
      _id: crypto.randomUUID(),
      userId: String(userId),
      ...DEFAULT_SETTINGS,
      createdAt: now,
      updatedAt: now,
    };
    store.lifeSettings.push(row);
  }
  Object.assign(row, patch, { updatedAt: now });
  saveMemoryStore();
  return formatSettings(row);
};
