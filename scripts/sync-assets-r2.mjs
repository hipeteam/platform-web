#!/usr/bin/env node
/**
 * sync-assets-r2.mjs
 *
 * Incremental sync of heavy platform-web assets to Cloudflare R2 (S3-compatible).
 *
 * Usage:
 *   node scripts/sync-assets-r2.mjs                 # sync changed/new files
 *   node scripts/sync-assets-r2.mjs --dry-run       # plan only, no upload
 *   node scripts/sync-assets-r2.mjs --force-over-limit  # bypass quota guard
 *
 * Env (from .env.local / shell, never committed):
 *   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME,
 *   R2_PUBLIC_BASE_URL, R2_QUOTA_WARN_GB (default 8.5)
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();

function loadEnvFiles() {
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.join(ROOT, filename);
    if (!fs.existsSync(filePath)) continue;
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}

loadEnvFiles();
const PUBLIC_DIR = path.join(ROOT, 'public', 'assets');
const MANIFEST_PATH = path.join(ROOT, 'src', 'data', 'assets-manifest.json');
const HEAVY_BYTES = 1024 * 1024; // 1 MB
const CONCURRENCY = 5;
const R2_REGION = 'auto';
const R2_SERVICE = 's3';
const QUOTA_WARN_GB = Number(process.env.R2_QUOTA_WARN_GB ?? 8.5);
const DRY_RUN = process.argv.includes('--dry-run');
const FORCE_OVER_LIMIT = process.argv.includes('--force-over-limit');

function env(name) {
  const v = process.env[name];
  if (!v || !v.trim()) throw new Error(`Missing required env var: ${name}`);
  return v.trim();
}

const ACCOUNT_ID = env('R2_ACCOUNT_ID');
const ACCESS_KEY = env('R2_ACCESS_KEY_ID');
const SECRET_KEY = env('R2_SECRET_ACCESS_KEY');
const BUCKET = env('R2_BUCKET_NAME');
const PUBLIC_BASE_URL = (process.env.R2_PUBLIC_BASE_URL ?? '').replace(/\/$/, '');
const R2_ENDPOINT = `https://${ACCOUNT_ID}.r2.cloudflarestorage.com`;

const MEDIA_EXTS = new Set([
  '.glb', '.gltf', '.fbx', '.blend', '.blend1',
  '.png', '.jpg', '.jpeg', '.webp', '.avif',
  '.mp4', '.webm',
  '.mp3', '.wav', '.ogg',
]);

function contentTypeFor(file) {
  const ext = path.extname(file).toLowerCase();
  switch (ext) {
    case '.glb': return 'model/gltf-binary';
    case '.gltf': return 'model/gltf+json';
    case '.png': return 'image/png';
    case '.jpg': case '.jpeg': return 'image/jpeg';
    case '.webp': return 'image/webp';
    case '.avif': return 'image/avif';
    case '.mp4': return 'video/mp4';
    case '.webm': return 'video/webm';
    case '.mp3': return 'audio/mpeg';
    case '.wav': return 'audio/wav';
    case '.ogg': return 'audio/ogg';
    default: return 'application/octet-stream';
  }
}

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

function walkAssets(dir, out = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkAssets(full, out);
    } else if (entry.isFile()) {
      try {
        const stat = fs.statSync(full);
        const ext = path.extname(entry.name).toLowerCase();
        const rel = path.relative(PUBLIC_DIR, full).replace(/\\/g, '/');
        // Include media files and any file >= 1 MB.
        if (stat.size >= HEAVY_BYTES || MEDIA_EXTS.has(ext)) {
          out.push({ full, rel, size: stat.size, ext, key: `assets/${rel}` });
        }
      } catch {
        // skip unreadable
      }
    }
  }
  return out;
}

function loadManifest() {
  try {
    if (fs.existsSync(MANIFEST_PATH)) {
      return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    }
  } catch {
    // ignore corrupt manifest, start fresh
  }
  return { version: 1, assets: {} };
}

function saveManifest(manifest) {
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
}

// ---------- AWS Signature V4 (S3-compatible, no external SDK) ----------

function hmac(key, data, encoding = 'hex') {
  return crypto.createHmac('sha256', key).update(data).digest(encoding);
}

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function sigV4Sign({ method, uri, query = '', headers, body, date, service = R2_SERVICE, region = R2_REGION }) {
  const signedHeaders = Object.keys(headers).map((k) => k.toLowerCase()).sort().join(';');
  const canonicalHeaders = Object.entries(headers)
    .map(([k, v]) => `${k.toLowerCase()}:${v.trim()}`)
    .sort()
    .join('\n') + '\n';

  const canonicalRequest = [
    method,
    uri,
    query,
    canonicalHeaders,
    signedHeaders,
    sha256Hex(body),
  ].join('\n');

  const dateStamp = date.slice(0, 8);
  const credentialScope = [dateStamp, region, service, 'aws4_request'].join('/');
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    date,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmac(`AWS4${SECRET_KEY}`, dateStamp, 'buffer');
  const kRegion = hmac(kDate, region, 'buffer');
  const kService = hmac(kRegion, service, 'buffer');
  const kSigning = hmac(kService, 'aws4_request', 'buffer');
  const signature = hmac(kSigning, stringToSign, 'hex');

  const authHeader = [
    `AWS4-HMAC-SHA256 Credential=${ACCESS_KEY}/${credentialScope}`,
    `SignedHeaders=${signedHeaders}`,
    `Signature=${signature}`,
  ].join(', ');

  return { ...headers, Authorization: authHeader };
}

function isoDate(date = new Date()) {
  return date.toISOString().replace(/[:-]|\.\d{3}/g, '');
}

function shortDate(date = new Date()) {
  return isoDate(date).slice(0, 8);
}

async function r2Request({ method, key, body, contentType, cacheControl }) {
  const dateObj = new Date();
  const amzDate = isoDate(dateObj);
  const dateStamp = shortDate(dateObj);

  const headers = {
    host: `${ACCOUNT_ID}.r2.cloudflarestorage.com`,
    'x-amz-content-sha256': body ? sha256Hex(body) : 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    'x-amz-date': amzDate,
  };
  if (contentType) headers['content-type'] = contentType;
  if (cacheControl) headers['cache-control'] = cacheControl;

  const encodedKey = key.split('/').map((seg) => encodeURIComponent(seg)).join('/');
  const uri = `/${BUCKET}/${encodedKey}`;
  const signed = sigV4Sign({
    method,
    uri,
    headers,
    body: body || '',
    date: amzDate,
  });

  const url = `${R2_ENDPOINT}${uri}`;
  const res = await fetch(url, {
    method,
    headers: signed,
    body: body || undefined,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`R2 ${method} ${key} failed: HTTP ${res.status} ${text}`);
  }
  return res;
}

async function listAllObjects() {
  /** Sum total bytes of all objects in the bucket (full pagination). */
  let totalBytes = 0;
  let continuationToken = null;
  do {
    const params = new URLSearchParams({ 'list-type': '2' });
    if (continuationToken) params.set('continuation-token', continuationToken);

    const dateObj = new Date();
    const amzDate = isoDate(dateObj);
    const dateStamp = shortDate(dateObj);

    const headers = {
      host: `${ACCOUNT_ID}.r2.cloudflarestorage.com`,
      'x-amz-content-sha256': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      'x-amz-date': amzDate,
    };
    params.sort();
    const queryStr = params.toString().replace(/\+/g, '%20');
    const signed = sigV4Sign({
      method: 'GET',
      uri: `/${BUCKET}`,
      query: queryStr,
      headers,
      body: '',
      date: amzDate,
    });

    const url = `${R2_ENDPOINT}/${BUCKET}?${queryStr}`;
    const res = await fetch(url, { method: 'GET', headers: signed });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`R2 ListObjectsV2 failed: HTTP ${res.status} ${text}`);
    }
    const xml = await res.text();

    // Minimal XML parse for <Size> and <IsTruncated>/<NextContinuationToken>.
    const sizeMatches = xml.matchAll(/<Size>(\d+)<\/Size>/g);
    for (const m of sizeMatches) totalBytes += Number(m[1]);

    const truncated = /<IsTruncated>true<\/IsTruncated>/.test(xml);
    const nextTok = xml.match(/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/);
    continuationToken = nextTok ? nextTok[1] : null;
  } while (continuationToken);

  return totalBytes;
}

// ---------- Main ----------

async function main() {
  const files = walkAssets(PUBLIC_DIR);
  const manifest = loadManifest();
  const existing = manifest.assets ?? {};

  const pending = [];
  let skipped = 0;

  for (const file of files) {
    const current = existing[file.key];
    if (current && current.hash) {
      const hash = await sha256File(file.full);
      if (hash === current.hash) {
        skipped++;
        continue;
      }
    }
    pending.push(file);
  }

  console.log(`Scanned ${files.length} heavy asset file(s): ${pending.length} to upload, ${skipped} unchanged.`);

  if (pending.length === 0) {
    console.log('No changes to sync.');
    if (!DRY_RUN) saveManifest(manifest);
    return;
  }

  // Quota guard.
  let currentBucketBytes = 0;
  let pendingBytes = 0;
  for (const f of pending) pendingBytes += f.size;

  try {
    currentBucketBytes = await listAllObjects();
  } catch (err) {
    console.warn('⚠️  Could not read R2 bucket size (quota guard skipped):', err.message);
  }

  // Subtract size of objects being overwritten (same key).
  let overwrittenBytes = 0;
  for (const f of pending) {
    const cur = existing[f.key];
    if (cur && cur.size) overwrittenBytes += cur.size;
  }
  const projectedTotal = currentBucketBytes - overwrittenBytes + pendingBytes;

  const warnBytes = QUOTA_WARN_GB * 1024 * 1024 * 1024;
  const overLimit = projectedTotal >= warnBytes;

  console.log(
    `R2 quota: current ${formatBytes(currentBucketBytes)} + pending ${formatBytes(pendingBytes)} ` +
    `- overwritten ${formatBytes(overwrittenBytes)} = projected ${formatBytes(projectedTotal)} ` +
    `(warn at ${QUOTA_WARN_GB} GB / ${formatBytes(warnBytes)})`,
  );

  if (overLimit && !FORCE_OVER_LIMIT) {
    console.error(
      `❌ QUOTA GUARD: projected ${formatBytes(projectedTotal)} exceeds warn threshold ${formatBytes(warnBytes)}. ` +
      `Aborting. Re-run with --force-over-limit to proceed anyway.`,
    );
    process.exit(1);
  }

  if (DRY_RUN) {
    console.log('--- Dry run: would upload ---');
    for (const f of pending) console.log(`  ${f.key} (${formatBytes(f.size)})`);
    return;
  }

  // Upload with concurrency.
  const queue = [...pending];
  const results = { uploaded: 0, failed: 0 };
  const errors = [];
  let active = 0;

  async function worker() {
    while (queue.length > 0) {
      const file = queue.shift();
      active++;
      try {
        const buffer = fs.readFileSync(file.full);
        const cacheControl = 'public, max-age=31536000, immutable';
        await r2Request({
          method: 'PUT',
          key: file.key,
          body: buffer,
          contentType: contentTypeFor(file.full),
          cacheControl,
        });
        const hash = crypto.createHash('sha256').update(buffer).digest('hex');
        const url = PUBLIC_BASE_URL ? `${PUBLIC_BASE_URL}/${file.key}` : `https://${BUCKET}.${ACCOUNT_ID}.r2.cloudflarestorage.com/${file.key}`;
        manifest.assets[file.key] = {
          key: file.key,
          url,
          size: file.size,
          hash,
          updatedAt: new Date().toISOString(),
        };
        results.uploaded++;
        console.log(`✅ ${file.key} (${formatBytes(file.size)})`);
      } catch (err) {
        results.failed++;
        errors.push(`${file.key}: ${err.message}`);
        console.error(`❌ ${file.key}: ${err.message}`);
      } finally {
        active--;
      }
    }
  }

  const workers = Array.from({ length: Math.min(CONCURRENCY, pending.length) }, () => worker());
  await Promise.all(workers);

  saveManifest(manifest);

  console.log(`\nSync complete: ${results.uploaded} uploaded, ${results.failed} failed.`);
  if (errors.length > 0) {
    console.error('Errors:\n' + errors.join('\n'));
    process.exit(1);
  }
}

function formatBytes(bytes) {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${bytes} B`;
}

main().catch((err) => {
  console.error('❌ sync-assets-r2 failed:', err.message);
  process.exit(1);
});
