// Checks the bonds lesson's maths (js/tutorial-bonds.js) against worked answers.
import assert from 'node:assert/strict';
import { price, pv, currentYield, outcomes, BOND, QUIZ } from '../js/tutorial-bonds.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

near(pv(1000, 3, 0.05), 863.84, 0.005, 'a zero-coupon bond, from the week 6 notes');
near(price({ face: 1000, coupon: 0.05, years: 5 }, 0.06), 957.88, 0.005, 'a five-year bond, from the week 6 notes');
near(price({ face: 1000, coupon: 0.05, years: 3 }, 0.06), 973.27, 0.005, 'a three-year bond, from the week 6 notes');
near(price(BOND, 0.05), 1000, 1e-9, 'at par when the market pays the coupon rate');
near(price(BOND, 0.07), 947.51, 0.01, 'rates up to 7%');
near(price(BOND, 0.03), 1056.57, 0.01, 'rates down to 3%');
near(currentYield(BOND, price(BOND, 0.07)), 0.05277, 0.00001, 'current yield at a discount');

// Longer bonds swing further, both ways.
const swing = (n, d) => price({ ...BOND, years: n }, 0.05 + d) / 1000 - 1;
for (const d of [0.01, -0.01]) for (const [a, b] of [[1, 3], [3, 10], [10, 30]]) assert.ok(Math.abs(swing(b, d)) > Math.abs(swing(a, d)), `${b} years swings more than ${a}`);

const F = outcomes();
assert.deepEqual([F.town.calm, F.town.up, F.tin.calm, F.junk.calm, F.junk.worst].map(Math.round), [1150, 1150, 1000, 1300, 400]);
near(F.long.calm, 1150, 1e-6, 'the long bond is level if rates hold');
near(F.long.up, 1042.21, 0.01, 'and behind if they rise');

near(pv(1000, 2, 0.06), 890, 0.005, 'question 2');
assert.equal(QUIZ[1].o[QUIZ[1].a], '$890.00');
near(50 / 950, 0.0526, 0.00005, 'question 3');
assert.equal(QUIZ[2].o[QUIZ[2].a], '5.26%');
console.log('bonds lesson maths: all good');
