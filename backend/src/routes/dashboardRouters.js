import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { getDashboard } from "../controllers/dashboardControllers.js";

const router = express.Router();

router.use(requireAuth);
router.get("/", getDashboard);

export default router;
