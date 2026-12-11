import mongoose from "mongoose";

const weightLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    date: { type: String, required: true, index: true },
    kg: { type: Number, required: true, min: 20, max: 300 },
  },
  { timestamps: true }
);

const WeightLog = mongoose.model("WeightLog", weightLogSchema);
export default WeightLog;
