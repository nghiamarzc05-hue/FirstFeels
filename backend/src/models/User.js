import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    displayName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    googleId: {
      type: String,
      default: "",
    },
    hasPassword: {
      type: Boolean,
      default: true,
    },
    preferences: {
      language: { type: String, enum: ["vi", "ja", "en"], default: "vi" },
      theme: { type: String, enum: ["system", "light", "dark"], default: "system" },
      currency: { type: String, enum: ["JPY", "VND", "USD"], default: "JPY" },
      region: { type: String, enum: ["VN", "JP", "ABROAD", "GLOBAL"], default: "VN" },
      browserReminder: { type: Boolean, default: false },
    },
    pushSubscriptions: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    bookmarkedCardIds: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);
userSchema.index(
  { googleId: 1 },
  { unique: true, partialFilterExpression: { googleId: { $type: "string", $gt: "" } } }
);
export default User;
