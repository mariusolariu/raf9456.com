#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require("fs");
const path = require("path");
const os = require("os");
const sharp = require("sharp");

const ROOT = path.resolve(__dirname, "..");
const SOURCE_DIR = path.join(ROOT, "public", "images", "raf_gallery");
const OUTPUT_DIR = path.join(ROOT, "public", "images", "gallery");
const MANIFEST_PATH = path.join(ROOT, "src", "data", "gallery.json");

const WIDTHS = [480, 960, 1440, 1920, 2560];
const THUMB_WIDTH = 480;
const LQIP_WIDTH = 20;
const WEBP_OPTS = { quality: 78, effort: 5 };
const JPG_OPTS = { quality: 80, progressive: true, mozjpeg: true };
const THUMB_WEBP_OPTS = { quality: 70, effort: 5 };
const THUMB_JPG_OPTS = { quality: 70, progressive: true, mozjpeg: true };
const LQIP_JPG_OPTS = { quality: 40, progressive: false };

const SUPPORTED_EXT = new Set([".jpg", ".jpeg", ".png"]);

const CLEAN = process.argv.includes("--clean");

function slugify(basename) {
  return basename
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-+/g, "-");
}

function parseYear(filename) {
  const m = filename.match(/\b(19|20)\d{2}\b/);
  return m ? Number(m[0]) : null;
}

async function rmrf(p) {
  await fs.promises.rm(p, { recursive: true, force: true });
}

async function ensureDir(p) {
  await fs.promises.mkdir(p, { recursive: true });
}

function outputPathsFor(slug) {
  const paths = { webp: [], jpg: [] };
  for (const w of WIDTHS) {
    paths.webp.push(path.join(OUTPUT_DIR, `${slug}-${w}.webp`));
    paths.jpg.push(path.join(OUTPUT_DIR, `${slug}-${w}.jpg`));
  }
  paths.thumbWebp = path.join(OUTPUT_DIR, `${slug}-thumb.webp`);
  paths.thumbJpg = path.join(OUTPUT_DIR, `${slug}-thumb.jpg`);
  return paths;
}

async function isUpToDate(sourcePath, outPaths) {
  try {
    const srcStat = await fs.promises.stat(sourcePath);
    const all = [...outPaths.webp, ...outPaths.jpg, outPaths.thumbWebp, outPaths.thumbJpg];
    for (const p of all) {
      const s = await fs.promises.stat(p);
      if (s.mtimeMs <= srcStat.mtimeMs) return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function processOne({ slug, sourcePath, sourceName }) {
  const outPaths = outputPathsFor(slug);

  const meta = await sharp(sourcePath).metadata();
  const intrinsicWidth = meta.width || 0;
  const intrinsicHeight = meta.height || 0;
  if (!intrinsicWidth || !intrinsicHeight) {
    throw new Error(`No dimensions for ${sourceName}`);
  }

  if (await isUpToDate(sourcePath, outPaths)) {
    const lqip = await makeLqip(sourcePath);
    return {
      slug,
      sourceName,
      width: intrinsicWidth,
      height: intrinsicHeight,
      lqip,
      skipped: true,
      outPaths,
    };
  }

  const tasks = [];
  for (const w of WIDTHS) {
    const targetWidth = Math.min(w, intrinsicWidth);
    tasks.push(
      sharp(sourcePath)
        .rotate()
        .resize({ width: targetWidth, withoutEnlargement: true })
        .webp(WEBP_OPTS)
        .toFile(path.join(OUTPUT_DIR, `${slug}-${w}.webp`))
    );
    tasks.push(
      sharp(sourcePath)
        .rotate()
        .resize({ width: targetWidth, withoutEnlargement: true })
        .jpeg(JPG_OPTS)
        .toFile(path.join(OUTPUT_DIR, `${slug}-${w}.jpg`))
    );
  }

  const thumbTargetWidth = Math.min(THUMB_WIDTH, intrinsicWidth);
  tasks.push(
    sharp(sourcePath)
      .rotate()
      .resize({ width: thumbTargetWidth, withoutEnlargement: true })
      .webp(THUMB_WEBP_OPTS)
      .toFile(outPaths.thumbWebp)
  );
  tasks.push(
    sharp(sourcePath)
      .rotate()
      .resize({ width: thumbTargetWidth, withoutEnlargement: true })
      .jpeg(THUMB_JPG_OPTS)
      .toFile(outPaths.thumbJpg)
  );

  await Promise.all(tasks);

  const lqip = await makeLqip(sourcePath);
  return {
    slug,
    sourceName,
    width: intrinsicWidth,
    height: intrinsicHeight,
    lqip,
    skipped: false,
    outPaths,
  };
}

async function makeLqip(sourcePath) {
  const buf = await sharp(sourcePath)
    .rotate()
    .resize({ width: LQIP_WIDTH })
    .jpeg(LQIP_JPG_OPTS)
    .toBuffer();
  return `data:image/jpeg;base64,${buf.toString("base64")}`;
}

function publicUrl(absPath) {
  const fromPublic = path.relative(path.join(ROOT, "public"), absPath);
  return "/" + fromPublic.split(path.sep).join("/");
}

function buildManifestEntry(processed, existingAlt) {
  const { slug, sourceName, width, height, lqip, outPaths } = processed;
  return {
    slug,
    source: sourceName,
    year: parseYear(sourceName),
    width,
    height,
    alt: existingAlt || "",
    lqip,
    widths: WIDTHS,
    sources: {
      webp: outPaths.webp.map(publicUrl),
      jpg: outPaths.jpg.map(publicUrl),
    },
    thumb: {
      webp: publicUrl(outPaths.thumbWebp),
      jpg: publicUrl(outPaths.thumbJpg),
    },
  };
}

async function loadExistingAltMap() {
  try {
    const raw = await fs.promises.readFile(MANIFEST_PATH, "utf8");
    const arr = JSON.parse(raw);
    const map = new Map();
    for (const entry of arr) {
      if (entry && entry.slug && entry.alt) map.set(entry.slug, entry.alt);
    }
    return map;
  } catch {
    return new Map();
  }
}

async function main() {
  if (CLEAN) {
    console.log("clean: removing outputs and manifest");
    await rmrf(OUTPUT_DIR);
    await rmrf(MANIFEST_PATH);
  }

  await ensureDir(OUTPUT_DIR);
  await ensureDir(path.dirname(MANIFEST_PATH));

  let entries;
  try {
    entries = await fs.promises.readdir(SOURCE_DIR);
  } catch (err) {
    console.error(`source dir not found: ${SOURCE_DIR}`);
    console.error("place originals there and re-run, or this is a fresh checkout without originals (expected on CI)");
    process.exit(0);
  }

  const sources = [];
  const warnings = [];
  const slugToSource = new Map();

  for (const name of entries) {
    if (name.startsWith(".")) continue;
    const ext = path.extname(name).toLowerCase();
    if (!SUPPORTED_EXT.has(ext)) {
      warnings.push(`skip unsupported: ${name}`);
      continue;
    }
    const slug = slugify(name);
    if (!slug) {
      warnings.push(`skip empty slug: ${name}`);
      continue;
    }
    if (slugToSource.has(slug)) {
      console.error(`\nslug collision: "${name}" and "${slugToSource.get(slug)}" both produce slug "${slug}"`);
      console.error("rename one of the source files and re-run");
      process.exit(1);
    }
    slugToSource.set(slug, name);
    sources.push({ slug, sourceName: name, sourcePath: path.join(SOURCE_DIR, name) });
  }

  console.log(`found ${sources.length} sources (${warnings.length} skipped)`);
  if (warnings.length) warnings.forEach((w) => console.log("  " + w));

  const altMap = await loadExistingAltMap();

  const concurrency = Math.max(2, Math.floor(os.cpus().length / 2));
  console.log(`processing with concurrency=${concurrency}`);

  const results = new Array(sources.length);
  let cursor = 0;
  let done = 0;

  async function worker() {
    while (true) {
      const i = cursor++;
      if (i >= sources.length) return;
      const src = sources[i];
      try {
        const r = await processOne(src);
        results[i] = r;
        done++;
        console.log(`${r.skipped ? "skip" : " ok "} [${done}/${sources.length}] ${src.sourceName}`);
      } catch (err) {
        console.error(`FAIL ${src.sourceName}: ${err.message}`);
        throw err;
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker));

  const manifest = results
    .filter(Boolean)
    .map((r) => buildManifestEntry(r, altMap.get(r.slug)));

  manifest.sort((a, b) => {
    const ay = a.year == null ? Infinity : a.year;
    const by = b.year == null ? Infinity : b.year;
    if (ay !== by) return ay - by;
    return a.slug.localeCompare(b.slug);
  });

  await fs.promises.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n");

  const emptyAlt = manifest.filter((m) => !m.alt).length;
  const noYear = manifest.filter((m) => m.year == null).length;
  console.log("");
  console.log(`wrote manifest: ${path.relative(ROOT, MANIFEST_PATH)}  (${manifest.length} entries)`);
  if (emptyAlt) console.log(`  ${emptyAlt} entries have empty alt text`);
  if (noYear) console.log(`  ${noYear} entries have no parseable year (sorted last)`);
  console.log("done");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
