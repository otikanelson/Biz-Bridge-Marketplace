// npm run demo:setup — creates (or repairs) the shared demo customer. Idempotent.
import { connectForScript, disconnect } from './lib/connect.js';
import { ensureDemoCustomer } from '../services/demoAccount.js';

await connectForScript();
try {
  const { user, created } = await ensureDemoCustomer();
  console.log(`[OK] Demo customer ${created ? 'created' : 'already set up'}: ${user.email} (${user._id})`);
  console.log('[INFO] Set DEMO_LOGIN_ENABLED=true so the "Try as a customer" button appears.');
} catch (err) {
  console.error('[ERROR]', err.message);
  process.exitCode = 1;
} finally {
  await disconnect();
}
