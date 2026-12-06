#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'calc.mjs');
const src = fs.readFileSync(target, 'utf8');
const { RATES, TAX_YEAR } = await import(pathToFileURL(target).href + '?t=' + Date.now());

const errors = [];
const eq = (actual, expected, message) => {
  if (actual !== expected) errors.push(`${message} Expected ${expected}, found ${actual}.`);
};

if (TAX_YEAR !== '2026/27') {
  errors.push(
    `TAX_YEAR must stay 2026/27 while these figures are the 2026/27 statute. Found ${TAX_YEAR}. Update the figures and this check together.`,
  );
}

eq(RATES.personalAllowance, 12570, 'RATES.personalAllowance must be the 2026/27 Personal Allowance (£12,570).');
eq(RATES.taperFrom, 100000, 'RATES.taperFrom must be the £100,000 Personal Allowance income limit.');
eq(
  RATES.basicRateLimit,
  37700,
  'RATES.basicRateLimit must be £37,700, the basic rate limit on income after allowances. Do not derive it as basicRateCeiling - personalAllowance.',
);
eq(RATES.basicRateCeiling, 50270, 'RATES.basicRateCeiling must be the published gross higher-rate threshold £50,270.');
eq(
  RATES.additionalRateLimit,
  125140,
  'RATES.additionalRateLimit must be £125,140 of income after allowances, where the 45% rate starts. Do not subtract the code allowance from it.',
);
eq(RATES.basicRate, 0.2, 'Basic rate must be 20%.');
eq(RATES.higherRate, 0.4, 'Higher rate must be 40%.');
eq(RATES.additionalRate, 0.45, 'Additional rate must be 45%.');

if (RATES.personalAllowance + RATES.basicRateLimit !== RATES.basicRateCeiling) {
  errors.push(
    'basicRateCeiling must equal personalAllowance + basicRateLimit (12,570 + 37,700 = 50,270). Fix the three RATES fields so that identity holds.',
  );
}
if (RATES.taperFrom + 2 * RATES.personalAllowance !== RATES.additionalRateLimit) {
  errors.push(
    'The standard Personal Allowance must taper to zero exactly at the additional-rate limit: taperFrom + 2 * personalAllowance must equal additionalRateLimit (100,000 + 2 × 12,570 = 125,140).',
  );
}

const ni = {
  weekly: { pt: 242, uel: 967, main: 0.08, upper: 0.02 },
  monthly: { pt: 1048, uel: 4189, main: 0.08, upper: 0.02 },
  annual: { pt: 12570, uel: 50270, main: 0.08, upper: 0.02 },
};
for (const period of Object.keys(ni)) {
  for (const key of Object.keys(ni[period])) {
    eq(
      RATES.ni?.[period]?.[key],
      ni[period][key],
      `RATES.ni.${period}.${key} must match the 2026/27 Class 1 category A figure published by GOV.UK.`,
    );
  }
}

const loans = {
  p1: { threshold: 26900, rate: 0.09 },
  p2: { threshold: 29385, rate: 0.09 },
  p4: { threshold: 33795, rate: 0.09 },
  p5: { threshold: 25000, rate: 0.09 },
  pg: { threshold: 21000, rate: 0.06 },
};
for (const plan of Object.keys(loans)) {
  eq(
    RATES.studentLoan?.[plan]?.threshold,
    loans[plan].threshold,
    `RATES.studentLoan.${plan}.threshold must be the published 2026/27 repayment threshold (do not echo RATES back from the test).`,
  );
  eq(
    RATES.studentLoan?.[plan]?.rate,
    loans[plan].rate,
    `RATES.studentLoan.${plan}.rate must be the published 2026/27 repayment rate.`,
  );
}
if (RATES.studentLoan?.none !== null) errors.push('RATES.studentLoan.none must be null.');

if (/basicRateCeiling\s*-\s*(RATES\.)?personalAllowance/.test(src)) {
  errors.push(
    'Do not derive the basic-rate band as basicRateCeiling - personalAllowance. Use RATES.basicRateLimit (£37,700 of income after allowances).',
  );
}
if (/additionalRate(?:From|Limit)\s*-\s*pa\b/.test(src)) {
  errors.push(
    'Do not subtract the code allowance from the additional-rate limit. The 45% rate starts at £125,140 of income after allowances (GOV.UK). That figure is already taxable income.',
  );
}
if (!/\bbasicRateLimit\b/.test(src)) {
  errors.push('Name the basic-rate band RATES.basicRateLimit and use it in calcAnnualIncomeTax.');
}
if (!/RATES\.additionalRateLimit\b/.test(src)) {
  errors.push('calcAnnualIncomeTax must cap the 40% band at RATES.additionalRateLimit.');
}

if (errors.length) {
  for (const e of errors) console.error(e);
  process.exit(1);
}

console.log('ok: 2026/27 statutory rates and taxable-income bands');
