import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import { computeTakeHome } from '../calc.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const checker = path.join(root, 'scripts/check-bonus-optional-extra.mjs');
const calcPath = path.join(root, 'calc.mjs');

function run(file) {
  return spawnSync('node', [checker, file], { cwd: root, encoding: 'utf8' });
}

describe('bonus uses optionalExtra (5f372cc duplicate)', () => {
  it('passes on current calc.mjs', () => {
    const r = run(calcPath);
    assert.equal(r.status, 0, r.stderr || r.stdout);
  });

  it('fails when the percent bonus formula is inlined again', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bonus-inline-'));
    const src = fs.readFileSync(calcPath, 'utf8').replace(
      'const bonus = optionalExtra(bonusAmt, bonusMode, payBeforeBonus, 0);',
      "const bonus = bonusAmt > 0 ? (bonusMode === 'pct' ? payBeforeBonus * (bonusAmt / 100) : bonusAmt) : 0;",
    );
    const file = path.join(dir, 'calc.mjs');
    fs.writeFileSync(file, src);
    const r = run(file);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /optionalExtra/);
  });

  it('percent bonus is a share of pay before bonus', () => {
    const out = computeTakeHome({
      period: 'monthly',
      rate: 10,
      hours: 10,
      shiftAllowAmt: 50,
      shiftAllowMode: 'fixed',
      bonusAmt: 10,
      bonusMode: 'pct',
      taxCode: 'BR',
      studentLoan: 'none',
    });
    assert.equal(out.payBeforeBonus, 150);
    assert.equal(out.bonus, 15);
    assert.equal(out.gross, 165);
  });

  it('fixed bonus is the amount entered', () => {
    const out = computeTakeHome({
      period: 'monthly',
      bonusAmt: 500,
      bonusMode: 'fixed',
      taxCode: 'BR',
      studentLoan: 'none',
    });
    assert.equal(out.bonus, 500);
    assert.equal(out.gross, 500);
  });
});
