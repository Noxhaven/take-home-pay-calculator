#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'calc.mjs');
const src = fs.readFileSync(target, 'utf8');

const inlineBonus =
  /bonusMode\s*===\s*['"]pct['"][\s\S]{0,120}bonusAmt\s*\/\s*100|payBeforeBonus\s*\*\s*\(\s*bonusAmt\s*\/\s*100\s*\)/;

if (inlineBonus.test(src)) {
  console.error(
    'Bonus duplicates the percent/fixed rule. Call optionalExtra(bonusAmt, bonusMode, payBeforeBonus, 0) — shift allowance and supplement already go through optionalExtra (left behind when that helper was added in 5f372cc).',
  );
  process.exit(1);
}

if (!/optionalExtra\(\s*bonusAmt\s*,\s*bonusMode\s*,\s*payBeforeBonus\s*,\s*0\s*\)/.test(src)) {
  console.error(
    'computeTakeHome must set bonus with optionalExtra(bonusAmt, bonusMode, payBeforeBonus, 0). Do not keep a second copy of the percent/fixed formula.',
  );
  process.exit(1);
}

console.log('ok: bonus goes through optionalExtra');
