// Checks the compounding lesson's sums (js/tutorial-compound.js).
import assert from 'node:assert/strict';
import { figures, ear, grow, rateFor, timeFor, bonusEar, BANKS, QUIZ } from '../js/tutorial-compound.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);
// Margin's worked examples.
near(ear(0.06, 12), 0.0617, 0.00005, '6% monthly');
near(ear(0.21, 365), 0.2336, 0.00005, '21% daily');
near(rateFor(10000, 14000, 5), 0.0696, 0.00005, 'finding the rate');
near(timeFor(2000, 3000, 0.045), 9.21, 0.005, 'finding the time');

const F = figures();
near(F.mutual, 0.06, 1e-12, 'yearly: EAR is the APR');
near(F.halt, 0.0606, 0.00005, 'Halt Savings');
near(F.card, 0.2213, 0.00005, 'the card');
near(F.merv, 0.0577, 0.00005, 'Merv');
near(F.roof, 8.07, 0.005, 'the roof');
near(Math.log(1.6), 0.47, 0.00005, 'ln 1.6');
near(Math.log(1.06), 0.0583, 0.00005, 'ln 1.06');

// What the cards claim.
assert.ok(BANKS.bonus.apr > BANKS.mutual.apr && BANKS.mutual.apr > BANKS.halt.apr, 'the posters, in order');
assert.ok(F.halt > F.mutual && F.mutual > F.bonus, 'the true rates, exactly backwards');
assert.ok(F.perfect > F.halt && bonusEar(1) > F.halt && bonusEar(2) < F.halt, 'one missed month is fine, two is not');
near(bonusEar(12), ear(0.01, 12), 1e-12, 'every month missed');
near(grow(10000, 0.06, 365, 1) - grow(10000, 0.06, 12, 1), 1.53, 0.01, 'daily against monthly');

near(ear(0.08, 4), 0.0824, 0.00005, 'question 1');
near(ear(0.08, 12), 0.083, 0.00005, 'question 1, monthly');
near(ear(0.09, 365), 0.0942, 0.00005, 'question 2');
near(rateFor(2000, 2420, 2), 0.1, 1e-12, 'question 3');
assert.deepEqual(QUIZ.map((q) => q.o[q.a]), ['8.24%', 'Loan B', '10%']);
console.log('compound lesson maths: all good');
