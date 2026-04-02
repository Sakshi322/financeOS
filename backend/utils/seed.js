const mongoose = require('mongoose');
const User = require('../models/User');
const Record = require('../models/Record');
require('dotenv').config();

const CATEGORIES = ['salary', 'freelance', 'investment', 'food', 'transport', 'utilities', 'healthcare', 'entertainment', 'shopping', 'other'];

const users = [
  { name: 'Admin User', email: 'admin@demo.com', password: 'admin123', role: 'admin' },
  { name: 'Jane Analyst', email: 'analyst@demo.com', password: 'analyst123', role: 'analyst' },
  { name: 'Bob Viewer', email: 'viewer@demo.com', password: 'viewer123', role: 'viewer' },
];

const generateRecords = (adminId) => {
  const records = [];
  const now = new Date();

  for (let i = 0; i < 50; i++) {
    const type = Math.random() > 0.4 ? 'expense' : 'income';
    const date = new Date(now.getFullYear(), now.getMonth() - Math.floor(Math.random() * 6), Math.floor(Math.random() * 28) + 1);
    records.push({
      title: type === 'income' ? `Income Entry ${i + 1}` : `Expense Entry ${i + 1}`,
      amount: parseFloat((Math.random() * 5000 + 100).toFixed(2)),
      type,
      category: CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)],
      date,
      notes: `Auto-generated record for demo purposes.`,
      createdBy: adminId,
    });
  }
  return records;
};

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    await User.deleteMany({});
    await Record.deleteMany({});
    console.log('Cleared existing data');

    const createdUsers = await User.create(users);
    const admin = createdUsers.find((u) => u.role === 'admin');

    const records = generateRecords(admin._id);
    await Record.insertMany(records);

    console.log(`✅ Seeded ${createdUsers.length} users and ${records.length} records`);
    console.log('\nDemo accounts:');
    console.log('  Admin  → admin@demo.com / admin123');
    console.log('  Analyst→ analyst@demo.com / analyst123');
    console.log('  Viewer → viewer@demo.com / viewer123\n');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seed();
