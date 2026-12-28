#!/usr/bin/env node
/*
 * Minify the frontend-admin static assets at build time.
 *
 * Usage: node minify.js [srcDir] [outDir]
 *
 * Recursively copies srcDir into outDir, minifying our own JavaScript,
 * HTML and CSS on the way. Vendored third-party code (lib/ and
 * node_modules/ directories) is copied through untouched.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { minify: minifyJs } = require('terser');
const { minify: minifyHtml } = require('html-minifier-terser');
const CleanCSS = require('clean-css');

const srcDir = path.resolve(process.argv[2] || 'static');
const outDir = path.resolve(process.argv[3] || 'static.min');
const SKIP_DIRS = new Set(['lib', 'node_modules']);

const stats = { files: 0, before: 0, after: 0 };

async function minifyFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const source = fs.readFileSync(filePath, 'utf8');
  let minified;

  if (ext === '.js') {
    const result = await minifyJs(source, {
      compress: true,
      mangle: true,
      format: { comments: false }
    });
    if (result.error) {
      throw new Error(filePath + ': ' + result.error);
    }
    minified = result.code;
  } else if (ext === '.html') {
    minified = await minifyHtml(source, {
      collapseWhitespace: true,
      removeComments: true,
      minifyJS: true,
      minifyCSS: true
    });
  } else if (ext === '.css') {
    minified = new CleanCSS({ level: 2 }).minify(source).styles;
  } else {
    return;
  }

  fs.writeFileSync(filePath, minified);
  stats.files++;
  stats.before += source.length;
  stats.after += minified.length;
  console.log(
    path.relative(srcDir, filePath) +
    ': ' + source.length + ' -> ' + minified.length + ' bytes'
  );
}

async function walkAsync(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) {
        continue;
      }
      await walkAsync(fullPath);
    } else if (/\.(js|html|css)$/i.test(entry.name)) {
      await minifyFile(fullPath);
    }
  }
}

async function main() {
  if (!fs.existsSync(srcDir)) {
    console.error('Source directory not found: ' + srcDir);
    process.exit(1);
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.cpSync(srcDir, outDir, { recursive: true });
  await walkAsync(outDir);

  const saved = stats.before - stats.after;
  const pct = stats.before ? (100 * saved / stats.before).toFixed(1) : '0.0';
  console.log(
    'Minified ' + stats.files + ' files: ' +
    stats.before + ' -> ' + stats.after + ' bytes (' + pct + '% smaller)'
  );
}

main().catch(function(err) {
  console.error(err && err.stack || err);
  process.exit(1);
});
