// Checks the financial institutions lesson's sums (js/tutorial-banks.js).
import assert from 'node:assert/strict';
import { figures, covered, pool, run, fundAfter, HAIL, TIN, SPLIT, QUIZ } from '../js/tutorial-banks.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);
// Margin's worked example: 7% less 0.5% or 1.5% for ten years on $10,000.
near(fundAfter(10, 0.005), 18771.37, 0.01, 'cheap fund');
near(fundAfter(10, 0.015), 17081.44, 0.01, 'dear fund');

assert.equal(covered(300000), 250000);
assert.equal(covered(400000, 2), 400000);
assert.equal(covered(20000), 20000);

const F = figures();
near(F.expected, 1200, 1e-9, 'expected hail loss');
assert.ok(HAIL.premium > F.expected, 'the premium is more than the expected loss');
assert.equal(pool(4).left, 30000);
assert.ok(pool(6).left < 0, 'six hits is a bad year for the insurer');
assert.equal(SPLIT.bank + SPLIT.cover + SPLIT.fund, TIN);
assert.deepEqual(run(0.05), { want: 50000, cash: 50000, bonds: 0, short: 0 });
near(run(0.4).short, 150000, 1e-6, 'a run');

// What the verdicts claim.
assert.ok(F.good.split < 0, 'and that ends slightly down');
assert.ok(F.good.split < F.good.bank && F.good.bank < F.good.fund, 'cover costs something in an ordinary year');
for (const k of ['tin', 'bank', 'fund']) assert.ok(-F.bad[k] > TIN, `${k} can’t cover a hailstorm`);
assert.ok(-F.bad.split < 4000, 'the split plan can');

near(0.03 * 40000, 1200, 1e-9, 'question 3');
assert.equal(QUIZ[2].o[QUIZ[2].a], '$1,200');
console.log('banks lesson maths: all good');
