import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const nextDir = path.resolve(process.cwd(), '.next');
const buildManifestPath = path.join(nextDir, 'build-manifest.json');
const appBuildManifestPath = path.join(nextDir, 'app-build-manifest.json');
const chunksDir = path.join(nextDir, 'static', 'chunks');

const BUDGETS_KB = {
  sharedFirstLoadJsGz: 185,
  maxRouteFirstLoadJsGz: 360,
  maxSingleChunkJsGz: 250,
  totalStaticChunksJsGz: 2500,
};

function gzipSizeKbFromPath(fullPath) {
  if (!fs.existsSync(fullPath)) return 0;
  const buf = fs.readFileSync(fullPath);
  return zlib.gzipSync(buf, { level: 9 }).length / 1024;
}

function walkJsFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJsFiles(full, out);
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

if (!fs.existsSync(buildManifestPath)) {
  console.error('ERROR: .next/build-manifest.json not found. Run `pnpm --filter @devtrack/web build` first.');
  process.exit(1);
}

const buildManifest = JSON.parse(fs.readFileSync(buildManifestPath, 'utf8'));
const rootFiles = new Set([
  ...(buildManifest.polyfillFiles ?? []),
  ...(buildManifest.rootMainFiles ?? []),
]);

let sharedGz = 0;
for (const f of rootFiles) {
  if (f.endsWith('.js')) sharedGz += gzipSizeKbFromPath(path.join(nextDir, f));
}

const failures = [];
console.log('=== DevTrack Web Performance Budget Check (Gzipped JS) ===');
console.log(`Shared First-Load JS : ${sharedGz.toFixed(1)} KB / ${BUDGETS_KB.sharedFirstLoadJsGz} KB`);

if (sharedGz > BUDGETS_KB.sharedFirstLoadJsGz) {
  failures.push(`Shared First-Load JS ${sharedGz.toFixed(1)} KB exceeds ${BUDGETS_KB.sharedFirstLoadJsGz} KB`);
}

if (fs.existsSync(appBuildManifestPath)) {
  const appBuildManifest = JSON.parse(fs.readFileSync(appBuildManifestPath, 'utf8'));
  let maxRouteGz = 0;
  let maxRouteName = '';
  const allChunkFiles = new Set();

  for (const [route, files] of Object.entries(appBuildManifest.pages ?? {})) {
    const uniqueJs = new Set([...rootFiles, ...files.filter((f) => f.endsWith('.js'))]);
    let routeGz = 0;
    for (const f of uniqueJs) {
      allChunkFiles.add(f);
      routeGz += gzipSizeKbFromPath(path.join(nextDir, f));
    }
    if (routeGz > maxRouteGz) {
      maxRouteGz = routeGz;
      maxRouteName = route;
    }
  }

  let totalChunksGz = 0;
  for (const f of allChunkFiles) totalChunksGz += gzipSizeKbFromPath(path.join(nextDir, f));

  console.log(`Heaviest Route JS    : ${maxRouteGz.toFixed(1)} KB / ${BUDGETS_KB.maxRouteFirstLoadJsGz} KB (${maxRouteName})`);
  console.log(`Total App Chunks JS  : ${totalChunksGz.toFixed(1)} KB / ${BUDGETS_KB.totalStaticChunksJsGz} KB`);

  if (maxRouteGz > BUDGETS_KB.maxRouteFirstLoadJsGz) {
    failures.push(`Route ${maxRouteName} (${maxRouteGz.toFixed(1)} KB) exceeds ${BUDGETS_KB.maxRouteFirstLoadJsGz} KB`);
  }
  if (totalChunksGz > BUDGETS_KB.totalStaticChunksJsGz) {
    failures.push(`Total App Chunks JS ${totalChunksGz.toFixed(1)} KB exceeds ${BUDGETS_KB.totalStaticChunksJsGz} KB`);
  }
} else {
  // Next.js 16 Turbopack output: scan .next/static/chunks/**/*.js
  const chunkFiles = walkJsFiles(chunksDir);
  let totalChunksGz = 0;
  let maxChunkGz = 0;
  let maxChunkName = '';

  for (const full of chunkFiles) {
    const gz = gzipSizeKbFromPath(full);
    totalChunksGz += gz;
    if (gz > maxChunkGz) {
      maxChunkGz = gz;
      maxChunkName = path.relative(nextDir, full);
    }
  }

  console.log(`Largest Single Chunk : ${maxChunkGz.toFixed(1)} KB / ${BUDGETS_KB.maxSingleChunkJsGz} KB (${maxChunkName})`);
  console.log(`Total Static Chunks  : ${totalChunksGz.toFixed(1)} KB / ${BUDGETS_KB.totalStaticChunksJsGz} KB (${chunkFiles.length} chunks)`);

  if (maxChunkGz > BUDGETS_KB.maxSingleChunkJsGz) {
    failures.push(`Chunk ${maxChunkName} (${maxChunkGz.toFixed(1)} KB) exceeds ${BUDGETS_KB.maxSingleChunkJsGz} KB`);
  }
  if (totalChunksGz > BUDGETS_KB.totalStaticChunksJsGz) {
    failures.push(`Total Static Chunks JS ${totalChunksGz.toFixed(1)} KB exceeds ${BUDGETS_KB.totalStaticChunksJsGz} KB`);
  }
}

if (failures.length > 0) {
  console.error('\nBudget violations:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log('All web performance budgets PASSED.');
