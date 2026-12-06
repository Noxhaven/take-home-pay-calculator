import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import { computeTakeHome } from '../calc.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const checker = path.join(root, 'scripts/check-non-negative-inputs.mjs');

function monthly(extra) {
  return computeTakeHome({
    period: 'monthly',
    bonusAmt: 1000,
    bonusMode: 'fixed',
    taxCode: '1257L',
    studentLoan: 'none',
    ...extra,
  });
}

describe('non-negative pay inputs', () => {
  it('returns null when the period is missing or unknown', () => {
    assert.equal(computeTakeHome({}), null);
    assert.equal(computeTakeHome({ period: 'fortnightly' }), null);
  });

  it('negative pension percent does not increase take-home', () => {
    const base = monthly({ pensionPct: 0 });
    const neg = monthly({ pensionPct: -10 });
    assert.equal(neg.pension, 0);
    assert.equal(neg.payAfterSacrifice, base.payAfterSacrifice);
    assert.equal(neg.net, base.net);
  });

  it('negative extra sacrifice does not increase take-home', () => {
    const base = monthly({ extraSacrifice: 0 });
    const neg = monthly({ extraSacrifice: -100 });
    assert.equal(neg.extraSacrifice, 0);
    assert.equal(neg.net, base.net);
  });

  it('negative hours do not reduce other pay', () => {
    const out = computeTakeHome({
      period: 'monthly',
      rate: 20,
      hours: -5,
      bonusAmt: 500,
      bonusMode: 'fixed',
      taxCode: '1257L',
      studentLoan: 'none',
    });
    assert.equal(out.basicPay, 0);
    assert.equal(out.gross, 500);
  });

  it('passes on current index.html', () => {
    const r = spawnSync('node', [checker], { cwd: root, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr || r.stdout);
  });

  it('fails when a number input drops min="0"', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'min0-'));
    const file = path.join(dir, 'index.html');
    const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replaceAll(' min="0"', '');
    fs.writeFileSync(file, src);
    const r = spawnSync('node', [checker, file], { cwd: root, encoding: 'utf8' });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /min="0"/);
  });
});
