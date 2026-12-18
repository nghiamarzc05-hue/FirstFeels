import crypto from "crypto";
import mongoose from "mongoose";
import Transaction from "../models/Transaction.js";
import RecurringCost from "../models/RecurringCost.js";
import { isMongoConnected } from "../config/db.js";
import { getMemoryStore, saveMemoryStore } from "../config/memoryStore.js";

const normalizeType = (raw) => {
  if (raw === "thu" || raw === "in") return "thu";
  return "chi";
};

const toYearMonth = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
};

const toDateString = (input) => {
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  const d = input ? new Date(input) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  const y = valid.getFullYear();
  const m = String(valid.getMonth() + 1).padStart(2, "0");
  const day = String(valid.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

// Mục Chi tiêu RIÊNG TƯ TUYỆT ĐỐI — chỉ đọc/ghi dữ liệu của chính req.userId
export const getMoneyOverview = async (req, res) => {
  try {
    const requestedMonth = String(req.query.month || "").trim();
    const month = /^\d{4}-\d{2}$/.test(requestedMonth)
      ? requestedMonth
      : toYearMonth();

    let allTransactions = [];
    let recurringCosts = [];

    if (isMongoConnected()) {
      [allTransactions, recurringCosts] = await Promise.all([
        Transaction.find({ userId: req.userId })
          .sort({ date: -1, createdAt: -1 })
          .lean(),
        RecurringCost.find({ userId: req.userId })
          .sort({ dayOfMonth: 1, createdAt: 1 })
          .lean(),
      ]);
    } else {
      const store = getMemoryStore();
      allTransactions = store.transactions
        .filter((t) => String(t.userId) === String(req.userId))
        .sort((a, b) => {
          if (b.date !== a.date) return b.date.localeCompare(a.date);
          return new Date(b.createdAt) - new Date(a.createdAt);
        });
      recurringCosts = store.recurringCosts
        .filter((r) => String(r.userId) === String(req.userId))
        .sort((a, b) => a.dayOfMonth - b.dayOfMonth);
    }

    const monthTransactions = allTransactions.filter((t) =>
      String(t.date || "").startsWith(month)
    );

    let totalIncome = 0;
    let totalExpense = 0;
    const catMap = new Map();

    // Tính khoản cố định lặp lại hằng tháng vào tổng kết tháng
    for (const rc of recurringCosts) {
      const amt = Math.round(Number(rc.amount) || 0);
      if (rc.type === "thu") {
        totalIncome += amt;
      } else {
        totalExpense += amt;
        const cat = rc.category || "Nhà ở";
        catMap.set(cat, (catMap.get(cat) || 0) + amt);
      }
    }

    // Cộng các giao dịch phát sinh trong tháng
    for (const tx of monthTransactions) {
      const amt = Math.round(Number(tx.amount) || 0);
      if (tx.type === "thu") {
        totalIncome += amt;
      } else {
        totalExpense += amt;
        const cat = tx.category || "Khác";
        catMap.set(cat, (catMap.get(cat) || 0) + amt);
      }
    }

    const categoryBreakdown = Array.from(catMap.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    return res.status(200).json({
      month,
      summary: {
        totalIncome,
        totalExpense,
        balance: totalIncome - totalExpense,
      },
      categoryBreakdown,
      recurringCosts: recurringCosts.map((r) => ({
        _id: String(r._id),
        name: r.name,
        amount: r.amount,
        type: r.type,
        dayOfMonth: r.dayOfMonth,
        category: r.category,
        note: r.note || "",
      })),
      transactions: monthTransactions.map((t) => ({
        _id: String(t._id),
        type: t.type,
        amount: t.amount,
        category: t.category,
        date: t.date,
        note: t.note,
        createdAt: t.createdAt,
      })),
    });
  } catch (error) {
    console.error("Lỗi getMoneyOverview:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi tải dữ liệu chi tiêu." });
  }
};

export const createTransaction = async (req, res) => {
  try {
    const note = String(req.body?.note ?? req.body?.name ?? "").trim();
    const amount = Math.round(Number(req.body?.amount));
    const type = normalizeType(req.body?.type);
    const category =
      String(req.body?.category || "").trim() ||
      (type === "thu" ? "Thu nhập" : "Khác");
    const date = toDateString(req.body?.date);

    if (!note) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập nội dung giao dịch." });
    }
    if (note.length > 300 || category.length > 80) {
      return res
        .status(400)
        .json({ message: "Nội dung hoặc danh mục giao dịch quá dài." });
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000_000) {
      return res
        .status(400)
        .json({ message: "Số tiền (¥) phải nằm trong khoảng hợp lệ." });
    }

    if (isMongoConnected()) {
      const created = await Transaction.create({
        userId: req.userId,
        type,
        amount,
        category,
        date,
        note,
      });
      return res.status(201).json({
        transaction: {
          _id: String(created._id),
          type: created.type,
          amount: created.amount,
          category: created.category,
          date: created.date,
          note: created.note,
          createdAt: created.createdAt,
        },
      });
    }

    const store = getMemoryStore();
    const now = new Date().toISOString();
    const newTx = {
      _id: crypto.randomUUID(),
      userId: String(req.userId),
      type,
      amount,
      category,
      date,
      note,
      createdAt: now,
      updatedAt: now,
    };
    store.transactions.unshift(newTx);
    saveMemoryStore();

    return res.status(201).json({ transaction: newTx });
  } catch (error) {
    console.error("Lỗi createTransaction:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi thêm giao dịch." });
  }
};

export const deleteTransaction = async (req, res) => {
  try {
    const { id } = req.params;

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ message: "Không tìm thấy giao dịch." });
      }
      const deleted = await Transaction.findOneAndDelete({
        _id: id,
        userId: req.userId,
      });
      if (!deleted) {
        return res.status(404).json({ message: "Không tìm thấy giao dịch." });
      }
      return res.status(200).json({ message: "Đã xoá giao dịch." });
    }

    const store = getMemoryStore();
    const idx = store.transactions.findIndex(
      (t) => String(t._id) === String(id) && String(t.userId) === String(req.userId)
    );
    if (idx === -1) {
      return res.status(404).json({ message: "Không tìm thấy giao dịch." });
    }
    store.transactions.splice(idx, 1);
    saveMemoryStore();

    return res.status(200).json({ message: "Đã xoá giao dịch." });
  } catch (error) {
    console.error("Lỗi deleteTransaction:", error);
    return res.status(500).json({ message: "Lỗi hệ thống khi xoá giao dịch." });
  }
};

export const createRecurringCost = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const amount = Math.round(Number(req.body?.amount));
    const type = normalizeType(req.body?.type || "chi");
    const dayOfMonth = Math.max(
      1,
      Math.min(31, Math.round(Number(req.body?.dayOfMonth) || 1))
    );
    const category =
      String(req.body?.category || "").trim() ||
      (type === "thu" ? "Thu nhập" : "Nhà ở");
    const note = String(req.body?.note || "").trim();

    if (!name) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập tên khoản cố định." });
    }
    if (name.length > 120 || note.length > 300 || category.length > 80) {
      return res
        .status(400)
        .json({ message: "Tên hoặc ghi chú khoản cố định quá dài." });
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000_000) {
      return res
        .status(400)
        .json({ message: "Số tiền (¥) phải nằm trong khoảng hợp lệ." });
    }

    if (isMongoConnected()) {
      const created = await RecurringCost.create({
        userId: req.userId,
        name,
        amount,
        type,
        dayOfMonth,
        category,
        note,
      });
      return res.status(201).json({
        recurringCost: {
          _id: String(created._id),
          name: created.name,
          amount: created.amount,
          type: created.type,
          dayOfMonth: created.dayOfMonth,
          category: created.category,
          note: created.note,
        },
      });
    }

    const store = getMemoryStore();
    const now = new Date().toISOString();
    const newRc = {
      _id: crypto.randomUUID(),
      userId: String(req.userId),
      name,
      amount,
      type,
      dayOfMonth,
      category,
      note,
      createdAt: now,
      updatedAt: now,
    };
    store.recurringCosts.push(newRc);
    saveMemoryStore();

    return res.status(201).json({ recurringCost: newRc });
  } catch (error) {
    console.error("Lỗi createRecurringCost:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi thêm khoản cố định." });
  }
};

export const deleteRecurringCost = async (req, res) => {
  try {
    const { id } = req.params;

    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy khoản cố định." });
      }
      const deleted = await RecurringCost.findOneAndDelete({
        _id: id,
        userId: req.userId,
      });
      if (!deleted) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy khoản cố định." });
      }
      return res.status(200).json({ message: "Đã xoá khoản cố định." });
    }

    const store = getMemoryStore();
    const idx = store.recurringCosts.findIndex(
      (r) => String(r._id) === String(id) && String(r.userId) === String(req.userId)
    );
    if (idx === -1) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy khoản cố định." });
    }
    store.recurringCosts.splice(idx, 1);
    saveMemoryStore();

    return res.status(200).json({ message: "Đã xoá khoản cố định." });
  } catch (error) {
    console.error("Lỗi deleteRecurringCost:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi xoá khoản cố định." });
  }
};
