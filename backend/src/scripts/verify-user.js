// npm run user:verify -- --email someone@example.com — marks one account's email as verified.
import { connectForScript, disconnect, parseArgs } from './lib/connect.js';
import User from '../models/user.js';

const { email } = parseArgs();
if (!email || email === true) {
  console.error('Usage: npm run user:verify -- --email someone@example.com');
  process.exit(1);
}
await connectForScript();
try {
  const res = await User.updateOne({ email: String(email).toLowerCase() }, { $set: { emailVerifiedAt: new Date() } });
  console.log(res.matchedCount ? `[OK] ${email} is now verified` : `[ERROR] No account with email ${email}`);
} finally {
  await disconnect();
}
