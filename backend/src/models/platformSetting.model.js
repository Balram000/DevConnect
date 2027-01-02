import mongoose from 'mongoose';

const platformSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    platformName: {
      type: String,
      trim: true,
      minlength: 2,
      maxlength: 80,
      default: 'CodeMandli',
    },
    platformDescription: {
      type: String,
      trim: true,
      maxlength: 400,
      default: 'Developer collaboration ecosystem for building projects, sharing code, and networking in real time.',
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    allowNewRegistrations: {
      type: Boolean,
      default: true,
    },
    moderation: {
      requireEmailVerification: {
        type: Boolean,
        default: false,
      },
      autoReviewReportThreshold: {
        type: Number,
        min: 1,
        max: 50,
        default: 3,
      },
      enableAutomatedKeywordFilter: {
        type: Boolean,
        default: true,
      },
    },
    notifications: {
      emailAlertsOnReport: {
        type: Boolean,
        default: true,
      },
      weeklyDigestEnabled: {
        type: Boolean,
        default: false,
      },
      systemAnnouncementsEnabled: {
        type: Boolean,
        default: true,
      },
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

const PlatformSetting = mongoose.model('PlatformSetting', platformSettingSchema);
export default PlatformSetting;
