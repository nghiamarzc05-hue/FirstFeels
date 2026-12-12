import { getSettings, saveSettings } from "../lib/lifeStore.js";
import { text, int, has } from "../lib/validators.js";

export const getMyLifeSettings = async (req, res) => {
  try {
    const settings = await getSettings(req.userId);
    return res.status(200).json({ settings });
  } catch (error) {
    console.error("[life] Lỗi getMyLifeSettings:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi tải thiết lập." });
  }
};

export const updateMyLifeSettings = async (req, res) => {
  try {
    const body = req.body || {};
    const patch = {};

    if (has(body, "proteinGoal")) {
      const proteinGoal = int(body.proteinGoal, 0, 500);
      if (proteinGoal === null) {
        return res
          .status(400)
          .json({ message: "Mục tiêu protein phải là số nguyên từ 0 đến 500g." });
      }
      patch.proteinGoal = proteinGoal;
    }
    if (has(body, "foodBudget")) {
      const foodBudget = int(body.foodBudget, 0, 100000);
      if (foodBudget === null) {
        return res
          .status(400)
          .json({ message: "Ngân sách ăn phải là số nguyên từ 0 đến 100.000¥." });
      }
      patch.foodBudget = foodBudget;
    }
    if (has(body, "defaultWorkoutType")) {
      const defaultWorkoutType = text(body.defaultWorkoutType, 40);
      if (!defaultWorkoutType) {
        return res
          .status(400)
          .json({ message: "Loại thể thao mặc định không hợp lệ." });
      }
      patch.defaultWorkoutType = defaultWorkoutType;
    }
    if (has(body, "defaultWorkoutMinutes")) {
      const defaultWorkoutMinutes = int(body.defaultWorkoutMinutes, 1, 600);
      if (defaultWorkoutMinutes === null) {
        return res
          .status(400)
          .json({ message: "Thời lượng mặc định phải là số nguyên từ 1 đến 600 phút." });
      }
      patch.defaultWorkoutMinutes = defaultWorkoutMinutes;
    }

    if (Object.keys(patch).length === 0) {
      return res.status(400).json({ message: "Không có thay đổi nào để lưu." });
    }

    const settings = await saveSettings(req.userId, patch);
    return res.status(200).json({ settings });
  } catch (error) {
    console.error("[life] Lỗi updateMyLifeSettings:", error);
    return res
      .status(500)
      .json({ message: "Lỗi hệ thống khi lưu thiết lập." });
  }
};
