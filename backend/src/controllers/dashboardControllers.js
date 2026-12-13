import FeelingCard from "../models/FeelingCard.js";
import Transaction from "../models/Transaction.js";
import RecurringCost from "../models/RecurringCost.js";
import TaskItem from "../models/TaskItem.js";
import Workout from "../models/Workout.js";
import SleepLog from "../models/SleepLog.js";
import MealLog from "../models/MealLog.js";
import { isMongoConnected } from "../config/db.js";
import { listDocs, getSettings } from "../lib/lifeStore.js";
import { compareTasksByPriority } from "../lib/priority.js";
import {
  isDateStr,
  toDateStr,
  nowFromReq,
  tzFromReq,
  overdueMs,
  badDateParam,
  badNowParam,
  badTzParam,
  startOfWeek,
  weekDays,
  WEEKDAY_LABELS,
} from "../lib/dates.js";
import { isMonthStr, badMonthParam, round1 } from "../lib/validators.js";

const isOverdue = (task, nowMs = Date.now(), tz = null) =>
  Boolean(task.dueAt) && overdueMs(task, nowMs, tz) < 0;

const latestFeeling = async (userId) => {
  if (isMongoConnected()) {
    const row = await FeelingCard.findOne({ userId })
      .sort({ createdAt: -1 })
      .lean();
    if (!row) return null;
    return {
      title: row.title,
      topic: row.topic || "",
      createdAt: row.createdAt,
    };
  }
  const rows = await listDocs(FeelingCard, "feelingCards", userId);
  rows.sort(
    (a, b) =>
      new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  const row = rows[0];
  if (!row) return null;
  return {
    title: row.title,
    topic: row.topic || "",
    createdAt: row.createdAt,
  };
};

export const getDashboard = async (req, res) => {
  try {
    const queryError =
      badDateParam(req) || badMonthParam(req) || badNowParam(req) || badTzParam(req);
    if (queryError) return res.status(400).json({ message: queryError });

    const rawDate = String(req.query?.date || "").trim();
    const date = isDateStr(rawDate) ? rawDate : toDateStr();
    const nowMs = nowFromReq(req);
    const tz = tzFromReq(req);
    const weekStart = startOfWeek(date);
    const weekEnd = weekDays(weekStart)[6];

    const rawMonth = String(req.query?.month || "").trim();
    const month = isMonthStr(rawMonth) ? rawMonth.trim() : `${date.slice(0, 7)}`;

    const [tasks, workouts, sleeps, meals, settings, feeling, transactions, recurring] =
      await Promise.all([
        listDocs(TaskItem, "tasks", req.userId),
        listDocs(Workout, "workouts", req.userId),
        listDocs(SleepLog, "sleepLogs", req.userId),
        listDocs(MealLog, "meals", req.userId),
        getSettings(req.userId),
        latestFeeling(req.userId),
        listDocs(Transaction, "transactions", req.userId),
        listDocs(RecurringCost, "recurringCosts", req.userId),
      ]);

    const openTasks = tasks
      .filter((task) => !task.done)
      .map((task) => ({ ...task, overdue: isOverdue(task, nowMs, tz) }))
      .sort(compareTasksByPriority);
    const top = openTasks[0] || null;

    const weekWorkouts = workouts.filter(
      (item) => item.date >= weekStart && item.date <= weekEnd
    );
    const weekSleeps = sleeps.filter(
      (item) => item.date >= weekStart && item.date <= weekEnd
    );
    const weekDaysList = weekDays(weekStart).map((day, index) => ({
      date: day,
      label: WEEKDAY_LABELS[index],
      minutes: weekWorkouts
        .filter((item) => item.date === day)
        .reduce((sum, item) => sum + item.minutes, 0),
      hours: round1(
        weekSleeps
          .filter((item) => item.date === day)
          .reduce((sum, item) => sum + item.hours, 0)
      ),
    }));

    const dayMeals = meals.filter((meal) => meal.date === date);
    const protein = round1(dayMeals.reduce((sum, meal) => sum + meal.protein, 0));
    const spend = dayMeals.reduce((sum, meal) => sum + meal.price, 0);

    let totalExpense = 0;
    let totalIncome = 0;
    for (const cost of recurring) {
      const amount = Math.round(Number(cost.amount) || 0);
      if (cost.type === "thu") totalIncome += amount;
      else totalExpense += amount;
    }
    for (const item of transactions) {
      if (!String(item.date || "").startsWith(month)) continue;
      const amount = Math.round(Number(item.amount) || 0);
      if (item.type === "thu") totalIncome += amount;
      else totalExpense += amount;
    }

    return res.status(200).json({
      date,
      month,
      tasks: {
        openCount: openTasks.length,
        overdueCount: openTasks.filter((task) => task.overdue).length,
        top: top
          ? {
              title: top.title,
              score: typeof top.score === "number" ? top.score : null,
              dueAt: top.dueAt || "",
              overdue: Boolean(top.overdue),
            }
          : null,
      },
      health: {
        workouts: weekWorkouts.length,
        minutes: weekWorkouts.reduce((sum, item) => sum + item.minutes, 0),
        sleepAvg: weekSleeps.length
          ? round1(
              weekSleeps.reduce((sum, item) => sum + item.hours, 0) /
                weekSleeps.length
            )
          : 0,
        days: weekDaysList,
      },
      food: {
        protein,
        proteinGoal: settings.proteinGoal,
        spend,
        budget: settings.foodBudget,
      },
      money: { month, totalIncome, totalExpense },
      feeling,
    });
  } catch (error) {
    console.error("[dashboard] Lỗi getDashboard:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi tải trang tổng quan." });
  }
};
