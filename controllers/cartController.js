const Cart = require('../models/Cart');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const sendSuccess = require('../utils/response');

const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOneAndUpdate(
    { user: req.user.id },
    { $setOnInsert: { user: req.user.id, items: [] } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).populate('items.product');

  const items = cart.items.map((item) => ({
    product: item.product,
    quantity: item.quantity,
    subtotal: item.product ? item.product.price * item.quantity : null
  }));
  const total = items.reduce((sum, item) => sum + (item.subtotal || 0), 0);

  return sendSuccess(res, 200, 'Cart retrieved successfully', { items, total });
});

const addCartItem = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;
  const product = await Product.findById(productId);
  if (!product) throw new AppError(404, 'Product not found');

  const cart = await Cart.findOne({ user: req.user.id }) || new Cart({ user: req.user.id });
  const existingItem = cart.items.find((item) => item.product.toString() === productId);
  const newQuantity = (existingItem ? existingItem.quantity : 0) + quantity;

  if (newQuantity > product.stock) {
    throw new AppError(400, `Requested quantity exceeds available stock (${product.stock})`);
  }

  if (existingItem) {
    existingItem.quantity = newQuantity;
  } else {
    cart.items.push({ product: product._id, quantity });
  }
  await cart.save();

  return sendSuccess(res, 200, 'Item added to cart', { productId, quantity: newQuantity });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;
  const product = await Product.findById(productId);
  if (!product) throw new AppError(404, 'Product not found');
  if (quantity > product.stock) {
    throw new AppError(400, `Requested quantity exceeds available stock (${product.stock})`);
  }

  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) throw new AppError(404, 'Cart item not found');
  const item = cart.items.find((entry) => entry.product.toString() === productId);
  if (!item) throw new AppError(404, 'Cart item not found');

  item.quantity = quantity;
  await cart.save();
  return sendSuccess(res, 200, 'Cart item updated', { productId, quantity });
});

const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) throw new AppError(404, 'Cart item not found');
  const originalLength = cart.items.length;
  cart.items = cart.items.filter((item) => item.product.toString() !== req.params.productId);
  if (cart.items.length === originalLength) throw new AppError(404, 'Cart item not found');
  await cart.save();
  return sendSuccess(res, 200, 'Cart item removed', { productId: req.params.productId });
});

module.exports = { getCart, addCartItem, updateCartItem, removeCartItem };
