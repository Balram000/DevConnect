import mongoose from "mongoose";

const reactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    emoji: {
      type: String,
      required: true,
      trim: true,
      maxlength: 8,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const replySchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const STORY_TTL_MS = 24 * 60 * 60 * 1000;

const storySchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    mediaUrl: {
      type: String,
      required: true,
      trim: true,
    },
    mediaPublicId: {
      type: String,
      trim: true,
      default: "",
    },
    mediaType: {
      type: String,
      enum: ["image", "video"],
      required: true,
    },
    caption: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    duration: {
      type: Number,
      default: 5, // seconds for image stories; actual duration for video
      min: 1,
      max: 60,
    },
    reactions: {
      type: [reactionSchema],
      default: [],
    },
    replies: {
      type: [replySchema],
      default: [],
    },
    viewsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + STORY_TTL_MS),
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// MongoDB TTL automatically purges stories after 24 hours
storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
storySchema.index({ author: 1, expiresAt: -1 });
storySchema.index({ createdAt: -1 });

const Story = mongoose.model("Story", storySchema);

export default Story;
