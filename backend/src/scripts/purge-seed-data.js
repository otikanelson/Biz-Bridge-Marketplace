#!/usr/bin/env node

/**
 * Purge seed data from MongoDB
 * Usage:
 *   npm run data:purge -- --list                          # list all users
 *   npm run data:purge                                    # dry run
 *   npm run data:purge -- --confirm                       # execute
 *   npm run data:purge -- --email test@x.com --confirm    # extra targets
 */

import dotenv from "dotenv";
import mongoose from "mongoose";
import { buildPurgePlan, formatPlanSummary } from "./lib/purgePlan.js";

// Load env
dotenv.config();

// Known seed accounts
const KNOWN_SEED_ACCOUNTS = [
  "adebayo@bizzbridge.com",
  "ngozi@bizzbridge.com",
  "fatima@bizzbridge.com",
  "chidi@bizzbridge.com",
  "amaka@bizzbridge.com",
  "chioma@example.com",
  "yusuf@example.com",
];

// Parse CLI arguments
function parseArgs(argv) {
  const args = {
    list: false,
    confirm: false,
    keepAdverts: false,
    includeKnownSeeds: true,
    allowAdmin: false,
    emails: [],
    ids: [],
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === "--list") {
      args.list = true;
    } else if (arg === "--confirm") {
      args.confirm = true;
    } else if (arg === "--keep-adverts") {
      args.keepAdverts = true;
    } else if (arg === "--allow-admin") {
      args.allowAdmin = true;
    } else if (arg === "--include-known-seeds=false") {
      args.includeKnownSeeds = false;
    } else if (arg === "--email" && i + 1 < argv.length) {
      args.emails.push(argv[++i]);
    } else if (arg === "--id" && i + 1 < argv.length) {
      args.ids.push(argv[++i]);
    }
  }

  return args;
}

// Import models
function importModels() {
  return import("./../../src/models/user.js")
    .then((m) => m.default)
    .then((User) => {
      return Promise.all([
        import("./../../src/models/service.js").then((m) => m.default),
        import("./../../src/models/serviceRequest.js").then((m) => m.default),
        import("./../../src/models/booking.js").then((m) => m.default),
      ]).then(([Service, ServiceRequest, Booking]) => {
        return { User, Service, ServiceRequest, Booking };
      });
    });
}

// Main execution
async function main() {
  const args = parseArgs(process.argv.slice(2));

  // Connect to MongoDB
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!mongoUri) {
    console.error("[ERROR] MONGODB_URI or MONGO_URI not set in environment");
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log("[OK] Connected to MongoDB");

    // Print database info
    const dbName = mongoose.connection.name;
    const dbHost = mongoose.connection.host;
    const dbUri =
      process.env.MONGODB_URI ||
      process.env.MONGO_URI ||
      "mongodb://localhost:27017";
    console.log(`\n[INFO] Database: ${dbName} @ ${dbHost}`);
    console.log(`[INFO] URI: ${dbUri.replace(/\/\/.+@/, "//***@")}\n`);

    // Import models
    const { User, Service, ServiceRequest, Booking } = await importModels();

    // Load data
    console.log("Loading data from database...");
    const [users, services, requests, bookings] = await Promise.all([
      User.find({}),
      Service.find({}),
      ServiceRequest.find({}),
      Booking.find({}),
    ]);

    console.log(
      `Loaded: ${users.length} users, ${services.length} services, ${requests.length} requests, ${bookings.length} bookings\n`,
    );

    // Handle --list mode
    if (args.list) {
      printUserTable(users);
      await mongoose.connection.close();
      return;
    }

    // Build target list
    const targetEmails = new Set();
    const targetIds = new Set();

    if (args.includeKnownSeeds) {
      KNOWN_SEED_ACCOUNTS.forEach((email) => {
        targetEmails.add(email.toLowerCase());
      });
    }

    args.emails.forEach((email) => {
      targetEmails.add(email.toLowerCase());
    });

    args.ids.forEach((id) => {
      targetIds.add(id);
    });

    // Find target users
    const targetUsers = users.filter((u) => {
      return (
        targetEmails.has(u.email.toLowerCase()) || targetIds.has(String(u._id))
      );
    });

    console.log(`Target users: ${targetUsers.length}`);
    if (targetUsers.length === 0) {
      console.log("No target users found.");
      if (!args.confirm) {
        console.log(
          "\nUse --email or --id to add targets, or --list to see all accounts.",
        );
      } else {
        console.error("[ERROR] Cannot --confirm with empty target list");
        process.exit(1);
      }
      await mongoose.connection.close();
      return;
    }

    // Check for admin accounts
    const adminTargets = targetUsers.filter((u) => u.role === "admin");
    if (adminTargets.length > 0 && !args.allowAdmin) {
      console.error("[ERROR] Target list includes admin accounts:");
      adminTargets.forEach((u) => console.error(`  - ${u.email}`));
      console.error("Use --allow-admin to permit deletion of admin accounts");
      process.exit(1);
    }

    // Build plan
    const plan = buildPurgePlan({
      users: targetUsers,
      services,
      requests,
      bookings,
    });

    // Print plan
    console.log(formatPlanSummary(plan, users, services, requests));

    // Handle seeded adverts
    if (!args.keepAdverts) {
      const seedAdverts = services.filter(
        (s) =>
          !plan.serviceIds.includes(String(s._id)) && s.richContent?.seeded,
      );
      if (seedAdverts.length > 0) {
        console.log(`[INFO] Seeded adverts to clear: ${seedAdverts.length}`);
        seedAdverts.slice(0, 5).forEach((s) => {
          console.log(`  - ${s.title}`);
        });
        if (seedAdverts.length > 5) {
          console.log(`  ... and ${seedAdverts.length - 5} more`);
        }
        console.log();
      }
    }

    if (args.confirm) {
      console.log("[INFO] Executing purge...\n");
      await executePurge({
        User,
        Service,
        ServiceRequest,
        Booking,
        plan,
        keepAdverts: args.keepAdverts,
      });
      console.log("[OK] Purge completed successfully");
    } else {
      console.log("[INFO] This is a dry run. Use --confirm to execute.");
    }

    await mongoose.connection.close();
  } catch (error) {
    console.error("[ERROR]", error.message);
    if (error.stack) console.error(error.stack);
    process.exit(1);
  }
}

function printUserTable(users) {
  console.log("[INFO] All Users\n");

  if (users.length === 0) {
    console.log("No users found.");
    return;
  }

  // Build rows
  const rows = users.map((u) => {
    const isSeed = KNOWN_SEED_ACCOUNTS.some(
      (email) => email.toLowerCase() === u.email.toLowerCase(),
    );
    const seedMark = isSeed ? " [seed]" : "";
    return {
      email: u.email + seedMark,
      role: u.role || "customer",
      name: u.fullName || u.businessName || "-",
      created: new Date(u.createdAt).toLocaleDateString(),
      services: Array.isArray(u.services) ? u.services.length : 0,
      requests: 0, // Would need to count from requests collection
      bookings: Array.isArray(u.bookingHistory) ? u.bookingHistory.length : 0,
    };
  });

  // Print table
  const headers = ["Email", "Role", "Name", "Created", "Services", "Bookings"];
  const colWidths = headers.map((h, i) =>
    Math.max(
      h.length,
      Math.max(...rows.map((r) => String(Object.values(r)[i]).length)),
    ),
  );

  // Print header
  console.log(headers.map((h, i) => h.padEnd(colWidths[i])).join("  "));
  console.log(headers.map((_, i) => "-".repeat(colWidths[i])).join("  "));

  // Print rows
  rows.forEach((r) => {
    const values = [r.email, r.role, r.name, r.created, r.services, r.bookings];
    console.log(
      values.map((v, i) => String(v).padEnd(colWidths[i])).join("  "),
    );
  });

  console.log();
}

async function executePurge({
  User,
  Service,
  ServiceRequest,
  Booking,
  plan,
  keepAdverts,
}) {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      // 1. Delete bookings
      if (plan.bookingIds.length > 0) {
        const result = await Booking.deleteMany(
          { _id: { $in: plan.bookingIds } },
          { session },
        );
        console.log(`  [+] Deleted ${result.deletedCount} bookings`);
      }

      // 2. Delete requests
      if (plan.requestIds.length > 0) {
        const result = await ServiceRequest.deleteMany(
          { _id: { $in: plan.requestIds } },
          { session },
        );
        console.log(`  [+] Deleted ${result.deletedCount} service requests`);
      }

      // 3. Delete services
      if (plan.serviceIds.length > 0) {
        const result = await Service.deleteMany(
          { _id: { $in: plan.serviceIds } },
          { session },
        );
        console.log(`  [+] Deleted ${result.deletedCount} services`);
      }

      // 4. Delete users
      if (plan.userIds.length > 0) {
        const result = await User.deleteMany(
          { _id: { $in: plan.userIds } },
          { session },
        );
        console.log(`  [+] Deleted ${result.deletedCount} users`);
      }

      // 5. Clean affected real users
      if (plan.affectedRealUsers.length > 0) {
        const pullOps = {
          $pull: {
            services: { $in: plan.serviceIds },
            bookingHistory: { $in: plan.bookingIds },
            savedArtisans: { $in: plan.userIds },
          },
        };
        const result = await User.updateMany(
          { _id: { $in: plan.affectedRealUsers } },
          pullOps,
          { session },
        );
        console.log(
          `  [+] Cleaned references on ${result.modifiedCount} real users`,
        );
      }

      // 6. Clear seeded adverts
      if (!keepAdverts) {
        const result = await Service.updateMany(
          { _id: { $nin: plan.serviceIds }, "richContent.seeded": true },
          {
            $set: {
              "richContent.enabled": false,
              "richContent.blocks": [],
              "richContent.seeded": false,
              "richContent.updatedAt": new Date(),
            },
          },
          { session },
        );
        if (result.modifiedCount > 0) {
          console.log(
            `  [+] Cleared seeded adverts on ${result.modifiedCount} services`,
          );
        }
      }
    });

    console.log("\n[SUMMARY] Purge Summary:");
    console.log(`  Users deleted: ${plan.userIds.length}`);
    console.log(`  Services deleted: ${plan.serviceIds.length}`);
    console.log(`  Requests deleted: ${plan.requestIds.length}`);
    console.log(`  Bookings deleted: ${plan.bookingIds.length}`);
    console.log(`  Real users cleaned: ${plan.affectedRealUsers.length}`);
  } finally {
    await session.endSession();
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
