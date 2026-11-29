const express = require('express');
const { body } = require('express-validator');
const {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem
} = require('../controllers/cartController');
const { authenticate, authorize } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();
router.use(authenticate, authorize('customer'));

router.get('/', getCart);
router.post(
  '/',
  [
    body('productId').isMongoId().withMessage('A valid productId is required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be a positive integer'),
    validateRequest
  ],
  addCartItem
);
router.put(
  '/:productId',
  validateObjectId('productId'),
  [
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be a positive integer'),
    validateRequest
  ],
  updateCartItem
);
router.delete('/:productId', validateObjectId('productId'), removeCartItem);

module.exports = router;
