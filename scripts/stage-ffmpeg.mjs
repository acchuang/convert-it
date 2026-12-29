// Stages the pinned single-threaded and multi-threaded FFmpeg cores from
// node_modules into public/ffmpeg/ so Cloudflare Pages serves them same-origin.
//
// Each uncompressed ffmpeg-core.wasm is ~31 MB, which exceeds Cloudflare Pages'
// 25 MiB per-file limit. Gzipping at level 9 shrinks each to ~10-11 MB; the
// browser fetches *.wasm.gz, decompresses it via DecompressionStream('gzip'),
// and verifies the SHA-256 of the uncompressed bytes before loading.
//
// Run automatically via predev / prebuild, or manually with `npm run stage-ffmpeg`.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';

const ROOT = process.cwd();
const OUT_ROOT = resolve(ROOT, 'public/ffmpeg');
const MAX_FILE_BYTES = 25 * 1024 * 1024; // Cloudflare Pages 25 MiB per-file limit

const source = readFileSync(join(ROOT, 'lib/audio-video-converters.ts'), 'utf8');

function readStringConst(name) {
  const m = source.match(new RegExp(`export const ${name} = '([^']+)'`));
  if (!m) {
    console.error(`${name} not found in lib/audio-video-converters.ts`);
    process.exit(1);
  }
  return m[1];
}

function readPins(constName) {
  const block = source.match(new RegExp(`${constName} = \\{([^}]*)\\}`))?.[1];
  const pins = Object.fromEntries(
    [...(block ?? '').matchAll(/'([^']+)':\s*'([0-9a-f]{64})'/g)].map((m) => [m[1], m[2]]),
  );
  if (Object.keys(pins).length === 0) {
    console.error(`${constName} not found in lib/audio-video-converters.ts`);
    process.exit(1);
  }
  return pins;
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function versionFromBase(baseUrl, name) {
  const version = baseUrl.split('/').filter(Boolean).pop();
  if (!version) {
    console.error(`Cannot determine version from ${name}=${baseUrl}`);
    process.exit(1);
  }
  return version;
}

const cores = [
  {
    pkg: '@ffmpeg/core',
    destSubdir: 'core',
    baseUrl: readStringConst('DEFAULT_FFMPEG_BASE_URL'),
    pins: readPins('FFMPEG_CORE_SHA256'),
  },
  {
    pkg: '@ffmpeg/core-mt',
    destSubdir: 'core-mt',
    baseUrl: readStringConst('DEFAULT_FFMPEG_MT_BASE_URL'),
    pins: readPins('FFMPEG_CORE_MT_SHA256'),
  },
];

const expectedFiles = new Set();

for (const core of cores) {
  const pkgDir = join(ROOT, 'node_modules', core.pkg);
  const pkgJsonPath = join(pkgDir, 'package.json');
  if (!existsSync(pkgJsonPath)) {
    console.error(`Missing ${core.pkg} — run \`npm install\` first.`);
    process.exit(1);
  }
  const pkgVersion = JSON.parse(readFileSync(pkgJsonPath, 'utf8')).version;
  const expectedVersion = versionFromBase(core.baseUrl, core.pkg);
  if (pkgVersion !== expectedVersion) {
    console.error(
      `${core.pkg} version mismatch: installed ${pkgVersion}, expected ${expectedVersion} (from ${core.baseUrl}).`,
    );
    process.exit(1);
  }

  const srcDir = join(pkgDir, 'dist/umd');
  const destDir = join(OUT_ROOT, core.destSubdir, pkgVersion);
  mkdirSync(destDir, { recursive: true });

  for (const [name, expectedHash] of Object.entries(core.pins)) {
    const srcPath = join(srcDir, name);
    if (!existsSync(srcPath)) {
      console.error(`Missing ${srcPath}`);
      process.exit(1);
    }
    const raw = readFileSync(srcPath);
    const actualHash = sha256(raw);
    if (actualHash !== expectedHash) {
      console.error(
        `SHA-256 mismatch for ${core.pkg}/${name}: got ${actualHash}, expected ${expectedHash}`,
      );
      process.exit(1);
    }

    if (name.endsWith('.wasm')) {
      const outName = `${name}.gz`;
      const outPath = join(destDir, outName);
      let needWrite = true;
      if (existsSync(outPath)) {
        try {
          const existingGz = readFileSync(outPath);
          if (sha256(gunzipSync(existingGz)) === expectedHash) {
            needWrite = false;
          }
        } catch {
          needWrite = true;
        }
      }
      const outBytes = needWrite ? gzipSync(raw, { level: 9 }) : readFileSync(outPath);
      if (outBytes.byteLength >= MAX_FILE_BYTES) {
        console.error(
          `Staged file exceeds 25 MiB Cloudflare Pages limit: ${outPath} (${outBytes.byteLength} bytes)`,
        );
        process.exit(1);
      }
      if (needWrite) writeFileSync(outPath, outBytes);
      expectedFiles.add(outPath);
      const mb = (outBytes.byteLength / (1024 * 1024)).toFixed(2);
      console.log(
        `[stage-ffmpeg] ${core.destSubdir}/${pkgVersion}/${outName} (${mb} MiB, sha256 ok${needWrite ? '' : ', cached'})`,
      );
    } else {
      const outPath = join(destDir, name);
      if (raw.byteLength >= MAX_FILE_BYTES) {
        console.error(
          `Staged file exceeds 25 MiB Cloudflare Pages limit: ${outPath} (${raw.byteLength} bytes)`,
        );
        process.exit(1);
      }
      const needWrite = !existsSync(outPath) || sha256(readFileSync(outPath)) !== expectedHash;
      if (needWrite) writeFileSync(outPath, raw);
      expectedFiles.add(outPath);
      const kb = (raw.byteLength / 1024).toFixed(1);
      console.log(
        `[stage-ffmpeg] ${core.destSubdir}/${pkgVersion}/${name} (${kb} KiB, sha256 ok${needWrite ? '' : ', cached'})`,
      );
    }
  }
}

// Remove stale files and empty directories under public/ffmpeg/.
function pruneStale(dir) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      pruneStale(full);
      if (readdirSync(full).length === 0) rmSync(full, { recursive: true });
    } else if (!expectedFiles.has(full)) {
      rmSync(full);
      console.log(`[stage-ffmpeg] removed stale ${full}`);
    }
  }
}

pruneStale(OUT_ROOT);
