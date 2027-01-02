import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reportedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    reportedPost: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
    },
    reportedProject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
    },
    reason: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      enum: ['spam', 'harassment', 'inappropriate_content', 'fake_account', 'copyright', 'other'],
      default: 'other',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: ['pending', 'under_review', 'resolved', 'dismissed'],
      default: 'pending',
    },
    moderationNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    history: [
      {
        status: {
          type: String,
          enum: ['pending', 'under_review', 'resolved', 'dismissed'],
          required: true,
        },
        note: {
          type: String,
          trim: true,
          maxlength: 500,
          default: '',
        },
        actor: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          default: null,
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Indexes
reportSchema.index({ reporter: 1 });
reportSchema.index({ status: 1 });
reportSchema.index({ category: 1, status: 1 });
reportSchema.index({ createdAt: -1 });

const Report = mongoose.model("Report", reportSchema);

export default Report;
