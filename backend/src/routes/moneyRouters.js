import express from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  getMoneyOverview,
  createTransaction,
  deleteTransaction,
  createRecurringCost,
  deleteRecurringCost,
} from "../controllers/moneyControllers.js";

const router = express.Router();

// Tất cả route chi tiêu bắt buộc đăng nhập — tuyệt đối không có API chia sẻ
router.use(requireAuth);

router.get("/", getMoneyOverview);
router.post("/transactions", createTransaction);
router.delete("/transactions/:id", deleteTransaction);
router.post("/recurring", createRecurringCost);
router.delete("/recurring/:id", deleteRecurringCost);

export default router;
