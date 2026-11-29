const express = require('express');
const { body, query } = require('express-validator');
const {
  createProduct,
  listProducts,
  getProduct,
  updateProduct,
  deleteProduct
} = require('../controllers/productController');
const { authenticate, authorize } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

const createProductValidation = [
  body('name').isString().trim().notEmpty().withMessage('Name is required'),
  body('description').optional().isString().withMessage('Description must be a string'),
  body('price').isFloat({ gt: 0 }).withMessage('Price must be greater than zero'),
  body('category').isString().trim().notEmpty().withMessage('Category is required'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('imageUrl').optional().isString().withMessage('Image URL must be a string'),
  validateRequest
];

const updateProductValidation = [
  body('name').optional().isString().trim().notEmpty().withMessage('Name cannot be empty'),
  body('description').optional().isString().withMessage('Description must be a string'),
  body('price').optional().isFloat({ gt: 0 }).withMessage('Price must be greater than zero'),
  body('category').optional().isString().trim().notEmpty().withMessage('Category cannot be empty'),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('imageUrl').optional().isString().withMessage('Image URL must be a string'),
  validateRequest
];

router.get(
  '/',
  [
    query('search').optional().isString().withMessage('Search must be a string'),
    query('category').optional().isString().withMessage('Category must be a string'),
    query('minPrice').optional().isFloat({ min: 0 }).withMessage('minPrice must be non-negative'),
    query('maxPrice').optional().isFloat({ min: 0 }).withMessage('maxPrice must be non-negative'),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    validateRequest
  ],
  listProducts
);
router.get('/:id', validateObjectId('id'), getProduct);
router.post('/', authenticate, authorize('admin'), createProductValidation, createProduct);
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  validateObjectId('id'),
  updateProductValidation,
  updateProduct
);
router.delete('/:id', authenticate, authorize('admin'), validateObjectId('id'), deleteProduct);

module.exports = router;
