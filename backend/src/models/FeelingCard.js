import mongoose from "mongoose";

const feelingCardSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    imagined: {
      type: String,
      required: true,
      trim: true,
    },
    actualFeeling: {
      type: String,
      default: "",
      trim: true,
    },
    strangeLevel: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    topic: {
      type: String,
      default: "",
      trim: true,
    },
    followUpDate: {
      type: Date,
      required: true,
    },
    afterFeeling: {
      type: String,
      default: "",
      trim: true,
    },
    afterStrangeLevel: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    afterAt: {
      type: Date,
      default: null,
    },
    shared: {
      type: Boolean,
      default: false,
      index: true,
    },
    visibility: {
      type: String,
      enum: ["private", "circle", "public"],
      default: "private",
      index: true,
    },
    circleIds: {
      type: [String],
      default: [],
    },
    sharedAt: {
      type: Date,
      default: null,
    },
    likes: {
      type: [String],
      default: [],
    },
    photos: {
      type: [String],
      default: [],
    },
    clientRequestId: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

feelingCardSchema.index(
  { userId: 1, clientRequestId: 1 },
  {
    unique: true,
    partialFilterExpression: { clientRequestId: { $type: "string", $gt: "" } },
  }
);

const FeelingCard = mongoose.model("FeelingCard", feelingCardSchema);
export default FeelingCard;
