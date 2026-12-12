import Workout from "../models/Workout.js";
import SleepLog from "../models/SleepLog.js";
import WeightLog from "../models/WeightLog.js";
import {
  listDocs,
  createDoc,
  updateDoc,
  deleteDoc,
  getSettings,
} from "../lib/lifeStore.js";
import {
  isDateStr,
  toDateStr,
  startOfWeek,
  weekDays,
  WEEKDAY_LABELS,
} from "../lib/dates.js";
import { text, num, int, has, round1 } from "../lib/validators.js";

const sortByDateDesc = (a, b) => {
  if (a.date !== b.date) return b.date.localeCompare(a.date);
  return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
};

const pickDate = (body, required, isPatch) => {
  if (isPatch && !has(body, "date") && !required) return { skip: true };
  const date = String(body?.date || "").trim();
  if (!isDateStr(date)) return { error: "Ngày không đúng định dạng YYYY-MM-DD." };
  return { value: date };
};

const makeCrud = ({ Model, key, singular, noun, build }) => {
  const create = async (req, res) => {
    try {
      const parsed = build(req.body || {}, false);
      if (parsed.error) return res.status(400).json({ message: parsed.error });
      const doc = await createDoc(Model, key, req.userId, parsed.value);
      return res.status(201).json({ [singular]: doc });
    } catch (error) {
      console.error(`[life] Lỗi tạo ${key}:`, error);
      return res
        .status(500)
        .json({ message: `Lỗi hệ thống khi lưu ${noun}.` });
    }
  };

  const update = async (req, res) => {
    try {
      const parsed = build(req.body || {}, true);
      if (parsed.error) return res.status(400).json({ message: parsed.error });
      if (Object.keys(parsed.value).length === 0) {
        return res.status(400).json({ message: "Không có thay đổi nào để lưu." });
      }
      const doc = await updateDoc(
        Model,
        key,
        req.userId,
        req.params.id,
        parsed.value
      );
      if (!doc) {
        return res.status(404).json({ message: `Không tìm thấy ${noun}.` });
      }
      return res.status(200).json({ [singular]: doc });
    } catch (error) {
      console.error(`[life] Lỗi cập nhật ${key}:`, error);
      return res
        .status(500)
        .json({ message: `Lỗi hệ thống khi cập nhật ${noun}.` });
    }
  };

  const remove = async (req, res) => {
    try {
      const ok = await deleteDoc(Model, key, req.userId, req.params.id);
      if (!ok) {
        return res.status(404).json({ message: `Không tìm thấy ${noun}.` });
      }
      return res.status(200).json({ message: `Đã xoá ${noun}.` });
    } catch (error) {
      console.error(`[life] Lỗi xoá ${key}:`, error);
      return res.status(500).json({ message: `Lỗi hệ thống khi xoá ${noun}.` });
    }
  };

  return { create, update, remove };
};

const buildWorkout = (body, isPatch) => {
  const value = {};
  if (!isPatch || has(body, "type")) {
    const type = text(body.type, 40);
    if (!type) return { error: "Vui lòng chọn hoặc nhập loại thể thao." };
    value.type = type;
  }
  if (!isPatch || has(body, "date")) {
    const date = pickDate(body, false, false);
    if (date.error) return date;
    value.date = date.value;
  }
  if (!isPatch || has(body, "minutes")) {
    const minutes = int(body.minutes, 1, 600);
    if (minutes === null) {
      return { error: "Thời lượng (phút) phải là số nguyên từ 1 đến 600." };
    }
    value.minutes = minutes;
  }
  if (!isPatch || has(body, "note")) {
    const note = text(body.note, 300);
    if (note === null) {
      return { error: "Ghi chú quá dài (tối đa 300 ký tự)." };
    }
    value.note = note;
  }
  return { value };
};

const buildSleep = (body, isPatch) => {
  const value = {};
  if (!isPatch || has(body, "date")) {
    const date = pickDate(body, false, false);
    if (date.error) return date;
    value.date = date.value;
  }
  if (!isPatch || has(body, "hours")) {
    const hours = num(body.hours, 0.1, 24);
    if (hours === null) {
      return { error: "Số giờ ngủ phải là số từ 0.1 đến 24." };
    }
    value.hours = round1(hours);
  }
  return { value };
};

const buildWeight = (body, isPatch) => {
  const value = {};
  if (!isPatch || has(body, "date")) {
    const date = pickDate(body, false, false);
    if (date.error) return date;
    value.date = date.value;
  }
  if (!isPatch || has(body, "kg")) {
    const kg = num(body.kg, 20, 300);
    if (kg === null) {
      return { error: "Cân nặng (kg) phải là số từ 20 đến 300." };
    }
    value.kg = round1(kg);
  }
  return { value };
};

const workoutCrud = makeCrud({
  Model: Workout,
  key: "workouts",
  singular: "workout",
  noun: "buổi tập",
  build: buildWorkout,
});

const sleepCrud = makeCrud({
  Model: SleepLog,
  key: "sleepLogs",
  singular: "sleep",
  noun: "giấc ngủ",
  build: buildSleep,
});

const weightCrud = makeCrud({
  Model: WeightLog,
  key: "weightLogs",
  singular: "weight",
  noun: "cân nặng",
  build: buildWeight,
});

export const getHealthOverview = async (req, res) => {
  try {
    const today = String(req.query?.date || "").trim();
    const base = isDateStr(today) ? today : toDateStr();
    const weekStart = startOfWeek(base);
    const days = weekDays(weekStart);
    const weekEnd = days[6];

    const [workouts, sleeps, weights] = await Promise.all([
      listDocs(Workout, "workouts", req.userId),
      listDocs(SleepLog, "sleepLogs", req.userId),
      listDocs(WeightLog, "weightLogs", req.userId),
    ]);

    workouts.sort(sortByDateDesc);
    sleeps.sort(sortByDateDesc);
    weights.sort(sortByDateDesc);

    const weekWorkouts = workouts.filter(
      (w) => w.date >= weekStart && w.date <= weekEnd
    );
    const weekSleeps = sleeps.filter(
      (s) => s.date >= weekStart && s.date <= weekEnd
    );
    const minutes = weekWorkouts.reduce((sum, w) => sum + w.minutes, 0);
    const sleepAvg = weekSleeps.length
      ? round1(weekSleeps.reduce((sum, s) => sum + s.hours, 0) / weekSleeps.length)
      : 0;
    const latestWeight = weights[0] || null;

    return res.status(200).json({
      today: base,
      weekStart,
      weekEnd,
      week: {
        workouts: weekWorkouts.length,
        minutes,
        sleepAvg,
        sleepDays: weekSleeps.length,
        weight: latestWeight ? { kg: latestWeight.kg, date: latestWeight.date } : null,
      },
      days: days.map((date, i) => ({
        date,
        label: WEEKDAY_LABELS[i],
        minutes: weekWorkouts
          .filter((w) => w.date === date)
          .reduce((sum, w) => sum + w.minutes, 0),
        hours: round1(
          weekSleeps
            .filter((s) => s.date === date)
            .reduce((sum, s) => sum + s.hours, 0)
        ),
      })),
      workouts: workouts.slice(0, 20).map((w) => ({
        _id: w._id,
        type: w.type,
        date: w.date,
        minutes: w.minutes,
        note: w.note || "",
        createdAt: w.createdAt,
      })),
      sleeps: sleeps.slice(0, 14).map((s) => ({
        _id: s._id,
        date: s.date,
        hours: s.hours,
        createdAt: s.createdAt,
      })),
      weights: weights.slice(0, 10).map((w) => ({
        _id: w._id,
        date: w.date,
        kg: w.kg,
        createdAt: w.createdAt,
      })),
    });
  } catch (error) {
    console.error("[life] Lỗi getHealthOverview:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi tải dữ liệu sức khoẻ." });
  }
};

export const createWorkout = workoutCrud.create;
export const updateWorkout = workoutCrud.update;
export const deleteWorkout = workoutCrud.remove;
export const createSleep = sleepCrud.create;
export const updateSleep = sleepCrud.update;
export const deleteSleep = sleepCrud.remove;
export const createWeight = weightCrud.create;
export const updateWeight = weightCrud.update;
export const deleteWeight = weightCrud.remove;

export const createQuickWorkout = async (req, res) => {
  try {
    const settings = await getSettings(req.userId);
    const rawDate = String(req.body?.date || "").trim();
    if (rawDate && !isDateStr(rawDate)) {
      return res
        .status(400)
        .json({ message: "Ngày không đúng định dạng YYYY-MM-DD." });
    }
    const parsed = buildWorkout(
      {
        type: settings.defaultWorkoutType,
        minutes: settings.defaultWorkoutMinutes,
        date: rawDate || toDateStr(),
        note: "",
      },
      false
    );
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    const doc = await createDoc(Workout, "workouts", req.userId, parsed.value);
    return res.status(201).json({ workout: doc });
  } catch (error) {
    console.error("[life] Lỗi createQuickWorkout:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi ghi nhanh buổi tập." });
  }
};
