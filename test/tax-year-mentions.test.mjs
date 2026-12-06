import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const checker = path.join(root, 'scripts/check-tax-year-mentions.mjs');

function run(files = []) {
  return spawnSync('node', [checker, ...files], { cwd: root, encoding: 'utf8' });
}

describe('tax year copies match TAX_YEAR', () => {
  it('passes on index.html and manifest.webmanifest', () => {
    const r = run();
    assert.equal(r.status, 0, r.stderr || r.stdout);
  });

  it('fails when the manifest tax year drifts', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tax-year-'));
    const file = path.join(dir, 'manifest.webmanifest');
    const src = fs
      .readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8')
      .replace('2026/27', '2025/26');
    fs.writeFileSync(file, src);
    const r = run([file]);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /2025\/26/);
    assert.match(r.stderr, /TAX_YEAR is 2026\/27/);
  });

  it('fails when the no-JS label drifts', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tax-year-'));
    const file = path.join(dir, 'index.html');
    const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace('2026/27', '2024/25');
    fs.writeFileSync(file, src);
    const r = run([file]);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /2024\/25/);
    assert.match(r.stderr, /Change this copy to 2026\/27/);
  });
});
