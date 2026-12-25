// Checks the interest rates and foreign exchange lesson's sums (js/tutorial-rates.js).
import assert from 'node:assert/strict';
import { figures, repayment, realExact, toAud, roundTrip, BORROWERS, BILL, LOAN, FX, YEN, QUIZ } from '../js/tutorial-rates.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);
// Margin's worked example: $600,000 over 30 years.
near(repayment(600000, 0.06, 360), 3597.30, 0.01, 'repayment at 6%');
near(repayment(600000, 0.0625, 360), 3694.30, 0.01, 'repayment at 6.25%');
near(realExact(0.05, 0.03), 0.01942, 0.00001, 'exact Fisher');
near(toAud(1000, 0.65), 1538.46, 0.01, 'US$1,000');
near(FX.now * YEN, 97.5, 1e-9, 'AUD/JPY');

const F = figures();
near(BORROWERS.find((b) => b.id === 'farm').parts.reduce((s, x) => s + x, 0), LOAN.rate * 100, 1e-9, 'the farm loan’s parts add up to its rate');
near(F.aud, 10000, 1e-6, 'gourds at today’s rate');
assert.ok(F.extra > 25 && F.extra < 35, `about $30 a month: ${F.extra}`);
assert.ok(F.wait.high < BILL && F.half.high > BILL && F.lock.high > BILL, 'only waiting can miss the bills');
assert.ok(F.wait.low > F.half.low && F.half.low > F.lock.low, 'waiting gains most if the dollar falls');

const air = roundTrip(1000, 0.08);
near(air.back, 1000 * 0.92 / 1.08, 1e-9, 'there and back');

near(0.052 - 0.034, 0.018, 1e-12, 'question 1');
assert.equal(QUIZ[0].o[QUIZ[0].a], '1.8%');
near(toAud(320, 0.64), 500, 1e-9, 'question 3');
assert.equal(QUIZ[2].o[QUIZ[2].a], 'A$500');
console.log('rates lesson maths: all good');
