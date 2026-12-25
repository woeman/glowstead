// Checks the regulators lesson's sums (js/tutorial-watchdogs.js).
import assert from 'node:assert/strict';
import { losses, covered, grown, parking, BANK, MAIL, ADVICE, QUIZ } from '../js/tutorial-watchdogs.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

assert.equal(BANK.deposits + BANK.capital, BANK.loans, 'the bank balances');
near(losses(0.03).capital, 7, 1e-9, '3% bad loans');
near(losses(0.1).capital, 0, 1e-9, '10% uses up the capital');
near(losses(0.1).short, 0, 1e-9, 'but nobody else loses yet');
near(losses(0.15).short, 5, 1e-9, '15% reaches depositors');

assert.deepEqual(covered(300000, 1), { safe: 250000, over: 50000 });
assert.deepEqual(covered(400000, 2), { safe: 400000, over: 0 });
const F = parking();
assert.equal(F.two.over, 0);
assert.equal(F.one.over, 150000);
assert.equal(F.same.over, F.one.over, 'two brands on one licence are no better than one bank');
near(F.one.interest - F.two.interest, 600, 1e-6, 'the price of splitting it');

near(grown(ADVICE.plain), 34162.89, 0.01, 'the plain fund');
near(grown(ADVICE.fancy), 29604.89, 0.01, 'the prestige fund');
assert.ok(MAIL.every((m) => ['APRA', 'ASIC', 'RBA', 'ACCC', 'AFCA'].includes(m.a)));

assert.equal(QUIZ[0].o[QUIZ[0].a], '$250,000');
near(losses(0.05, { loans: 200, deposits: 184, capital: 16 }).capital, 6, 1e-9, 'question 2');
assert.equal(QUIZ[2].o[QUIZ[2].a], 'AFCA');
console.log('watchdogs lesson sums: all good');
