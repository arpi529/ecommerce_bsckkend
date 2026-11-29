const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const sendSuccess = require('../utils/response');

const createOrder = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  let order;

  try {
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ user: req.user.id }).session(session);
      if (!cart || cart.items.length === 0) {
        throw new AppError(400, 'Cannot place an order with an empty cart');
      }

      const orderItems = [];
      for (const cartItem of cart.items) {
        const existingProduct = await Product.findById(cartItem.product)
          .select('name')
          .session(session);
        if (!existingProduct) throw new AppError(404, 'A product in your cart no longer exists');

        const product = await Product.findOneAndUpdate(
          { _id: cartItem.product, stock: { $gte: cartItem.quantity } },
          { $inc: { stock: -cartItem.quantity } },
          { new: false, session, runValidators: true }
        );
        if (!product) {
          throw new AppError(400, `Insufficient stock for ${existingProduct.name}`);
        }

        orderItems.push({
          product: product._id,
          name: product.name,
          price: product.price,
          quantity: cartItem.quantity
        });
      }

      const totalAmount = orderItems.reduce(
        (total, item) => total + item.price * item.quantity,
        0
      );
      const createdOrders = await Order.create(
        [{
          customer: req.user.id,
          items: orderItems,
          totalAmount
        }],
        { session }
      );
      order = createdOrders[0];

      cart.items = [];
      await cart.save({ session });
    });
  } finally {
    await session.endSession();
  }

  return sendSuccess(res, 201, 'Order placed successfully', order);
});

const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ customer: req.user.id }).sort({ createdAt: -1 });
  return sendSuccess(res, 200, 'Orders retrieved successfully', orders);
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const allowedStatuses = ['Processing', 'Shipped', 'Delivered'];
  const transitions = {
    Pending: 'Processing',
    Processing: 'Shipped',
    Shipped: 'Delivered'
  };
  const { status } = req.body;

  if (!allowedStatuses.includes(status)) {
    throw new AppError(400, 'Status must be Processing, Shipped, or Delivered');
  }

  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError(404, 'Order not found');
  if (transitions[order.status] !== status) {
    throw new AppError(409, `Cannot transition order from ${order.status} to ${status}`);
  }

  const updatedOrder = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    { $set: { status } },
    { new: true, runValidators: true }
  );
  if (!updatedOrder) throw new AppError(409, 'Order status changed concurrently; retry the request');

  return sendSuccess(res, 200, 'Order status updated successfully', updatedOrder);
});

module.exports = { createOrder, getMyOrders, updateOrderStatus };
