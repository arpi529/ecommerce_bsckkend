require('dotenv').config();

const express = require('express');
const connectDB = require('./config/db');
const AppError = require('./utils/AppError');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/health', (req, res) => {
  res.json({ success: true, message: 'API is healthy', data: null });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

app.use((req, res, next) => next(new AppError(404, 'Route not found')));
app.use(errorHandler);

async function startServer() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required');

  await connectDB();
  const port = Number(process.env.PORT) || 5000;
  app.listen(port, () => console.log(`API listening on port ${port}`));
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Failed to start API:', error);
    process.exitCode = 1;
  });
}

module.exports = app;
