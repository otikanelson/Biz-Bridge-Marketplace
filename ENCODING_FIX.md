# Encoding Fix - Emoji Removal for Windows Console

## Problem
The purge script output contained emoji characters (✅, ❌, 📍, 🔄, 📋, 📊, ⚠️) that were causing encoding issues on Windows PowerShell, displaying as corrupted characters like `Γ£à` instead of the intended symbols.

## Root Cause
Node.js on Windows sometimes struggles with multi-byte UTF-8 characters in console output, especially with emoji. This results in garbled output that obscures important information.

## Solution
Replaced all emoji characters with ASCII-safe alternatives throughout the purge script and utilities:

### Character Mapping
| Original | Replacement | Context |
|----------|------------|---------|
| ✅ | [OK] | Success status |
| ❌ | [ERROR] | Error status |
| 📍 | [INFO] | Information |
| 🔄 | [INFO] | Action in progress |
| 📋 | [INFO] | Listing |
| 📊 | [SUMMARY] | Summary section |
| ⚠️ | [WARNING] | Warning |
| • | - | Bullet points |
| — | - | Table separators |

### Files Modified
1. **backend/src/scripts/purge-seed-data.js**
   - Replaced emoji in console output
   - Used `[OK]`, `[ERROR]`, `[INFO]`, `[SUMMARY]` tags
   - Changed bullet points from `•` to `-`
   - Changed dashes from `—` to `-`

2. **backend/src/scripts/lib/purgePlan.js**
   - Replaced emoji in formatPlanSummary output
   - Changed `⚠️` to `[WARNING]`
   - Changed bullet points from `•` to `-`

## Verification
✅ Syntax check: Both files validate correctly
✅ No functional changes: Same purge logic, improved console output
✅ Cross-platform compatible: ASCII-safe output works on all shells

## Example Output (Before vs After)

### Before (with encoding issues)
```
Γ£à Connected to MongoDB
≡ƒôì Database: bizbridge @ ac-movygpe-shard-00-00.pnsx1ps.mongodb.net
≡ƒôì URI: mongodb+srv://***@cluster0.pnsx1ps.mongodb.net
```

### After (clean and readable)
```
[OK] Connected to MongoDB
[INFO] Database: bizbridge @ ac-movygpe-shard-00-00.pnsx1ps.mongodb.net
[INFO] URI: mongodb+srv://***@cluster0.pnsx1ps.mongodb.net
```

## Testing
Run the purge script to verify clean output:
```bash
node backend/src/scripts/purge-seed-data.js --list
node backend/src/scripts/purge-seed-data.js
node backend/src/scripts/purge-seed-data.js --confirm
```

All commands should now display clear, readable output without encoding errors.
