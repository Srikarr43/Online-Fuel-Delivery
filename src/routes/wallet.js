const express = require('express');
const router = express.Router();
const walletController = require('../controllers/walletController');
const { authMiddleware } = require('../middlewares/auth');

// All wallet routes require authentication
router.use(authMiddleware);

router.get('/', walletController.getWallet);
router.get('/transactions', walletController.getTransactions);
router.post('/add-money', walletController.addMoney);
router.get('/stats', walletController.getStats);

module.exports = router;
