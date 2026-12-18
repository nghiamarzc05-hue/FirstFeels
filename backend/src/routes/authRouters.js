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
  logoutAll,
} from "../controllers/authControllers.js";
import { requireAuth } from "../middleware/auth.js";
import {
  loginLimiter,
  loginAccountLimiter,
  loginDistributedThrottle,
  registerLimiter,
  googleAuthLimiter,
} from "../middleware/rateLimit.js";

const router = express.Router();

router.post(
  "/register",
  registerLimiter,
  register
);
router.post(
  "/login",
  loginLimiter,
  loginAccountLimiter,
  loginDistributedThrottle,
  login
);
router.post("/google", googleAuthLimiter, googleLogin);
router.get("/config", getAuthConfig);
router.get("/me", requireAuth, getMe);
router.patch("/me", requireAuth, updateProfileAndSettings);
router.post("/push-subscribe", requireAuth, savePushSubscription);
router.post("/logout", requireAuth, logout);
router.post("/logout-all", requireAuth, logoutAll);

export default router;
