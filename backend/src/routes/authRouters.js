import express from "express";
import {
  register,
  login,
  getMe,
  googleLogin,
  getAuthConfig,
  updateProfileAndSettings,
  savePushSubscription,
  logout,
} from "../controllers/authControllers.js";
import { requireAuth } from "../middleware/auth.js";
import {
  loginLimiter,
  loginAccountLimiter,
  registerLimiter,
  googleAuthLimiter,
} from "../middleware/rateLimit.js";

const router = express.Router();

router.post("/register", registerLimiter, register);
router.post("/login", loginLimiter, loginAccountLimiter, login);
router.post("/google", googleAuthLimiter, googleLogin);
router.get("/config", getAuthConfig);
router.get("/me", requireAuth, getMe);
router.patch("/me", requireAuth, updateProfileAndSettings);
router.post("/push-subscribe", requireAuth, savePushSubscription);
router.post("/logout", requireAuth, logout);

export default router;
