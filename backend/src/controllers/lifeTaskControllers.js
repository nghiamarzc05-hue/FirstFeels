import TaskItem from "../models/TaskItem.js";
import {
  listDocs,
  getDoc,
  createDoc,
  updateDoc,
  deleteDoc,
} from "../lib/lifeStore.js";
import { scoreTask, compareTasksByPriority } from "../lib/priority.js";
import {
  isDateTimeStr,
  todayFromReq,
  startOfWeek,
  weekDays,
} from "../lib/dates.js";
import { text, oneOf, has, int } from "../lib/validators.js";

const FILTERS = ["today", "week", "all"];

const isOverdue = (task) =>
  !task.done && Boolean(task.dueAt) && new Date(task.dueAt).getTime() < Date.now();

const SCORE_FIELDS = ["impact", "urgency", "fit"];
const SCORE_LABEL = "Điểm chấm phải là số nguyên từ 1 đến 5.";

const formatTask = (task) => ({
  _id: task._id,
  title: task.title,
  dueAt: task.dueAt || "",
  note: task.note || "",
  done: Boolean(task.done),
  doneAt: task.doneAt || null,
  overdue: isOverdue(task),
  impact: task.impact ?? null,
  urgency: task.urgency ?? null,
  fit: task.fit ?? null,
  score: typeof task.score === "number" ? task.score : null,
  createdAt: task.createdAt,
});


const inFilter = (task, filter, today, weekStart, weekEnd) => {
  if (filter === "all") return true;
  if (!task.dueAt) return true;
  const day = task.dueAt.slice(0, 10);
  if (filter === "today") return day === today;
  return day >= weekStart && day <= weekEnd;
};

export const getMyTasks = async (req, res) => {
  try {
    const filter = oneOf(req.query?.filter, FILTERS) || "today";
    const today = todayFromReq(req);
    const weekStart = startOfWeek(today);
    const weekEnd = weekDays(weekStart)[6];

    const rows = await listDocs(TaskItem, "tasks", req.userId);
    const matched = rows.filter(
      (task) =>
        inFilter(task, filter, today, weekStart, weekEnd) ||
        (filter !== "all" && isOverdue(task))
    );
    const open = matched
      .filter((t) => !t.done)
      .map(formatTask)
      .sort(compareTasksByPriority);
    const done = matched
      .filter((t) => t.done)
      .sort((a, b) => String(b.doneAt || b.createdAt).localeCompare(String(a.doneAt || a.createdAt)))
      .slice(0, 30)
      .map(formatTask);

    return res.status(200).json({
      filter,
      today,
      weekStart,
      weekEnd,
      counts: {
        open: rows.filter((t) => !t.done).length,
        overdue: rows.filter(isOverdue).length,
      },
      open,
      done,
    });
  } catch (error) {
    console.error("[life] Lỗi getMyTasks:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi tải danh sách việc làm." });
  }
};

export const getOpenTaskCount = async (req, res) => {
  try {
    const rows = await listDocs(TaskItem, "tasks", req.userId);
    return res.status(200).json({ open: rows.filter((t) => !t.done).length });
  } catch (error) {
    console.error("[life] Lỗi getOpenTaskCount:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi đếm việc chưa xong." });
  }
};

const buildTask = (body, isPatch) => {
  const value = {};
  if (!isPatch || has(body, "title")) {
    const title = text(body.title, 160);
    if (!title) return { error: "Vui lòng nhập tên việc cần làm." };
    value.title = title;
  }
  if (!isPatch || has(body, "dueAt")) {
    const raw = String(body.dueAt ?? "").trim();
    if (raw && !isDateTimeStr(raw)) {
      return { error: "Hạn làm việc không đúng định dạng ngày giờ." };
    }
    value.dueAt = raw;
  }
  if (!isPatch || has(body, "note")) {
    const note = text(body.note, 500);
    if (note === null) return { error: "Ghi chú quá dài (tối đa 500 ký tự)." };
    value.note = note;
  }
  if (isPatch && has(body, "done")) {
    value.done = Boolean(body.done);
    value.doneAt = value.done ? new Date() : null;
  }
  for (const field of SCORE_FIELDS) {
    if (!has(body, field)) continue;
    const raw = body[field];
    if (raw === null || raw === "") {
      value[field] = null;
      continue;
    }
    const score = int(raw, 1, 5);
    if (score === null) return { error: SCORE_LABEL };
    value[field] = score;
  }
  return { value };
};

const withScore = (value, current = {}) => {
  const pick = (field) =>
    Object.prototype.hasOwnProperty.call(value, field)
      ? value[field]
      : current[field] ?? null;
  const fields = {
    impact: pick("impact"),
    urgency: pick("urgency"),
    fit: pick("fit"),
  };
  return { ...fields, score: scoreTask(fields) };
};

export const createTask = async (req, res) => {
  try {
    const parsed = buildTask(req.body || {}, false);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    const doc = await createDoc(TaskItem, "tasks", req.userId, {
      ...parsed.value,
      ...withScore(parsed.value),
      done: false,
      doneAt: null,
    });
    return res.status(201).json({ task: formatTask(doc) });
  } catch (error) {
    console.error("[life] Lỗi createTask:", error);
    return res.status(500).json({ message: "Lỗi hệ thống khi thêm việc." });
  }
};

export const updateTask = async (req, res) => {
  try {
    const parsed = buildTask(req.body || {}, true);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    if (Object.keys(parsed.value).length === 0) {
      return res.status(400).json({ message: "Không có thay đổi nào để lưu." });
    }
    const current = await getDoc(TaskItem, "tasks", req.userId, req.params.id);
    if (!current) {
      return res.status(404).json({ message: "Không tìm thấy việc cần làm." });
    }
    const doc = await updateDoc(TaskItem, "tasks", req.userId, req.params.id, {
      ...parsed.value,
      ...withScore(parsed.value, current),
    });
    if (!doc) {
      return res.status(404).json({ message: "Không tìm thấy việc cần làm." });
    }
    return res.status(200).json({ task: formatTask(doc) });
  } catch (error) {
    console.error("[life] Lỗi updateTask:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi cập nhật việc làm." });
  }
};

export const deleteTask = async (req, res) => {
  try {
    const ok = await deleteDoc(TaskItem, "tasks", req.userId, req.params.id);
    if (!ok) {
      return res.status(404).json({ message: "Không tìm thấy việc cần làm." });
    }
    return res.status(200).json({ message: "Đã xoá việc." });
  } catch (error) {
    console.error("[life] Lỗi deleteTask:", error);
    return res.status(500).json({ message: "Lỗi hệ thống khi xoá việc." });
  }
};
