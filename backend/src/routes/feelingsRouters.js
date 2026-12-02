import express from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  getMyFeelings,
  createFeelingCard,
  writeAfterFeeling,
  updateFeelingCard,
  deleteFeelingCard,
  getYearReview,
} from "../controllers/feelingsControllers.js";

const router = express.Router();

router.use(requireAuth);

router.get("/", getMyFeelings);
router.get("/year-review", getYearReview);
router.post("/", createFeelingCard);
router.patch("/:id/after", writeAfterFeeling);
router.patch("/:id", updateFeelingCard);
router.delete("/:id", deleteFeelingCard);

export default router;
