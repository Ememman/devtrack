#!/usr/bin/env node
/**
 * DevTrack MongoDB Backup & Isolated Restore Drill Utility
 *
 * Usage:
 *   node scripts/db-backup-restore-drill.mjs --dry-run
 *   MONGODB_URI="..." node scripts/db-backup-restore-drill.mjs --backup --out=./backups/devtrack.gz
 *   STAGING_MONGODB_URI="..." node scripts/db-backup-restore-drill.mjs --restore-drill --archive=./backups/devtrack.gz --target-db=devtrack_restore_drill
 *
 * Safety:
 * - Never drops or overwrites a production database.
 * - --restore-drill refuses any target DB name that does not contain "drill" or "staging" or "test".
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(name);
const getArg = (prefix, fallback = '') => {
  const found = args.find((a) => a.startsWith(`${prefix}=`));
  return found ? found.slice(prefix.length + 1) : fallback;
};

const dryRun = hasFlag('--dry-run');
const isBackup = hasFlag('--backup');
const isRestoreDrill = hasFlag('--restore-drill');

if (!dryRun && !isBackup && !isRestoreDrill) {
  console.log('Usage:');
  console.log('  node scripts/db-backup-restore-drill.mjs --dry-run');
  console.log('  MONGODB_URI=... node scripts/db-backup-restore-drill.mjs --backup --out=./backups/devtrack.gz');
  console.log('  STAGING_MONGODB_URI=... node scripts/db-backup-restore-drill.mjs --restore-drill --archive=./backups/devtrack.gz --target-db=devtrack_restore_drill');
  process.exit(0);
}

const dateStamp = new Date().toISOString().slice(0, 10);
const outFile = path.resolve(getArg('--out', `./backups/devtrack-${dateStamp}.gz`));
const archiveFile = path.resolve(getArg('--archive', outFile));
const sourceDb = getArg('--source-db', 'devtrack');
const targetDb = getArg('--target-db', 'devtrack_restore_drill');

if (dryRun) {
  console.log('=== DevTrack Backup & Restore Drill (DRY RUN) ===');
  console.log(`1. Backup command  : mongodump --uri="$MONGODB_URI" --archive="${outFile}" --gzip`);
  console.log(`2. Restore command : mongorestore --uri="$STAGING_MONGODB_URI" --archive="${archiveFile}" --gzip --nsFrom="${sourceDb}.*" --nsTo="${targetDb}.*" --drop`);
  console.log(`3. Verify command  : mongosh "$STAGING_MONGODB_URI" --eval "db.getSiblingDB('${targetDb}').getCollectionNames().forEach(c => print(c, db.getSiblingDB('${targetDb}').getCollection(c).countDocuments()))"`);
  console.log(`4. Cleanup command : mongosh "$STAGING_MONGODB_URI" --eval "db.getSiblingDB('${targetDb}').dropDatabase()"`);
  process.exit(0);
}

if (isBackup) {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.error('ERROR: MONGODB_URI env var is required for --backup');
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const res = spawnSync('mongodump', [`--uri=${uri}`, `--archive=${outFile}`, '--gzip'], {
    stdio: 'inherit',
  });
  if (res.status !== 0) process.exit(res.status ?? 1);
  const stat = fs.statSync(outFile);
  console.log(`Backup written: ${outFile} (${(stat.size / 1024).toFixed(1)} KB)`);
  process.exit(0);
}

if (isRestoreDrill) {
  if (!/(drill|staging|test)/i.test(targetDb)) {
    console.error(`REFUSED: --target-db="${targetDb}" must contain "drill", "staging", or "test" to protect production.`);
    process.exit(1);
  }
  const stagingUri = process.env.STAGING_MONGODB_URI?.trim();
  if (!stagingUri) {
    console.error('ERROR: STAGING_MONGODB_URI env var is required for --restore-drill');
    process.exit(1);
  }
  if (!fs.existsSync(archiveFile)) {
    console.error(`ERROR: Archive not found: ${archiveFile}`);
    process.exit(1);
  }
  const res = spawnSync(
    'mongorestore',
    [
      `--uri=${stagingUri}`,
      `--archive=${archiveFile}`,
      '--gzip',
      `--nsFrom=${sourceDb}.*`,
      `--nsTo=${targetDb}.*`,
      '--drop',
    ],
    { stdio: 'inherit' },
  );
  if (res.status !== 0) process.exit(res.status ?? 1);
  console.log(`Restore drill succeeded into isolated database "${targetDb}". Verify counts and drop when done.`);
}
