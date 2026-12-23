import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const nextDir = path.resolve(process.cwd(), '.next');
const buildManifestPath = path.join(nextDir, 'build-manifest.json');
const appBuildManifestPath = path.join(nextDir, 'app-build-manifest.json');

const BUDGETS_KB = {
  sharedFirstLoadJsGz: 160,
  maxRouteFirstLoadJsGz: 360,
  totalStaticChunksJsGz: 2500,
};

function gzipSizeKb(relFile) {
  const full = path.join(nextDir, relFile);
  if (!fs.existsSync(full)) return 0;
  const buf = fs.readFileSync(full);
  return zlib.gzipSync(buf, { level: 9 }).length / 1024;
}

if (!fs.existsSync(buildManifestPath) || !fs.existsSync(appBuildManifestPath)) {
  console.error('ERROR: .next build manifests not found. Run `pnpm --filter @devtrack/web build` first.');
  process.exit(1);
}

const buildManifest = JSON.parse(fs.readFileSync(buildManifestPath, 'utf8'));
const appBuildManifest = JSON.parse(fs.readFileSync(appBuildManifestPath, 'utf8'));

const rootFiles = new Set([
  ...(buildManifest.polyfillFiles ?? []),
  ...(buildManifest.rootMainFiles ?? []),
]);

let sharedGz = 0;
for (const f of rootFiles) {
  if (f.endsWith('.js')) sharedGz += gzipSizeKb(f);
}

let maxRouteGz = 0;
let maxRouteName = '';
const allChunkFiles = new Set();

for (const [route, files] of Object.entries(appBuildManifest.pages ?? {})) {
  const uniqueJs = new Set([...rootFiles, ...files.filter((f) => f.endsWith('.js'))]);
  let routeGz = 0;
  for (const f of uniqueJs) {
    allChunkFiles.add(f);
    routeGz += gzipSizeKb(f);
  }
  if (routeGz > maxRouteGz) {
    maxRouteGz = routeGz;
    maxRouteName = route;
  }
}

let totalChunksGz = 0;
for (const f of allChunkFiles) {
  totalChunksGz += gzipSizeKb(f);
}

console.log('=== DevTrack Web Performance Budget Check (Gzipped JS) ===');
console.log(`Shared First-Load JS : ${sharedGz.toFixed(1)} KB / ${BUDGETS_KB.sharedFirstLoadJsGz} KB`);
console.log(`Heaviest Route JS    : ${maxRouteGz.toFixed(1)} KB / ${BUDGETS_KB.maxRouteFirstLoadJsGz} KB (${maxRouteName})`);
console.log(`Total App Chunks JS  : ${totalChunksGz.toFixed(1)} KB / ${BUDGETS_KB.totalStaticChunksJsGz} KB`);

const failures = [];
if (sharedGz > BUDGETS_KB.sharedFirstLoadJsGz) {
  failures.push(`Shared First-Load JS ${sharedGz.toFixed(1)} KB exceeds ${BUDGETS_KB.sharedFirstLoadJsGz} KB`);
}
if (maxRouteGz > BUDGETS_KB.maxRouteFirstLoadJsGz) {
  failures.push(`Route ${maxRouteName} (${maxRouteGz.toFixed(1)} KB) exceeds ${BUDGETS_KB.maxRouteFirstLoadJsGz} KB`);
}
if (totalChunksGz > BUDGETS_KB.totalStaticChunksJsGz) {
  failures.push(`Total App Chunks JS ${totalChunksGz.toFixed(1)} KB exceeds ${BUDGETS_KB.totalStaticChunksJsGz} KB`);
}

if (failures.length > 0) {
  console.error('\nBudget violations:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log('All web performance budgets PASSED.');
