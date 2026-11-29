const express = require('express');
const { body } = require('express-validator');
const {
  createOrder,
  getMyOrders,
  updateOrderStatus
} = require('../controllers/orderController');
const { authenticate, authorize } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router.post('/', authenticate, authorize('customer'), createOrder);
router.get('/my-orders', authenticate, authorize('customer'), getMyOrders);
router.patch(
  '/:id/status',
  authenticate,
  authorize('admin'),
  validateObjectId('id'),
  body('status').isString().withMessage('Status is required'),
  validateRequest,
  updateOrderStatus
);

module.exports = router;
