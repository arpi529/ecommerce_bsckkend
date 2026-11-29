const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const sendSuccess = require('../utils/response');

function allowedProductFields(body) {
  const fields = ['name', 'description', 'price', 'category', 'stock', 'imageUrl'];
  return fields.reduce((result, field) => {
    if (body[field] !== undefined) result[field] = body[field];
    return result;
  }, {});
}

const createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(allowedProductFields(req.body));
  return sendSuccess(res, 201, 'Product created successfully', product);
});

const listProducts = asyncHandler(async (req, res) => {
  const page = Number.parseInt(req.query.page, 10) || 1;
  const limit = Number.parseInt(req.query.limit, 10) || 10;
  const filter = {};

  if (req.query.search) {
    const search = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: search }, { description: search }];
  }
  if (req.query.category) {
    filter.category = new RegExp(`^${escapeRegex(req.query.category)}$`, 'i');
  }

  const price = {};
  if (req.query.minPrice !== undefined) price.$gte = Number(req.query.minPrice);
  if (req.query.maxPrice !== undefined) price.$lte = Number(req.query.maxPrice);
  if (Object.keys(price).length) filter.price = price;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter)
  ]);

  return sendSuccess(res, 200, 'Products retrieved successfully', {
    products,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError(404, 'Product not found');
  return sendSuccess(res, 200, 'Product retrieved successfully', product);
});

const updateProduct = asyncHandler(async (req, res) => {
  const fields = allowedProductFields(req.body);
  if (Object.keys(fields).length === 0) {
    throw new AppError(400, 'At least one product field is required');
  }
  const product = await Product.findByIdAndUpdate(req.params.id, fields, {
    new: true,
    runValidators: true
  });
  if (!product) throw new AppError(404, 'Product not found');
  return sendSuccess(res, 200, 'Product updated successfully', product);
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new AppError(404, 'Product not found');
  return sendSuccess(res, 200, 'Product deleted successfully', product);
});

module.exports = {
  createProduct,
  listProducts,
  getProduct,
  updateProduct,
  deleteProduct
};
