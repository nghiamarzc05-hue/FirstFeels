import express from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  getMyNotifications,
  markAllNotificationsRead,
  exportPersonalData,
} from "../controllers/notificationsControllers.js";

const router = express.Router();

router.use(requireAuth);

router.get("/", getMyNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.get("/export", exportPersonalData);

export default router;
