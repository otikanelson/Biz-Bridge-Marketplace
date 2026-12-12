#!/usr/bin/env node

/**
 * Verify a user's email manually
 * Usage: npm run user:verify -- --email someone@example.com
 */

import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/user.js';

dotenv.config();

// Parse arguments
function parseArgs(argv) {
  const args = {
    email: null,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--email' && i + 1 < argv.length) {
      args.email = argv[++i];
    }
  }

  return args;
}

// Main
async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!args.email) {
    console.error('[ERROR] --email parameter is required');
    console.error('Usage: npm run user:verify -- --email someone@example.com');
    process.exit(1);
  }

  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('[ERROR] MONGODB_URI or MONGO_URI not set in environment');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('[OK] Connected to MongoDB');

    const dbName = mongoose.connection.name;
    const dbHost = mongoose.connection.host;
    console.log(`[INFO] Database: ${dbName} @ ${dbHost}\n`);

    // Find and verify user
    const user = await User.findOne({ email: args.email.toLowerCase() });

    if (!user) {
      console.log(`[INFO] User not found: ${args.email}`);
      process.exit(0);
    }

    if (user.emailVerifiedAt) {
      console.log(`[INFO] User ${args.email} is already verified (${user.emailVerifiedAt})`);
    } else {
      user.emailVerifiedAt = new Date();
      user.emailVerification = undefined;
      await user.save();
      console.log(`[OK] User ${args.email} is now verified`);
      console.log(`[INFO] Email verified at: ${user.emailVerifiedAt.toISOString()}`);
    }

    await mongoose.connection.close();
  } catch (error) {
    console.error('[ERROR]', error.message);
    if (error.stack) console.error(error.stack);
    process.exit(1);
  }
}

main();
