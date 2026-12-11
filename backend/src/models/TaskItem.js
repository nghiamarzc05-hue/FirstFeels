import mongoose from "mongoose";

const taskItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    dueAt: { type: String, default: "" },
    note: { type: String, default: "", trim: true },
    done: { type: Boolean, default: false, index: true },
    doneAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const TaskItem = mongoose.model("TaskItem", taskItemSchema);
export default TaskItem;
