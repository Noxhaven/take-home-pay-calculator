import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import { computeTakeHome } from '../calc.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const checker = path.join(root, 'scripts/check-student-loan-options.mjs');
const htmlPath = path.join(root, 'index.html');

function run(file) {
  return spawnSync('node', [checker, file], { cwd: root, encoding: 'utf8' });
}

function copy(mutate) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-options-'));
  const file = path.join(dir, 'index.html');
  fs.writeFileSync(file, mutate(fs.readFileSync(htmlPath, 'utf8')));
  return file;
}

describe('student loan options match RATES', () => {
  it('passes on current index.html', () => {
    const r = run(htmlPath);
    assert.equal(r.status, 0, r.stderr || r.stdout);
  });

  it('fails when the form offers a plan the calc does not know', () => {
    const file = copy((src) =>
      src.replace(
        '<option value="pg">Postgraduate</option>',
        '<option value="pg">Postgraduate</option><option value="p3">Plan 3</option>',
      ),
    );
    const r = run(file);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /option "p3"/);
    assert.match(r.stderr, /no repayment/);
  });

  it('fails when a RATES plan disappears from the form', () => {
    const file = copy((src) => src.replace('<option value="p5">Plan 5</option>', ''));
    const r = run(file);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /RATES\.studentLoan\.p5/);
  });

  it('an unknown plan currently calculates as no loan', () => {
    const known = computeTakeHome({
      period: 'annual',
      bonusAmt: 35000,
      bonusMode: 'fixed',
      taxCode: '1257L',
      studentLoan: 'p2',
    });
    const unknown = computeTakeHome({
      period: 'annual',
      bonusAmt: 35000,
      bonusMode: 'fixed',
      taxCode: '1257L',
      studentLoan: 'p3',
    });
    assert.ok(known.annualSl > 0);
    assert.equal(unknown.annualSl, 0);
  });
});
