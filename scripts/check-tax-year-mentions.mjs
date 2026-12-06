#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const calc = fs.readFileSync(path.join(root, 'calc.mjs'), 'utf8');
const yearMatch = calc.match(/export const TAX_YEAR\s*=\s*'(20\d{2}\/\d{2})'/);
if (!yearMatch) {
  console.error(
    "calc.mjs must export const TAX_YEAR = '20YY/YY'. index.html and manifest.webmanifest must copy that exact string.",
  );
  process.exit(1);
}
const taxYear = yearMatch[1];

const targets = process.argv.slice(2).length
  ? process.argv.slice(2).map((f) => path.resolve(f))
  : [path.join(root, 'index.html'), path.join(root, 'manifest.webmanifest')];

const errors = [];
for (const file of targets) {
  const relRaw = path.relative(root, file);
  const rel = relRaw.startsWith('..') ? path.basename(file) : relRaw;
  const text = fs.readFileSync(file, 'utf8');
  const years = text.match(/20\d{2}\/\d{2}/g) || [];
  if (years.length === 0) {
    errors.push(
      `${rel} does not mention the tax year. Set it to calc.mjs TAX_YEAR (${taxYear}) — the no-JS label and the manifest description are not allowed to drop it.`,
    );
    continue;
  }
  for (const y of years) {
    if (y !== taxYear) {
      errors.push(
        `${rel} says ${y} but calc.mjs TAX_YEAR is ${taxYear}. Change this copy to ${taxYear}. Do not leave a second hard-coded tax year.`,
      );
    }
  }
}

if (errors.length) {
  for (const e of errors) console.error(e);
  process.exit(1);
}

console.log(`ok: tax year copies match TAX_YEAR ${taxYear}`);
