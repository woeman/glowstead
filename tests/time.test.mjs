// Checks the time value of money lesson's sums (js/tutorial-time.js).
import assert from 'node:assert/strict';
import { figures, simple, fv, pv, doubling, seventyTwo, NOW, LATER, WAIT, RATE, QUIZ } from '../js/tutorial-time.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);
// Margin's worked examples.
near(simple(5000, 0.06, 3), 900, 1e-9, 'simple interest');
near(fv(5000, 0.06, 3), 5955.08, 0.01, 'future value');
near(pv(20000, 0.05, 4), 16454.05, 0.01, 'present value');

const F = figures();
near(F.grown, 6077.53, 0.01, '$5,000 for 4 years at 5%');
near(F.worth, 4936.21, 0.01, '$6,000 in 4 years at 5%');
near(F.even, 0.04664, 0.00001, 'the level rate');
near(fv(NOW, F.even, WAIT), LATER, 1e-6, 'level means level');
assert.ok(F.grown > LATER && F.worth < NOW, 'both ways round, taking it now wins at 5%');
assert.ok(pv(LATER, 0.04, WAIT) > NOW, 'and waiting wins at 4%');
assert.equal(RATE, 0.05);
near(F.pump, 6268.21, 0.01, 'the pump');

near(doubling(0.18), 4.19, 0.01, 'a card at 18%');
near(fv(1, 0.12, 36) / fv(1, 0.06, 36), 7.26, 0.01, '12% against 6% over 36 years');

near(fv(3000, 0.04, 2), 3244.8, 1e-9, 'question 1');
assert.equal(QUIZ[0].o[QUIZ[0].a], '$3,244.80');
near(pv(9000, 0.06, 3), 7556.57, 0.01, 'question 2');
assert.equal(seventyTwo(0.06), 12);
near(doubling(0.06), 11.9, 0.01, 'question 3');
console.log('time lesson maths: all good');
