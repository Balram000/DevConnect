import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    images: [
      {
        type: String,
      },
    ],
    video: {
      url: {
        type: String,
        trim: true,
        default: "",
      },
      publicId: {
        type: String,
        trim: true,
        default: "",
      },
      thumbnailUrl: {
        type: String,
        trim: true,
        default: "",
      },
      duration: {
        type: Number,
        default: 0,
      },
    },
    hashtags: [
      {
        type: String,
        lowercase: true,
        trim: true,
      },
    ],
    mentions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    sharesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    codeSnippet: {
      language: {
        type: String,
        trim: true,
        default: "",
      },
      filename: {
        type: String,
        trim: true,
        default: "",
      },
      code: {
        type: String,
        maxlength: 10000,
        default: "",
      },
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
    isRemoved: {
      type: Boolean,
      default: false,
    },
    removedAt: {
      type: Date,
      default: null,
    },
    removedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    removalReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for faster queries
postSchema.index({ author: 1 });
postSchema.index({ createdAt: -1 });
postSchema.index({ isRemoved: 1, createdAt: -1 });
postSchema.index({ hashtags: 1 });
postSchema.index({ mentions: 1 });
postSchema.index({ bookmarks: 1 });
postSchema.index({ content: "text" });

const Post = mongoose.model("Post", postSchema);

export default Post;
