import mongoose from "mongoose";

const suggestionItemSchema = new mongoose.Schema(
  {
    topic: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    imagined: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const dailySuggestionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    dateKey: {
      type: String,
      required: true,
      trim: true,
    },
    items: {
      type: [suggestionItemSchema],
      default: [],
    },
    seenTitles: {
      type: [String],
      default: [],
    },
    refreshCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    source: {
      type: String,
      enum: ["ai", "smart"],
      default: "smart",
    },
    region: {
      type: String,
      enum: ["VN", "JP", "ABROAD", "GLOBAL"],
      default: "VN",
    },
    regionCache: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

const DailySuggestion = mongoose.model("DailySuggestion", dailySuggestionSchema);
export default DailySuggestion;
