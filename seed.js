require('dotenv').config();

const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const User = require('./models/User');
const Product = require('./models/Product');

const sampleProducts = [
  {
    name: 'Everyday Backpack',
    description: 'A durable backpack for work and travel.',
    price: 49.99,
    category: 'Accessories',
    stock: 25,
    imageUrl: 'https://example.com/images/everyday-backpack.jpg'
  },
  {
    name: 'Wireless Headphones',
    description: 'Comfortable over-ear headphones with clear sound.',
    price: 89.5,
    category: 'Electronics',
    stock: 15,
    imageUrl: 'https://example.com/images/wireless-headphones.jpg'
  },
  {
    name: 'Ceramic Coffee Mug',
    description: 'A 350 ml ceramic mug for everyday coffee.',
    price: 14.25,
    category: 'Home',
    stock: 40,
    imageUrl: 'https://example.com/images/ceramic-coffee-mug.jpg'
  }
];

async function seed() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required');
  }

  await connectDB();
  const email = process.env.ADMIN_EMAIL.toLowerCase();
  const password = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
  await User.findOneAndUpdate(
    { email },
    {
      $set: {
        name: process.env.ADMIN_NAME || 'Store Admin',
        password,
        role: 'admin'
      },
      $setOnInsert: { email }
    },
    { upsert: true, new: true, runValidators: true }
  );

  for (const product of sampleProducts) {
    await Product.findOneAndUpdate(
      { name: product.name },
      { $setOnInsert: product },
      { upsert: true, new: true, runValidators: true }
    );
  }

  console.log(`Seeded admin ${email} and ${sampleProducts.length} sample products.`);
}

seed()
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    const mongoose = require('mongoose');
    await mongoose.disconnect();
  });
