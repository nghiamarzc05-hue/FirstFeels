import express from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  getMyCircles,
  createCircle,
  addMemberToCircle,
  deleteCircle,
} from "../controllers/circlesControllers.js";

const router = express.Router();

router.use(requireAuth);

router.get("/", getMyCircles);
router.post("/", createCircle);
router.post("/:id/members", addMemberToCircle);
router.delete("/:id", deleteCircle);

export default router;
