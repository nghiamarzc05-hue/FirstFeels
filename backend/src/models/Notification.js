import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["like", "reply", "new_shared_card", "circle_invite"],
      required: true,
    },
    cardId: {
      type: String,
      default: "",
    },
    actorId: {
      type: String,
      default: "",
    },
    actorName: {
      type: String,
      default: "",
    },
    cardTitle: {
      type: String,
      default: "",
    },
    message: {
      type: String,
      required: true,
    },
    read: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Notification = mongoose.model("Notification", notificationSchema);
export default Notification;
