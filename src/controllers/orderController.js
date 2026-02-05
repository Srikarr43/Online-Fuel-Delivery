const Order = require('../models/Order');
const PetrolBunk = require('../models/PetrolBunk');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const OTP = require('../models/OTP');
const Rating = require('../models/Rating');
const { generateOTP } = require('../utils/helpers');
const { v4: uuidv4 } = require('uuid');

// Place order
const placeOrder = async (req, res) => {
  try {
    const customerId = req.user.userId;
    const {
      bunkId,
      fuelType,
      quantity,
      deliveryLatitude,
      deliveryLongitude,
      deliveryAddress,
      isEmergency = false,
      paymentMethod = 'wallet'
    } = req.body;

    // Validation
    if (!bunkId || !fuelType || !quantity || !deliveryLatitude || !deliveryLongitude) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Check bunk
    const bunk = await PetrolBunk.findById(bunkId);
    if (!bunk || bunk.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Bunk not found or inactive'
      });
    }

    // Check fuel availability
    const fuel = fuelType === 'petrol' ? bunk.petrol : bunk.diesel;
    if (!fuel.available || fuel.quantity < quantity) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient fuel quantity'
      });
    }

    // Calculate pricing
    const baseAmount = quantity * fuel.price;
    const deliveryCharge = bunk.deliveryCharge;
    const platformFee = Math.round(baseAmount * (process.env.PLATFORM_FEE_PERCENTAGE || 5) / 100);
    const emergencySurcharge = isEmergency ? Math.round(baseAmount * (process.env.EMERGENCY_SURCHARGE_PERCENTAGE || 20) / 100) : 0;
    const totalAmount = baseAmount + deliveryCharge + platformFee + emergencySurcharge;
    const finalAmount = totalAmount; // No discount for now

    // Create order
    const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const order = new Order({
      orderId,
      customerId,
      bunkId,
      fuelType,
      quantity,
      pricePerLiter: fuel.price,
      deliveryLatitude,
      deliveryLongitude,
      deliveryAddress,
      status: 'ORDER_PLACED',
      baseAmount,
      deliveryCharge,
      platformFee,
      emergencySurcharge,
      totalAmount,
      finalAmount,
      paymentMethod,
      isEmergency,
      estimatedDeliveryTime: 30 // Default estimate
    });

    await order.save();

    // Emit socket event for real-time update
    const io = req.app.get('io');
    io.emit('order:placed', {
      orderId: order._id,
      orderId: order.orderId,
      customerId,
      bunkId,
      status: 'ORDER_PLACED',
      timestamp: new Date()
    });

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      order: {
        id: order._id,
        orderId: order.orderId,
        status: order.status,
        totalAmount: order.finalAmount,
        estimatedDeliveryTime: order.estimatedDeliveryTime
      }
    });
  } catch (error) {
    console.error('Place Order Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to place order',
      error: error.message
    });
  }
};

// Get user orders
const getOrders = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { status, limit = 10, page = 1 } = req.query;

    let query = {
      $or: [
        { customerId: userId },
        { partnerId: userId },
        { bunkId: userId }
      ],
      deletedAt: null
    };

    if (status) {
      query.status = status;
    }

    const skip = (page - 1) * limit;

    const orders = await Order.find(query)
      .populate('customerId', 'firstName lastName phone')
      .populate('bunkId', 'name phone address')
      .populate('partnerId', 'firstName lastName phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
      error: error.message
    });
  }
};

// Get order details
const getOrderDetails = async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.userId;

    const order = await Order.findById(orderId)
      .populate('customerId', 'firstName lastName email phone')
      .populate('bunkId', 'name phone address latitude longitude')
      .populate('partnerId', 'firstName lastName phone');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check authorization
    if (
      order.customerId._id.toString() !== userId &&
      order.partnerId?._id?.toString() !== userId &&
      order.bunkId?.ownerId?.toString?.() !== userId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    res.json({
      success: true,
      order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order details',
      error: error.message
    });
  }
};

// Update order status
const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;
    const userId = req.user.userId;

    const validStatuses = [
      'ORDER_PLACED', 'PARTNER_ASSIGNED', 'PARTNER_AT_BUNK',
      'BUNK_OTP_VERIFIED', 'FUEL_COLLECTED', 'OUT_FOR_DELIVERY',
      'CUSTOMER_OTP_VERIFIED', 'PAYMENT_CONFIRMED', 'ORDER_COMPLETED', 'CANCELLED'
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const oldStatus = order.status;
    order.status = status;

    // Handle status transitions
    if (status === 'ORDER_COMPLETED') {
      order.completedAt = new Date();

      // Update bunk statistics
      const bunk = await PetrolBunk.findById(order.bunkId);
      if (bunk) {
        bunk.totalOrders += 1;
        bunk.totalRevenue += order.finalAmount;
        await bunk.save();
      }

      // Process payment if not done
      if (order.paymentStatus === 'pending') {
        await processOrderPayment(order);
      }
    }

    if (status === 'CANCELLED') {
      order.cancelledAt = new Date();
      // Refund if payment was done
      if (order.paymentStatus === 'completed') {
        await refundOrder(order);
      }
    }

    await order.save();

    // Emit socket event
    const io = req.app.get('io');
    io.emit('order:status_updated', {
      orderId: order._id,
      orderId: order.orderId,
      oldStatus,
      newStatus: status,
      timestamp: new Date()
    });

    res.json({
      success: true,
      message: 'Order status updated',
      order: {
        id: order._id,
        status: order.status
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update order status',
      error: error.message
    });
  }
};

// Verify OTP for bunk collection
const verifyBunkOTP = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { otp } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.bunkOTP !== otp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP'
      });
    }

    order.bunkOTPVerified = true;
    order.bunkOTPVerifiedAt = new Date();
    order.status = 'BUNK_OTP_VERIFIED';
    await order.save();

    // Emit socket event
    const io = req.app.get('io');
    io.emit('order:otp_verified', {
      orderId: order._id,
      otpType: 'bunk',
      timestamp: new Date()
    });

    res.json({
      success: true,
      message: 'OTP verified successfully',
      order: {
        id: order._id,
        status: order.status
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'OTP verification failed',
      error: error.message
    });
  }
};

// Verify OTP for delivery
const verifyDeliveryOTP = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { otp } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.customerOTP !== otp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP'
      });
    }

    order.customerOTPVerified = true;
    order.customerOTPVerifiedAt = new Date();
    order.status = 'CUSTOMER_OTP_VERIFIED';
    await order.save();

    // Emit socket event
    const io = req.app.get('io');
    io.emit('order:otp_verified', {
      orderId: order._id,
      otpType: 'delivery',
      timestamp: new Date()
    });

    res.json({
      success: true,
      message: 'Delivery OTP verified',
      order: {
        id: order._id,
        status: order.status
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'OTP verification failed',
      error: error.message
    });
  }
};

// Helper: Process payment
async function processOrderPayment(order) {
  try {
    // Check wallet balance
    const wallet = await Wallet.findOne({ userId: order.customerId });
    if (!wallet || wallet.balance < order.finalAmount) {
      order.paymentStatus = 'failed';
      return;
    }

    // Deduct from wallet
    wallet.balance -= order.finalAmount;
    wallet.totalUsed += order.finalAmount;
    await wallet.save();

    // Create transaction record
    await WalletTransaction.create({
      walletId: wallet._id,
      userId: order.customerId,
      type: 'debit',
      amount: order.finalAmount,
      description: `Fuel delivery order ${order.orderId}`,
      orderId: order._id,
      balanceBefore: wallet.balance + order.finalAmount,
      balanceAfter: wallet.balance,
      status: 'completed'
    });

    order.paymentStatus = 'completed';
    order.paymentVerifiedAt = new Date();
  } catch (error) {
    console.error('Payment processing error:', error.message);
    order.paymentStatus = 'failed';
  }
}

// Helper: Refund order
async function refundOrder(order) {
  try {
    const wallet = await Wallet.findOne({ userId: order.customerId });
    if (!wallet) return;

    wallet.balance += order.finalAmount;
    wallet.totalRefunded += order.finalAmount;
    await wallet.save();

    await WalletTransaction.create({
      walletId: wallet._id,
      userId: order.customerId,
      type: 'refund',
      amount: order.finalAmount,
      description: `Refund for cancelled order ${order.orderId}`,
      orderId: order._id,
      balanceBefore: wallet.balance - order.finalAmount,
      balanceAfter: wallet.balance,
      status: 'completed'
    });

    order.paymentStatus = 'refunded';
  } catch (error) {
    console.error('Refund processing error:', error.message);
  }
}

module.exports = {
  placeOrder,
  getOrders,
  getOrderDetails,
  updateOrderStatus,
  verifyBunkOTP,
  verifyDeliveryOTP,
  processOrderPayment,
  refundOrder
};
