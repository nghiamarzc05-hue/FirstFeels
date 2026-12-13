import MealLog from "../models/MealLog.js";
import {
  listDocs,
  createDoc,
  updateDoc,
  deleteDoc,
  getSettings,
} from "../lib/lifeStore.js";
import { FOOD_CATALOG, suggestForProtein } from "../lib/foodCatalog.js";
import { isDateStr, toDateStr, badDateParam } from "../lib/dates.js";
import { text, oneOf, num, int, has, round1 } from "../lib/validators.js";

const MEAL_TYPES = ["sang", "trua", "toi", "phu"];

const formatMeal = (meal) => ({
  _id: meal._id,
  date: meal.date,
  meal: meal.meal,
  name: meal.name,
  protein: meal.protein,
  price: meal.price,
  createdAt: meal.createdAt,
});

export const getDayMeals = async (req, res) => {
  try {
    const dateError = badDateParam(req);
    if (dateError) return res.status(400).json({ message: dateError });
    const raw = String(req.query?.date || "").trim();
    const date = raw || toDateStr();
    const [rows, settings] = await Promise.all([
      listDocs(MealLog, "meals", req.userId),
      getSettings(req.userId),
    ]);
    const meals = rows
      .filter((meal) => meal.date === date)
      .sort(
        (a, b) =>
          new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
      )
      .map(formatMeal);

    const protein = round1(meals.reduce((sum, m) => sum + m.protein, 0));
    const spend = meals.reduce((sum, m) => sum + m.price, 0);
    const proteinLeft = round1(Math.max(0, settings.proteinGoal - protein));
    const budgetLeft = Math.max(0, settings.foodBudget - spend);

    return res.status(200).json({
      date,
      settings,
      summary: {
        protein,
        proteinLeft,
        proteinGoal: settings.proteinGoal,
        spend,
        budget: settings.foodBudget,
        budgetLeft,
      },
      meals,
      catalog: FOOD_CATALOG,
      suggestions: suggestForProtein(FOOD_CATALOG, proteinLeft, budgetLeft),
    });
  } catch (error) {
    console.error("[life] Lỗi getDayMeals:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi tải dữ liệu ăn uống." });
  }
};

const buildMeal = (body, isPatch) => {
  const value = {};
  if (!isPatch || has(body, "date")) {
    const date = String(body.date || "").trim();
    if (!isDateStr(date)) return { error: "Ngày không đúng định dạng YYYY-MM-DD." };
    value.date = date;
  }
  if (!isPatch || has(body, "meal")) {
    const meal = oneOf(body.meal, MEAL_TYPES);
    if (!meal) return { error: "Bữa ăn phải là sáng, trưa, tối hoặc phụ." };
    value.meal = meal;
  }
  if (!isPatch || has(body, "name")) {
    const name = text(body.name, 120);
    if (!name) return { error: "Vui lòng nhập tên món ăn." };
    value.name = name;
  }
  if (!isPatch || has(body, "protein")) {
    const protein = num(body.protein, 0, 300);
    if (protein === null) {
      return { error: "Protein (g) phải là số từ 0 đến 300." };
    }
    value.protein = round1(protein);
  }
  if (!isPatch || has(body, "price")) {
    const price = int(body.price, 0, 50000);
    if (price === null) {
      return { error: "Giá (¥) phải là số nguyên từ 0 đến 50.000." };
    }
    value.price = price;
  }
  return { value };
};

export const createMeal = async (req, res) => {
  try {
    const parsed = buildMeal(req.body || {}, false);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    const doc = await createDoc(MealLog, "meals", req.userId, parsed.value);
    return res.status(201).json({ meal: formatMeal(doc) });
  } catch (error) {
    console.error("[life] Lỗi createMeal:", error);
    return res.status(500).json({ message: "Lỗi hệ thống khi ghi bữa ăn." });
  }
};

export const updateMeal = async (req, res) => {
  try {
    const parsed = buildMeal(req.body || {}, true);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    if (Object.keys(parsed.value).length === 0) {
      return res.status(400).json({ message: "Không có thay đổi nào để lưu." });
    }
    const doc = await updateDoc(MealLog, "meals", req.userId, req.params.id, parsed.value);
    if (!doc) {
      return res.status(404).json({ message: "Không tìm thấy bữa ăn." });
    }
    return res.status(200).json({ meal: formatMeal(doc) });
  } catch (error) {
    console.error("[life] Lỗi updateMeal:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi cập nhật bữa ăn." });
  }
};

export const deleteMeal = async (req, res) => {
  try {
    const ok = await deleteDoc(MealLog, "meals", req.userId, req.params.id);
    if (!ok) {
      return res.status(404).json({ message: "Không tìm thấy bữa ăn." });
    }
    return res.status(200).json({ message: "Đã xoá bữa ăn." });
  } catch (error) {
    console.error("[life] Lỗi deleteMeal:", error);
    return res.status(500).json({ message: "Lỗi hệ thống khi xoá bữa ăn." });
  }
};
