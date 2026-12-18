import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { shareWriteLimiter } from "../middleware/rateLimit.js";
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
router.post("/:id/like", shareWriteLimiter, toggleLikeSharedCard);
router.post("/:id/bookmark", shareWriteLimiter, toggleBookmarkSharedCard);
router.post("/:id/replies", shareWriteLimiter, addReplyToSharedCard);
router.post("/follow/:targetUserId", shareWriteLimiter, toggleFollowAuthor);

export default router;
