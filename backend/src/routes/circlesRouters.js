import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { circleWriteLimiter } from "../middleware/rateLimit.js";
import {
  getMyCircles,
  createCircle,
  addMemberToCircle,
  acceptCircleInvite,
  declineCircleInvite,
  leaveCircle,
  removeMemberFromCircle,
  deleteCircle,
} from "../controllers/circlesControllers.js";

const router = express.Router();

router.use(requireAuth);

router.get("/", getMyCircles);
router.post("/", circleWriteLimiter, createCircle);
router.post("/:id/members", circleWriteLimiter, addMemberToCircle);
router.post("/:id/accept", circleWriteLimiter, acceptCircleInvite);
router.post("/:id/decline", circleWriteLimiter, declineCircleInvite);
router.post("/:id/leave", circleWriteLimiter, leaveCircle);
router.delete("/:id/members/:memberId", circleWriteLimiter, removeMemberFromCircle);
router.delete("/:id", circleWriteLimiter, deleteCircle);

export default router;
