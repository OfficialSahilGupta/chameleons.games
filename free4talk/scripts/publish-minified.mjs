/**
 * publish-minified.mjs — Builds a clean, minified distribution of free4talk/
 * into the target published repo folder WITHOUT modifying local readable source.
 *
 * Uses local workspace rolldown + lightningcss (zero external downloads).
 * Usage:
 *   node free4talk/scripts/publish-minified.mjs /tmp/trinetra-chameleons-free4talk/chameleons
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.resolve(__dirname, '..');
const ROOT_DIR = path.resolve(SRC_DIR, '..');
const OUT_DIR = path.resolve(process.argv[2] || '/tmp/trinetra-chameleons-free4talk/chameleons');

const require = createRequire(import.meta.url);
const { rolldown } = require(path.join(ROOT_DIR, 'node_modules/rolldown'));
const lightningcss = require(path.join(ROOT_DIR, 'node_modules/lightningcss'));

const JS_FILES = [
  'free4talk.js',
  'icons.js',
  'audio.js',
  'girgit-pairs.js',
  'words.js',
  'engine.js',
  'main.js',
];

const COPYRIGHT_BANNER = '/*! Copyright (c) 2026 trinetra-world. All Rights Reserved. */';

async function main() {
  const outAssets = path.join(OUT_DIR, 'assets');
  fs.mkdirSync(outAssets, { recursive: true });

  // Copy static files
  for (const rel of ['index.html', 'icon.png', path.join('assets', 'favicon.svg')]) {
    fs.copyFileSync(path.join(SRC_DIR, rel), path.join(OUT_DIR, rel));
  }

  let totalRaw = 0;
  let totalMin = 0;

  // Minify every JS file individually as standalone script (preserves window.* globals)
  for (const file of JS_FILES) {
    const srcPath = path.join(SRC_DIR, 'assets', file);
    const dstPath = path.join(outAssets, file);
    const rawSize = fs.statSync(srcPath).size;

    const bundle = await rolldown({
      input: srcPath,
      treeshake: false,
    });
    const { output } = await bundle.generate({
      format: 'iife',
      minify: true,
      legalComments: 'none',
    });
    await bundle.close();

    const minCode = COPYRIGHT_BANNER + '\n' + output[0].code;
    fs.writeFileSync(dstPath, minCode, 'utf8');
    const minSize = Buffer.byteLength(minCode, 'utf8');
    totalRaw += rawSize;
    totalMin += minSize;
    console.log(`  JS  ${file.padEnd(18)} ${(rawSize / 1024).toFixed(1).padStart(6)} KB -> ${(minSize / 1024).toFixed(1).padStart(6)} KB`);
  }

  // Minify CSS
  {
    const srcPath = path.join(SRC_DIR, 'assets', 'style.css');
    const dstPath = path.join(outAssets, 'style.css');
    const rawBuf = fs.readFileSync(srcPath);
    const res = lightningcss.transform({
      filename: 'style.css',
      code: rawBuf,
      minify: true,
    });
    const minBuf = Buffer.concat([Buffer.from(COPYRIGHT_BANNER + '\n'), res.code]);
    fs.writeFileSync(dstPath, minBuf);
    totalRaw += rawBuf.length;
    totalMin += minBuf.length;
    console.log(`  CSS ${'style.css'.padEnd(18)} ${(rawBuf.length / 1024).toFixed(1).padStart(6)} KB -> ${(minBuf.length / 1024).toFixed(1).padStart(6)} KB`);
  }

  // Privacy guard: block personal references from entering public output
  const piiRe = /sahil|officialsahilgupta/i;
  for (const rel of ['index.html', 'assets/favicon.svg', 'assets/style.css', ...JS_FILES.map((f) => 'assets/' + f)]) {
    const content = fs.readFileSync(path.join(OUT_DIR, rel), 'utf8');
    if (piiRe.test(content)) {
      throw new Error(`PRIVACY CHECK FAILED in ${rel}`);
    }
  }

  const pct = ((1 - totalMin / totalRaw) * 100).toFixed(1);
  console.log(`\nDone! ${(totalRaw / 1024).toFixed(1)} KB -> ${(totalMin / 1024).toFixed(1)} KB (-${pct}%), 0 privacy leaks.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
