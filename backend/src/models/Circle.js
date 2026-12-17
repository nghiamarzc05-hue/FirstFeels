import mongoose from "mongoose";

const circleSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    memberIds: {
      type: [String],
      default: [],
    },
    pendingMemberIds: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Circle = mongoose.model("Circle", circleSchema);
export default Circle;
