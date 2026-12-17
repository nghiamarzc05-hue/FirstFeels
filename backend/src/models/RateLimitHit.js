import mongoose from "mongoose";

const rateLimitHitSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
  },
  count: {
    type: Number,
    default: 0,
  },
  resetAt: {
    type: Date,
    required: true,
    index: { expires: 0 },
  },
});

const RateLimitHit =
  mongoose.models.RateLimitHit ||
  mongoose.model("RateLimitHit", rateLimitHitSchema);

export default RateLimitHit;
