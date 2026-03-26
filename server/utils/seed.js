const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const User = require('../models/User');
const { mongoUri } = require('../config/env');

/**
 * Seed script — creates test users for development.
 * Run: npm run seed (from project root)
 */
const seedUsers = [
  {
    name: 'Test Customer',
    email: 'customer@test.com',
    password: 'password123',
    role: 'customer',
  },
  {
    name: 'Agent Smith',
    email: 'agent@test.com',
    password: 'password123',
    role: 'agent',
    isOnline: true,
  },
  {
    name: 'Agent Johnson',
    email: 'agent2@test.com',
    password: 'password123',
    role: 'agent',
    isOnline: false,
  },
];

const seed = async () => {
  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Clear existing users
    await User.deleteMany({});
    console.log('Cleared existing users');

    // Create seed users
    for (const userData of seedUsers) {
      const user = await User.create(userData);
      console.log(`  Created ${user.role}: ${user.email}`);
    }

    console.log('\n✅ Seed complete!');
    console.log('  Customer login: customer@test.com / password123');
    console.log('  Agent login:    agent@test.com / password123');

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error.message);
    process.exit(1);
  }
};

seed();
