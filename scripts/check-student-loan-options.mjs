#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RATES } from '../calc.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const htmlPath = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

const errors = [];
const block = html.match(/<select\b[^>]*\bid="sl"[^>]*>([\s\S]*?)<\/select>/i);
if (!block) {
  console.error(
    'index.html must include <select id="sl"> whose option values are the keys of RATES.studentLoan. An unknown plan is treated as no repayment.',
  );
  process.exit(1);
}

const values = [];
for (const tag of block[1].matchAll(/<option\b[^>]*>/gi)) {
  const quoted = tag[0].match(/\bvalue\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
  values.push(quoted ? quoted[1] ?? quoted[2] : '');
}

const keys = Object.keys(RATES.studentLoan);
const allowed = new Set(['', ...keys]);

for (const value of values) {
  if (allowed.has(value)) continue;
  errors.push(
    `Student loan option "${value}" is not a key of RATES.studentLoan (${keys.join(', ')}). Add the plan in calc.mjs or remove the option. computeTakeHome treats an unknown plan as no repayment.`,
  );
}
for (const key of keys) {
  if (values.includes(key)) continue;
  errors.push(
    `RATES.studentLoan.${key} has no <option value="${key}"> in <select id="sl">. Add that option so the form can select it.`,
  );
}

if (errors.length) {
  for (const e of errors) console.error(e);
  process.exit(1);
}

console.log('ok: student loan options match RATES.studentLoan');
