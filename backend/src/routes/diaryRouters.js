import express from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  getMyDiaryEntries,
  upsertDiaryEntry,
  updateDiaryEntryById,
  deleteDiaryEntry,
} from "../controllers/diaryControllers.js";

const router = express.Router();

router.use(requireAuth);

router.get("/", getMyDiaryEntries);
router.post("/", upsertDiaryEntry);
router.put("/:id", updateDiaryEntryById);
router.delete("/:id", deleteDiaryEntry);

export default router;
