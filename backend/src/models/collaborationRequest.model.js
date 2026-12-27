import mongoose from "mongoose";

const collaborationRequestSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    type: {
      type: String,
      enum: ["join_request", "invitation"],
      default: "join_request",
    },
    message: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
    role: {
      type: String,
      default: "Contributor",
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
collaborationRequestSchema.index({ project: 1 });
collaborationRequestSchema.index({ requester: 1 });
collaborationRequestSchema.index({ status: 1 });
collaborationRequestSchema.index({ type: 1 });

const CollaborationRequest = mongoose.model(
  "CollaborationRequest",
  collaborationRequestSchema
);

export default CollaborationRequest;
