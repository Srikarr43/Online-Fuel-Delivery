const mongoose = require('mongoose');

const PetrolBunkSchema = new mongoose.Schema({
  // Basic Info
  name: {
    type: String,
    required: true,
    trim: true
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Location
  address: {
    type: String,
    required: true
  },
  city: {
    type: String,
    required: true
  },
  state: {
    type: String,
    required: true
  },
  pincode: {
    type: String,
    required: true
  },
  latitude: {
    type: Number,
    required: true
  },
  longitude: {
    type: Number,
    required: true
  },

  // Contact
  phone: {
    type: String,
    required: true,
    match: [/^[0-9]{10}$/, 'Invalid phone number']
  },
  email: {
    type: String,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Invalid email']
  },

  // Business Hours
  openingTime: {
    type: String,
    default: '06:00'
  },
  closingTime: {
    type: String,
    default: '22:00'
  },
  is24x7: {
    type: Boolean,
    default: false
  },

  // Status
  status: {
    type: String,
    enum: ['active', 'inactive', 'closed', 'deleted'],
    default: 'active'
  },
  isOnline: {
    type: Boolean,
    default: true
  },

  // Fuel Inventory
  petrol: {
    available: { type: Boolean, default: true },
    quantity: { type: Number, default: 5000 }, // in liters
    price: { type: Number, required: true },
    density: { type: Number, default: 0.745 }, // kg/liter
    lastUpdated: { type: Date, default: Date.now }
  },
  diesel: {
    available: { type: Boolean, default: true },
    quantity: { type: Number, default: 5000 },
    price: { type: Number, required: true },
    density: { type: Number, default: 0.835 },
    lastUpdated: { type: Date, default: Date.now }
  },

  // Ratings & Reviews
  averageRating: {
    type: Number,
    default: 4.5,
    min: 0,
    max: 5
  },
  totalDeliveries: {
    type: Number,
    default: 0
  },
  reliabilityScore: {
    type: Number,
    default: 100,
    min: 0,
    max: 100
  },

  // Pricing
  deliveryCharge: {
    type: Number,
    default: 50
  },
  platformFee: {
    type: Number,
    default: 0 // Calculated as percentage
  },

  // Documents
  licenseNumber: String,
  licenseExpiry: Date,
  gstNumber: String,
  panNumber: String,

  // Bank Details
  bankName: String,
  accountNumber: String,
  ifscCode: String,

  // Metadata
  totalOrders: {
    type: Number,
    default: 0
  },
  totalRevenue: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  deletedAt: Date // Soft delete
}, { timestamps: true });

// Index for faster queries
PetrolBunkSchema.index({ city: 1, status: 1 });
PetrolBunkSchema.index({ latitude: 1, longitude: 1 });
PetrolBunkSchema.index({ ownerId: 1 });

module.exports = mongoose.model('PetrolBunk', PetrolBunkSchema);
