import express from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  getHealthOverview,
  createWorkout,
  updateWorkout,
  deleteWorkout,
  createQuickWorkout,
  createSleep,
  updateSleep,
  deleteSleep,
  createWeight,
  updateWeight,
  deleteWeight,
} from "../controllers/lifeHealthControllers.js";
import {
  getMyTasks,
  getOpenTaskCount,
  createTask,
  updateTask,
  deleteTask,
} from "../controllers/lifeTaskControllers.js";
import {
  getDayMeals,
  createMeal,
  updateMeal,
  deleteMeal,
} from "../controllers/lifeMealControllers.js";
import {
  getMyLifeSettings,
  updateMyLifeSettings,
} from "../controllers/lifeSettingControllers.js";

const router = express.Router();

router.use(requireAuth);

router.get("/settings", getMyLifeSettings);
router.put("/settings", updateMyLifeSettings);

router.get("/health", getHealthOverview);
router.post("/health/quick", createQuickWorkout);
router.post("/health/workouts", createWorkout);
router.patch("/health/workouts/:id", updateWorkout);
router.delete("/health/workouts/:id", deleteWorkout);
router.post("/health/sleeps", createSleep);
router.patch("/health/sleeps/:id", updateSleep);
router.delete("/health/sleeps/:id", deleteSleep);
router.post("/health/weights", createWeight);
router.patch("/health/weights/:id", updateWeight);
router.delete("/health/weights/:id", deleteWeight);

router.get("/tasks/count", getOpenTaskCount);
router.get("/tasks", getMyTasks);
router.post("/tasks", createTask);
router.patch("/tasks/:id", updateTask);
router.delete("/tasks/:id", deleteTask);

router.get("/meals", getDayMeals);
router.post("/meals", createMeal);
router.patch("/meals/:id", updateMeal);
router.delete("/meals/:id", deleteMeal);

export default router;
