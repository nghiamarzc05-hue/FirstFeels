import mongoose from "mongoose";

const sleepLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    date: { type: String, required: true, index: true },
    hours: { type: Number, required: true, min: 0.1, max: 24 },
  },
  { timestamps: true }
);

const SleepLog = mongoose.model("SleepLog", sleepLogSchema);
export default SleepLog;
