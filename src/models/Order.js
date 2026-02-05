const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  // Order Identifiers
  orderId: {
    type: String,
    unique: true,
    required: true,
    index: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  bunkId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PetrolBunk',
    required: true
  },
  partnerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Fuel Details
  fuelType: {
    type: String,
    enum: ['petrol', 'diesel'],
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  pricePerLiter: Number,

  // Location
  deliveryLatitude: Number,
  deliveryLongitude: Number,
  deliveryAddress: String,

  // Status Flow
  status: {
    type: String,
    enum: [
      'ORDER_PLACED',
      'PARTNER_ASSIGNED',
      'PARTNER_AT_BUNK',
      'BUNK_OTP_VERIFIED',
      'FUEL_COLLECTED',
      'OUT_FOR_DELIVERY',
      'CUSTOMER_OTP_VERIFIED',
      'PAYMENT_CONFIRMED',
      'ORDER_COMPLETED',
      'CANCELLED'
    ],
    default: 'ORDER_PLACED',
    index: true
  },

  // OTPs
  bunkOTP: String,
  bunkOTPVerified: { type: Boolean, default: false },
  bunkOTPVerifiedAt: Date,
  customerOTP: String,
  customerOTPVerified: { type: Boolean, default: false },
  customerOTPVerifiedAt: Date,

  // Pricing
  baseAmount: Number,
  deliveryCharge: Number,
  platformFee: Number,
  emergencySurcharge: {
    type: Number,
    default: 0
  },
  totalAmount: Number,

  // Discounts & Offers
  couponCode: String,
  discountAmount: { type: Number, default: 0 },
  finalAmount: Number,

  // Payment
  paymentMethod: {
    type: String,
    enum: ['wallet', 'card', 'upi', 'cash'],
    default: 'wallet'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentId: String,
  paymentVerifiedAt: Date,

  // Emergency
  isEmergency: {
    type: Boolean,
    default: false
  },

  // Tracking
  estimatedDeliveryTime: Number, // in minutes
  actualDeliveryTime: Number,

  // Ratings
  customerRating: Number,
  customerReview: String,
  partnerRating: Number,
  bunkRating: Number,

  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: Date,
  cancelledAt: Date,
  deletedAt: Date // Soft delete
}, { timestamps: true });

// Index for faster queries
OrderSchema.index({ customerId: 1, createdAt: -1 });
OrderSchema.index({ bunkId: 1 });
OrderSchema.index({ partnerId: 1 });
OrderSchema.index({ status: 1 });

module.exports = mongoose.model('Order', OrderSchema);
