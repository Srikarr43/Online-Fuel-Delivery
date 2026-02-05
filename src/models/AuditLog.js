const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  action: {
    type: String,
    required: true,
    enum: [
      'LOGIN',
      'LOGOUT',
      'SIGNUP',
      'PASSWORD_CHANGE',
      'PASSWORD_RESET',
      'ORDER_PLACED',
      'ORDER_CANCELLED',
      'PAYMENT_MADE',
      'REFUND_ISSUED',
      'PROFILE_UPDATE',
      'BUNK_CREATED',
      'BUNK_UPDATED',
      'BUNK_DELETED',
      'USER_DELETED',
      'ADMIN_ACTION'
    ]
  },
  description: String,
  resourceType: String,
  resourceId: mongoose.Schema.Types.ObjectId,
  oldValues: mongoose.Schema.Types.Mixed,
  newValues: mongoose.Schema.Types.Mixed,
  ipAddress: String,
  userAgent: String,
  status: {
    type: String,
    enum: ['success', 'failed'],
    default: 'success'
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, { timestamps: false });

module.exports = mongoose.model('AuditLog', AuditLogSchema);
