const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');

// Get wallet balance
exports.getWallet = async (req, res) => {
  try {
    const userId = req.user.userId;

    let wallet = await Wallet.findOne({ userId });

    if (!wallet) {
      wallet = new Wallet({ userId, balance: 0 });
      await wallet.save();
    }

    res.json({
      success: true,
      wallet: {
        id: wallet._id,
        userId: wallet.userId,
        balance: wallet.balance,
        totalAdded: wallet.totalAdded,
        totalUsed: wallet.totalUsed,
        totalRefunded: wallet.totalRefunded,
        status: wallet.status
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch wallet',
      error: error.message
    });
  }
};

// Get wallet transactions
exports.getTransactions = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { limit = 20, page = 1, type } = req.query;

    let query = { userId };

    if (type) {
      query.type = type;
    }

    const skip = (page - 1) * limit;

    const transactions = await WalletTransaction.find(query)
      .populate('orderId', 'orderId status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await WalletTransaction.countDocuments(query);

    res.json({
      success: true,
      transactions,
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
      message: 'Failed to fetch transactions',
      error: error.message
    });
  }
};

// Add money to wallet
exports.addMoney = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { amount, paymentMethodId } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid amount'
      });
    }

    let wallet = await Wallet.findOne({ userId });

    if (!wallet) {
      wallet = new Wallet({ userId, balance: 0 });
    }

    const balanceBefore = wallet.balance;
    wallet.balance += amount;
    wallet.totalAdded += amount;
    await wallet.save();

    // Create transaction
    const transaction = await WalletTransaction.create({
      walletId: wallet._id,
      userId,
      type: 'credit',
      amount,
      description: 'Money added to wallet',
      paymentId: paymentMethodId,
      balanceBefore,
      balanceAfter: wallet.balance,
      status: 'completed'
    });

    // Emit socket event
    const io = req.app.get('io');
    io.emit('wallet:updated', {
      userId,
      balance: wallet.balance,
      transaction: transaction,
      timestamp: new Date()
    });

    res.json({
      success: true,
      message: 'Money added successfully',
      wallet: {
        balance: wallet.balance,
        totalAdded: wallet.totalAdded
      },
      transaction
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to add money',
      error: error.message
    });
  }
};

// Get wallet statistics
exports.getStats = async (req, res) => {
  try {
    const userId = req.user.userId;

    const wallet = await Wallet.findOne({ userId });

    if (!wallet) {
      return res.json({
        success: true,
        stats: {
          balance: 0,
          totalAdded: 0,
          totalUsed: 0,
          totalRefunded: 0,
          net: 0
        }
      });
    }

    const net = wallet.totalAdded - wallet.totalUsed + wallet.totalRefunded;

    const monthlySpend = await WalletTransaction.aggregate([
      {
        $match: {
          userId: userId,
          type: 'debit',
          createdAt: {
            $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' }
        }
      }
    ]);

    res.json({
      success: true,
      stats: {
        balance: wallet.balance,
        totalAdded: wallet.totalAdded,
        totalUsed: wallet.totalUsed,
        totalRefunded: wallet.totalRefunded,
        net,
        monthlySpend: monthlySpend[0]?.total || 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
};
