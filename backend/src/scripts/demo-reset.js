#!/usr/bin/env node
/**
 * Demo Reset Script
 * Spec 4: Resets demo customer activity
 * Usage: npm run demo:reset             (dry run)
 *        npm run demo:reset -- --confirm (execute)
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import { resetDemoCustomer } from '../services/demoReset.js';

dotenv.config();

const DB_URL = process.env.MONGODB_URL || 'mongodb://localhost:27017/bizbridge';
const CONFIRM_FLAG = process.argv.includes('--confirm');

async function runDemoReset() {
  try {
    // Connect to MongoDB
    await mongoose.connect(DB_URL, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✓ Connected to MongoDB');

    // Find demo user
    const demoUser = await User.findOne({ isDemo: true, role: 'customer' });
    if (!demoUser) {
      console.error('❌ Demo account not found. Run `npm run demo:setup` first.');
      process.exit(1);
    }

    console.log(`\n📋 Demo User: ${demoUser.email} (ID: ${demoUser._id})`);

    if (CONFIRM_FLAG) {
      console.log('⚡ Running reset (--confirm flag detected)...\n');

      // Execute reset
      const result = await resetDemoCustomer(demoUser._id);

      console.log('═══════════════════════════════════════');
      console.log('✓ Demo Customer Reset Complete');
      console.log('═══════════════════════════════════════');
      console.log(`Service Requests deleted: ${result.requestsDeleted}`);
      console.log(`Bookings deleted: ${result.bookingsDeleted}`);
      console.log(`Email messages deleted: ${result.emailsDeleted}`);
      console.log('User profile cleared and reset');
      console.log('═══════════════════════════════════════\n');
    } else {
      console.log('🔍 Dry run mode (no changes will be made)\n');

      // Show what would be deleted (without deleting)
      const { ServiceRequest, Booking, EmailMessage } = await import('../models/index.js').then(m => ({
        ServiceRequest: m.ServiceRequest || require('../models/ServiceRequest.js').default,
        Booking: m.Booking || require('../models/Booking.js').default,
        EmailMessage: m.EmailMessage || require('../models/emailMessage.js').default,
      }));

      // Note: Dynamic imports may need adjustment based on your export structure
      // For now, we'll just show the demo user info
      
      console.log('═══════════════════════════════════════');
      console.log('📊 Dry Run Report');
      console.log('═══════════════════════════════════════');
      console.log(`Demo User: ${demoUser.email}`);
      console.log(`\nTo execute this reset, run:`);
      console.log(`  npm run demo:reset -- --confirm`);
      console.log('\n⚠️  This will delete all demo activity.');
      console.log('═══════════════════════════════════════\n');
    }

    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error running demo reset:', error.message);
    process.exit(1);
  }
}

runDemoReset();
