// Checks the shares lesson's maths (js/tutorial-shares.js) against worked answers.
import assert from 'node:assert/strict';
import { hpr, divYield, pe, eps, franked, lastInLine, indexReturn, plans, GALAH, NELL, FIRMS, OWED, QUIZ } from '../js/tutorial-shares.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

near(hpr(40, 44, 2), 0.15, 1e-12, 'holding period return, from the week 7 notes');
near(divYield(40, 2), 0.05, 1e-12, 'dividend yield, from the week 7 notes');
near(pe(30, 1.5), 20, 1e-12, 'P/E, from the week 7 notes');

// The Galah's own figures hang together.
near(eps(), 0.32, 1e-12, 'earnings per share');
near(FIRMS.galah.e, eps(), 1e-12, 'the ratios card uses the same earnings');
near(FIRMS.galah.p, GALAH.price, 0, 'and the same price');
assert.ok(GALAH.dividend * GALAH.shares < GALAH.profit, 'dividends come out of profit');
assert.equal(NELL.shares * GALAH.price, NELL.cash, 'Nell can afford 500 shares');
near(pe(GALAH.price, eps()), 12.5, 1e-9, 'Galah P/E');
near(hpr(4, 4.6, 0.2), 0.2, 1e-9, 'the return card opens on 20%');

// Franking: the profit is taxed once, at the shareholder's own rate.
for (const r of [0, 0.15, 0.3, 0.45]) {
  const f = franked(r);
  near(f.cash + f.credit, 100, 1e-9, 'cash plus credit is the whole profit');
  near(f.cash - f.due, f.keep, 1e-9, `what's kept at ${r}`);
}
near(franked(0.3).due, 5, 1e-9, 'top-up at 30%');
near(franked(0).due, -25, 1e-9, 'refund at 0%');

const owed = OWED.reduce((s, x) => s + x[1], 0);
assert.equal(lastInLine(owed).owners, 0);
assert.equal(lastInLine(owed + 10000).each, 1);
assert.deepEqual(lastInLine(10000).paid.map((p) => p.got), [4000, 6000]);

near(indexReturn(false), 0.146, 1e-9, 'plain average');
near(indexReturn(true), 0.0402, 1e-9, 'weighted by size');

const F = plans();
near(F.all[0], -1200, 1e-6, 'all Galah, bad year');
near(F.fund[0], -400, 1e-6, 'index fund, bad year');
near(F.both[0], -480, 1e-6, 'mostly fund, bad year');
near(F.bank[0], 80, 1e-6, 'bank');

near(hpr(10, 11, 0.5), 0.15, 1e-12, 'question 1');
assert.equal(QUIZ[0].o[QUIZ[0].a], '15%');
near(pe(18, 1.2), 15, 1e-9, 'question 2');
assert.equal(QUIZ[1].o[QUIZ[1].a], '15');
console.log('shares lesson maths: all good');
