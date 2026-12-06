#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const htmlPath = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

const errors = [];
const numberInputs = [...html.matchAll(/<input\b[^>]*\btype="number"[^>]*>/gi)];
if (numberInputs.length === 0) {
  errors.push('index.html must keep its number inputs. Each one needs min="0".');
}
for (const tag of numberInputs) {
  if (/\bmin="0"/.test(tag[0])) continue;
  errors.push(
    `Number input must set min="0" (${tag[0]}). A negative pension percent or salary sacrifice increases take-home; clamp those in computeTakeHome and reject them on the form.`,
  );
}

if (errors.length) {
  for (const e of errors) console.error(e);
  process.exit(1);
}

console.log('ok: number inputs set min="0"');
