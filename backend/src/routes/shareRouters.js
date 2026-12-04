import express from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  getSharedCards,
  toggleLikeSharedCard,
  addReplyToSharedCard,
  toggleFollowAuthor,
  toggleBookmarkSharedCard,
} from "../controllers/shareControllers.js";

const router = express.Router();

router.use(requireAuth);

router.get("/", getSharedCards);
router.post("/:id/like", toggleLikeSharedCard);
router.post("/:id/bookmark", toggleBookmarkSharedCard);
router.post("/:id/replies", addReplyToSharedCard);
router.post("/follow/:targetUserId", toggleFollowAuthor);

export default router;
