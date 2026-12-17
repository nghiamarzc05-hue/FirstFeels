import express from "express";
import { requireAuth } from "../middleware/auth.js";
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
router.post("/", createCircle);
router.post("/:id/members", addMemberToCircle);
router.post("/:id/accept", acceptCircleInvite);
router.post("/:id/decline", declineCircleInvite);
router.post("/:id/leave", leaveCircle);
router.delete("/:id/members/:memberId", removeMemberFromCircle);
router.delete("/:id", deleteCircle);

export default router;
