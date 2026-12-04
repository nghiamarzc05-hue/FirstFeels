import express from "express";
import {
  register,
  login,
  getMe,
  googleLogin,
  updateProfileAndSettings,
  savePushSubscription,
} from "../controllers/authControllers.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/google", googleLogin);
router.get("/me", requireAuth, getMe);
router.patch("/me", requireAuth, updateProfileAndSettings);
router.post("/push-subscribe", requireAuth, savePushSubscription);

export default router;
