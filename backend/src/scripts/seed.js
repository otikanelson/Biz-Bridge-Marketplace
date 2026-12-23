// npm run db:seed — fills the database with clearly-labelled sample data.
//
//   npm run db:seed                 create sample artisans, services, adverts, reviews
//                                   and a full history for the demo customer (skips if already seeded)
//   npm run db:seed -- --fresh      remove existing sample data first, then seed again
//   npm run db:seed -- --remove     remove all sample data and stop
//   npm run db:seed -- --demo-only  reset the demo customer and give it a fresh history
//   --skip-image-check              don't check image links (offline use)
//
// Sample accounts use the @sample.bizzbridge.local domain and isSample: true. Real accounts are never touched.
// Set SEED_PASSWORD to choose the sample accounts' password; otherwise a random one is printed.
import { connectForScript, disconnect, parseArgs } from "./lib/connect.js";
import {
  createSampleCatalogue,
  removeSampleData,
  sampleDataExists,
  sampleServices,
} from "./lib/sampleData.js";
import { ensureDemoCustomer } from "../services/demoAccount.js";
import { resetDemoCustomer } from "../services/demoReset.js";
import { seedDemoActivity } from "../services/sampleActivity.js";

const args = parseArgs();

async function refreshDemoCustomer() {
  const { user } = await ensureDemoCustomer();
  await resetDemoCustomer(user._id);
  const orders = await seedDemoActivity(user, await sampleServices());
  console.log(
    `[OK] Demo customer ${user.email} has ${orders} orders across every stage.`,
  );
}

await connectForScript();
try {
  if (args.remove || args.fresh) {
    const removed = await removeSampleData();
    console.log("[OK] Removed sample data:", removed);
    if (args.remove) process.exit(0);
  }

  if (args["demo-only"]) {
    await refreshDemoCustomer();
  } else if (await sampleDataExists()) {
    console.log(
      "[INFO] Sample data already exists. Use --fresh to rebuild it, or --demo-only to refresh the demo customer.",
    );
  } else {
    const result = await createSampleCatalogue({
      password: process.env.SEED_PASSWORD,
      skipImageCheck: !!args["skip-image-check"],
    });
    console.log(
      `[OK] Created ${result.artisans.length} sample artisans, ${result.services.length} services, ` +
        `${result.customers.length} sample customers and ${result.orders} orders.`,
    );
    await refreshDemoCustomer();

    console.log("\nSample artisan logins (to explore the artisan dashboard):");
    for (const a of result.artisans)
      console.log(`  ${a.email.padEnd(40)} ${a.businessName}`);
    console.log(
      `  Password: ${result.password}${result.generatedPassword ? "   (random; set SEED_PASSWORD to choose one)" : ""}`,
    );
  }
} catch (err) {
  console.error("[ERROR]", err);
  process.exitCode = 1;
} finally {
  await disconnect();
}
