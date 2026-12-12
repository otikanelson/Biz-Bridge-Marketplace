#!/usr/bin/env node
/**
 * Demo Customer Account Setup Script
 * Spec 4: Creates or verifies a shared demo customer account
 * Idempotent: safe to run multiple times
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import crypto from 'crypto';
import User from '../models/User.js';

dotenv.config();

const DEMO_CUSTOMER_EMAIL = process.env.DEMO_CUSTOMER_EMAIL || 'demo.customer@bizbridge.local';
const DB_URL = process.env.MONGODB_URL || 'mongodb://localhost:27017/bizbridge';

async function setupDemoCustomer() {
  try {
    // Connect to MongoDB
    await mongoose.connect(DB_URL, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✓ Connected to MongoDB');

    // Look for existing demo account
    let demoUser = await User.findOne({ email: DEMO_CUSTOMER_EMAIL });

    if (!demoUser) {
      // Create new demo account
      const randomPassword = crypto.randomBytes(32).toString('hex');

      demoUser = new User({
        email: DEMO_CUSTOMER_EMAIL,
        username: 'demo_customer',
        password: randomPassword, // Will be hashed by pre-hook
        role: 'customer',
        fullName: 'Demo Customer',
        isDemo: true,
        emailVerifiedAt: new Date(),
        customerLocation: {
          city: 'Lagos',
          state: 'Lagos',
          lga: 'Ikeja',
        },
        profileImage: null,
      });

      await demoUser.save();
      console.log('✓ Demo customer account created');
    } else {
      // Verify existing account
      if (!demoUser.isDemo) {
        demoUser.isDemo = true;
        await demoUser.save();
        console.log('✓ Set isDemo flag on existing account');
      }

      if (demoUser.role !== 'customer') {
        throw new Error(`Demo account exists but role is '${demoUser.role}', expected 'customer'`);
      }

      if (!demoUser.emailVerifiedAt) {
        demoUser.emailVerifiedAt = new Date();
        await demoUser.save();
        console.log('✓ Email verified on existing demo account');
      } else {
        console.log('✓ Demo customer account already set up and verified');
      }
    }

    // Extract host from connection
    const host = new URL(DB_URL).hostname;

    // Output results
    console.log('');
    console.log('═══════════════════════════════════════');
    console.log('Demo Customer Account Setup Complete');
    console.log('═══════════════════════════════════════');
    console.log(`Email:    ${DEMO_CUSTOMER_EMAIL}`);
    console.log(`ID:       ${demoUser._id}`);
    console.log(`Role:     ${demoUser.role}`);
    console.log(`Verified: ${!!demoUser.emailVerifiedAt}`);
    console.log(`Database: ${host}`);
    console.log('');
    console.log('Next steps:');
    console.log('1. Set DEMO_LOGIN_ENABLED=true in backend/.env');
    console.log('2. Deploy or restart server');
    console.log('3. Try "Try as a customer" button on Home or Login page');
    console.log('═══════════════════════════════════════');

    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error setting up demo customer:', error.message);
    if (error.code === 11000) {
      console.error('   (This may be a duplicate key error; ensure the email is unique)');
    }
    process.exit(1);
  }
}

setupDemoCustomer();
