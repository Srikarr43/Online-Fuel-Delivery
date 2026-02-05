const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authMiddleware } = require('../middlewares/auth');

// All order routes require authentication
router.use(authMiddleware);

router.post('/', orderController.placeOrder);
router.get('/', orderController.getOrders);
router.get('/:orderId', orderController.getOrderDetails);
router.put('/:orderId/status', orderController.updateOrderStatus);
router.post('/:orderId/verify-bunk-otp', orderController.verifyBunkOTP);
router.post('/:orderId/verify-delivery-otp', orderController.verifyDeliveryOTP);

module.exports = router;
