import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'admin_login',
        'user_suspend',
        'user_activate',
        'user_delete',
        'user_role_change',
        'post_remove',
        'post_restore',
        'post_delete',
        'project_remove',
        'project_restore',
        'project_delete',
        'comment_remove',
        'comment_restore',
        'comment_delete',
        'report_review',
        'report_resolve',
        'report_dismiss',
        'settings_update',
      ],
    },
    targetType: {
      type: String,
      required: true,
      enum: ['auth', 'user', 'post', 'project', 'comment', 'report', 'settings'],
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ipAddress: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ admin: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, createdAt: -1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export default AuditLog;
