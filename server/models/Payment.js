const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  // Transaction Information
  transactionId: {
    type: String,
    required: true,
    unique: true
  },
  stripePaymentIntentId: {
    type: String,
    required: true,
    unique: true
  },
  stripeChargeId: {
    type: String,
    default: null
  },
  
  // User and Course Information
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  
  // Payment Details
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    required: true,
    default: 'USD',
    uppercase: true
  },
  originalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  discountAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  taxAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Payment Method
  paymentMethod: {
    type: {
      type: String,
      enum: ['card', 'paypal', 'bank_transfer', 'crypto', 'apple_pay', 'google_pay'],
      required: true
    },
    last4: {
      type: String,
      default: null
    },
    brand: {
      type: String,
      default: null
    },
    country: {
      type: String,
      default: null
    }
  },
  
  // Status and Timing
  status: {
    type: String,
    enum: ['pending', 'processing', 'succeeded', 'failed', 'canceled', 'refunded', 'partially_refunded'],
    required: true,
    default: 'pending'
  },
  paidAt: {
    type: Date,
    default: null
  },
  failedAt: {
    type: Date,
    default: null
  },
  refundedAt: {
    type: Date,
    default: null
  },
  
  // Billing Information
  billingDetails: {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      lowercase: true
    },
    phone: {
      type: String,
      default: null
    },
    address: {
      line1: String,
      line2: String,
      city: String,
      state: String,
      postal_code: String,
      country: String
    }
  },
  
  // Discount and Coupon Information
  coupon: {
    code: {
      type: String,
      default: null
    },
    type: {
      type: String,
      enum: ['percentage', 'fixed_amount'],
      default: null
    },
    value: {
      type: Number,
      default: null
    },
    description: {
      type: String,
      default: null
    }
  },
  
  // Refund Information
  refunds: [{
    refundId: {
      type: String,
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    reason: {
      type: String,
      enum: ['requested_by_customer', 'duplicate', 'fraudulent', 'subscription_canceled', 'course_unavailable'],
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'succeeded', 'failed', 'canceled'],
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    processedAt: {
      type: Date,
      default: null
    },
    notes: {
      type: String,
      maxlength: [500, 'Refund notes cannot exceed 500 characters']
    }
  }],
  
  // Invoice Information
  invoice: {
    number: {
      type: String,
      unique: true,
      sparse: true
    },
    url: {
      type: String,
      default: null
    },
    pdfUrl: {
      type: String,
      default: null
    },
    sentAt: {
      type: Date,
      default: null
    }
  },
  
  // Subscription Information (for subscription-based courses)
  subscription: {
    isSubscription: {
      type: Boolean,
      default: false
    },
    subscriptionId: {
      type: String,
      default: null
    },
    planId: {
      type: String,
      default: null
    },
    interval: {
      type: String,
      enum: ['month', 'year'],
      default: null
    },
    currentPeriodStart: {
      type: Date,
      default: null
    },
    currentPeriodEnd: {
      type: Date,
      default: null
    },
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false
    },
    canceledAt: {
      type: Date,
      default: null
    }
  },
  
  // Fraud Detection
  riskScore: {
    type: Number,
    min: 0,
    max: 100,
    default: null
  },
  riskLevel: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'low'
  },
  fraudFlags: [{
    type: String,
    enum: ['unusual_location', 'velocity_check', 'card_testing', 'high_risk_country', 'suspicious_email']
  }],
  
  // Metadata
  metadata: {
    userAgent: String,
    ipAddress: String,
    referrer: String,
    utm_source: String,
    utm_medium: String,
    utm_campaign: String,
    affiliate_id: String
  },
  
  // Error Information
  errorDetails: {
    code: {
      type: String,
      default: null
    },
    message: {
      type: String,
      default: null
    },
    type: {
      type: String,
      default: null
    },
    param: {
      type: String,
      default: null
    }
  },
  
  // Webhook Information
  webhookEvents: [{
    eventId: String,
    eventType: String,
    processedAt: {
      type: Date,
      default: Date.now
    },
    data: mongoose.Schema.Types.Mixed
  }],
  
  // Notes and Comments
  notes: {
    type: String,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },
  adminNotes: {
    type: String,
    maxlength: [1000, 'Admin notes cannot exceed 1000 characters']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
paymentSchema.index({ userId: 1, status: 1 });
paymentSchema.index({ courseId: 1, status: 1 });
paymentSchema.index({ transactionId: 1 });
paymentSchema.index({ stripePaymentIntentId: 1 });
paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ 'billingDetails.email': 1 });
paymentSchema.index({ paidAt: -1 });

// Virtual for total refunded amount
paymentSchema.virtual('totalRefundedAmount').get(function() {
  return this.refunds
    .filter(refund => refund.status === 'succeeded')
    .reduce((total, refund) => total + refund.amount, 0);
});

// Virtual for net amount (amount - refunds)
paymentSchema.virtual('netAmount').get(function() {
  return this.amount - this.totalRefundedAmount;
});

// Virtual for formatted amount
paymentSchema.virtual('formattedAmount').get(function() {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: this.currency
  }).format(this.amount / 100); // Assuming amount is in cents
});

// Virtual for payment status display
paymentSchema.virtual('statusDisplay').get(function() {
  const statusMap = {
    pending: 'Pending',
    processing: 'Processing',
    succeeded: 'Completed',
    failed: 'Failed',
    canceled: 'Canceled',
    refunded: 'Refunded',
    partially_refunded: 'Partially Refunded'
  };
  return statusMap[this.status] || this.status;
});

// Pre-save middleware to generate invoice number
paymentSchema.pre('save', function(next) {
  if (this.status === 'succeeded' && !this.invoice.number) {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const random = Math.random().toString(36).substr(2, 6).toUpperCase();
    
    this.invoice.number = `INV-${year}${month}${day}-${random}`;
  }
  
  next();
});

// Method to mark payment as succeeded
paymentSchema.methods.markAsSucceeded = function(chargeId = null) {
  this.status = 'succeeded';
  this.paidAt = new Date();
  if (chargeId) {
    this.stripeChargeId = chargeId;
  }
  
  return this.save();
};

// Method to mark payment as failed
paymentSchema.methods.markAsFailed = function(errorDetails = {}) {
  this.status = 'failed';
  this.failedAt = new Date();
  this.errorDetails = errorDetails;
  
  return this.save();
};

// Method to add refund
paymentSchema.methods.addRefund = function(refundData) {
  this.refunds.push({
    refundId: refundData.refundId,
    amount: refundData.amount,
    reason: refundData.reason,
    status: refundData.status,
    notes: refundData.notes || '',
    createdAt: new Date(),
    processedAt: refundData.status === 'succeeded' ? new Date() : null
  });
  
  // Update payment status
  const totalRefunded = this.totalRefundedAmount + refundData.amount;
  if (totalRefunded >= this.amount) {
    this.status = 'refunded';
  } else if (totalRefunded > 0) {
    this.status = 'partially_refunded';
  }
  
  this.refundedAt = new Date();
  
  return this.save();
};

// Method to add webhook event
paymentSchema.methods.addWebhookEvent = function(eventId, eventType, data) {
  this.webhookEvents.push({
    eventId,
    eventType,
    data,
    processedAt: new Date()
  });
  
  return this.save();
};

// Static method to get revenue analytics
paymentSchema.statics.getRevenueAnalytics = function(startDate, endDate) {
  const matchStage = {
    status: 'succeeded',
    paidAt: {
      $gte: startDate,
      $lte: endDate
    }
  };
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: '$amount' },
        totalTransactions: { $sum: 1 },
        averageOrderValue: { $avg: '$amount' },
        totalRefunds: { $sum: '$totalRefundedAmount' }
      }
    },
    {
      $project: {
        _id: 0,
        totalRevenue: 1,
        totalTransactions: 1,
        averageOrderValue: { $round: ['$averageOrderValue', 2] },
        totalRefunds: 1,
        netRevenue: { $subtract: ['$totalRevenue', '$totalRefunds'] }
      }
    }
  ]);
};

// Static method to get course sales analytics
paymentSchema.statics.getCourseSalesAnalytics = function(courseId, startDate, endDate) {
  const matchStage = {
    courseId: mongoose.Types.ObjectId(courseId),
    status: 'succeeded'
  };
  
  if (startDate && endDate) {
    matchStage.paidAt = {
      $gte: startDate,
      $lte: endDate
    };
  }
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalSales: { $sum: 1 },
        totalRevenue: { $sum: '$amount' },
        averagePrice: { $avg: '$amount' }
      }
    }
  ]);
};

// Static method to get user payment history
paymentSchema.statics.getUserPaymentHistory = function(userId) {
  return this.find({ userId })
    .populate('courseId', 'title thumbnail')
    .sort({ createdAt: -1 });
};

// Static method to get failed payments for retry
paymentSchema.statics.getFailedPaymentsForRetry = function() {
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  
  return this.find({
    status: 'failed',
    failedAt: { $gte: oneDayAgo },
    'errorDetails.code': { $in: ['card_declined', 'insufficient_funds', 'processing_error'] }
  }).populate('userId courseId');
};

// Static method to detect suspicious transactions
paymentSchema.statics.getSuspiciousTransactions = function() {
  return this.find({
    $or: [
      { riskLevel: 'high' },
      { fraudFlags: { $exists: true, $ne: [] } },
      { riskScore: { $gte: 80 } }
    ],
    status: { $in: ['pending', 'processing', 'succeeded'] }
  }).populate('userId courseId');
};

module.exports = mongoose.model('Payment', paymentSchema);