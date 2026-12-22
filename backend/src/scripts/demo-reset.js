// npm run demo:reset [-- --confirm] — clears the demo customer's activity. Dry run by default.
import { connectForScript, disconnect, parseArgs } from './lib/connect.js';
import User from '../models/user.js';
import { planDemoReset, resetDemoCustomer } from '../services/demoReset.js';

const args = parseArgs();
await connectForScript();
try {
  const demoUser = await User.findOne({ isDemo: true, role: 'customer' });
  if (!demoUser) {
    console.log('[INFO] No demo account found. Run `npm run demo:setup` first.');
  } else if (!args.confirm) {
    const { requests, bookings, emails } = await planDemoReset(demoUser._id);
    console.log(`[DRY RUN] Would delete ${requests.length} requests, ${bookings.length} bookings, ${emails.length} demo emails.`);
    console.log('[INFO] Re-run with --confirm to apply.');
  } else {
    const counts = await resetDemoCustomer(demoUser._id);
    console.log('[OK] Demo account reset:', counts);
  }
} catch (err) {
  console.error('[ERROR]', err.message);
  process.exitCode = 1;
} finally {
  await disconnect();
}
