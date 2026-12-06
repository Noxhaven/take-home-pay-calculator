import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const checker = path.join(root, 'scripts/check-statutory-rates.mjs');
const calcPath = path.join(root, 'calc.mjs');

function run(file) {
  return spawnSync('node', [checker, file], { cwd: root, encoding: 'utf8' });
}

function withCopy(mutate) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'statutory-'));
  const file = path.join(dir, 'calc.mjs');
  fs.writeFileSync(file, mutate(fs.readFileSync(calcPath, 'utf8')));
  return file;
}

describe('2026/27 statutory rates', () => {
  it('passes on current calc.mjs', () => {
    const r = run(calcPath);
    assert.equal(r.status, 0, r.stderr || r.stdout);
  });

  it('fails when the basic band is derived and the allowance is subtracted again', () => {
    const file = withCopy((src) =>
      src
        .replace(
          'const basicWidth = RATES.basicRateLimit;',
          'const basicWidth = RATES.basicRateCeiling - RATES.personalAllowance;',
        )
        .replace(
          'const higherCap = RATES.additionalRateLimit;',
          'const higherCap = RATES.additionalRateLimit - pa;',
        ),
    );
    const r = run(file);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /basicRateLimit/);
    assert.match(r.stderr, /income after allowances/);
  });

  it('fails when the Plan 2 threshold drifts from £29,385', () => {
    const file = withCopy((src) => src.replace('p2: { threshold: 29385', 'p2: { threshold: 28000'));
    const r = run(file);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /29385/);
  });
});
