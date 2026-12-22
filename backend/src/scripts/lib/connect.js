// Shared database connection for CLI scripts. Loads backend/.env and prints which
// database is being touched before anything happens.
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../../../.env') });
dotenv.config();

export const mongoUri = () => process.env.MONGO_URI || process.env.MONGODB_URI;

export async function connectForScript() {
  const uri = mongoUri();
  if (!uri) {
    console.error('[ERROR] MONGO_URI is not set (backend/.env).');
    process.exit(1);
  }
  await mongoose.connect(uri);
  const { host, name } = mongoose.connection;
  console.log(`[INFO] Database: ${name} @ ${host}`);
  return mongoose.connection;
}

export const disconnect = () => mongoose.disconnect();

/** Parses `--flag`, `--key value` and repeated keys into an object of arrays/booleans. */
export function parseArgs(argv = process.argv.slice(2)) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) continue;
    const [key, inline] = arg.slice(2).split('=');
    const next = argv[i + 1];
    const value = inline ?? (next && !next.startsWith('--') ? (i += 1, next) : true);
    out[key] = key in out ? [].concat(out[key], value) : value;
  }
  return out;
}
