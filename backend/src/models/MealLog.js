import mongoose from "mongoose";

const mealLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    date: { type: String, required: true, index: true },
    meal: {
      type: String,
      enum: ["sang", "trua", "toi", "phu"],
      required: true,
    },
    name: { type: String, required: true, trim: true },
    protein: { type: Number, required: true, min: 0, max: 300 },
    price: { type: Number, required: true, min: 0, max: 50000 },
  },
  { timestamps: true }
);

const MealLog = mongoose.model("MealLog", mealLogSchema);
export default MealLog;
