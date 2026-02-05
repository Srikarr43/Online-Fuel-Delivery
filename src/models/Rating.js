const mongoose = require('mongoose');

const RatingSchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  bunkId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PetrolBunk',
    required: true,
    index: true
  },
  partnerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Customer Rating for Bunk
  bunkRating: {
    type: Number,
    min: 1,
    max: 5
  },
  bunkReview: String,
  bunkRatedAt: Date,

  // Customer Rating for Partner
  partnerRating: {
    type: Number,
    min: 1,
    max: 5
  },
  partnerReview: String,
  partnerRatedAt: Date,

  // Partner Rating for Customer
  customerRating: {
    type: Number,
    min: 1,
    max: 5
  },
  customerReview: String,
  customerRatedAt: Date,

  // Bunk Rating for Order Quality
  qualityRating: {
    type: Number,
    min: 1,
    max: 5
  },

  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

module.exports = mongoose.model('Rating', RatingSchema);
