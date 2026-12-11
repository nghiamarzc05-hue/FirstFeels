import mongoose from "mongoose";

const lifeSettingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    proteinGoal: { type: Number, default: 100, min: 0, max: 500 },
    foodBudget: { type: Number, default: 1500, min: 0, max: 100000 },
    defaultWorkoutType: { type: String, default: "gym", trim: true },
    defaultWorkoutMinutes: { type: Number, default: 40, min: 1, max: 600 },
  },
  { timestamps: true }
);

const LifeSetting = mongoose.model("LifeSetting", lifeSettingSchema);
export default LifeSetting;
