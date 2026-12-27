import mongoose from "mongoose";

const connectionSchema = new mongoose.Schema(
  {
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to prevent duplicate requests
connectionSchema.index({ requester: 1, receiver: 1 }, { unique: true });
connectionSchema.index({ requester: 1 });
connectionSchema.index({ receiver: 1 });
connectionSchema.index({ status: 1 });

const Connection = mongoose.model("Connection", connectionSchema);

export default Connection;
