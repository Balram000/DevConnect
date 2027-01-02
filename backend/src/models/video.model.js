import mongoose from "mongoose";

const videoSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    videoUrl: {
      type: String,
      required: true,
      trim: true,
    },
    videoPublicId: {
      type: String,
      trim: true,
      default: "",
    },
    thumbnailUrl: {
      type: String,
      trim: true,
      default: "",
    },
    caption: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    hashtags: [
      {
        type: String,
        lowercase: true,
        trim: true,
      },
    ],
    duration: {
      type: Number,
      default: 0,
      min: 0,
    },
    section: {
      type: String,
      enum: ["general", "feed", "projects", "discover", "profile", "tutorials"],
      default: "general",
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    bookmarks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    comments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Comment",
      },
    ],
    sharesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    viewsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

videoSchema.index({ author: 1, createdAt: -1 });
videoSchema.index({ createdAt: -1 });
videoSchema.index({ section: 1, createdAt: -1 });
videoSchema.index({ hashtags: 1 });
videoSchema.index({ bookmarks: 1 });
videoSchema.index({ caption: "text" });

const Video = mongoose.model("Video", videoSchema);

export default Video;
