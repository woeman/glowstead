// Checks the consumer credit lesson's maths (js/tutorial-credit.js) against worked answers.
// Run: node tests/credit.test.mjs
import assert from 'node:assert/strict';
import { repayment, comparisonRate, figures, cardPayoff, dealerPayoff, cashYear, PRICE } from '../js/tutorial-credit.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

// The amortisation formula against a known answer: $10,000 at 12% a year over 12 months is $888.49.
near(repayment(10000, 0.12, 12), 888.49, 0.01, 'textbook repayment');
// No interest: just the price split evenly.
assert.equal(repayment(6000, 0, 12), 500);
// With no fees the comparison rate is the interest rate.
near(comparisonRate(6000, 0, repayment(6000, 0.085, 24), 24), 0.085, 1e-6, 'comparison rate without fees');

const F = figures();
// Co-op: 8.5% over 24 months, $100 set-up fee.
assert.equal(F.coop.pay, 272.73);
near(F.coop.extra, 645.52, 0.01, 'Co-op extra cost');
near(F.coop.comparison * 100, 10.18, 0.01, 'Co-op comparison rate');
// Dustbowl: 7.5%, $300 set-up and $10 a month. Lower interest rate, higher comparison rate, dearer.
assert.equal(F.dust.pay, 270);
near(F.dust.extra, 1020, 0.01, 'Dustbowl extra cost');
near(F.dust.comparison * 100, 16.33, 0.01, 'Dustbowl comparison rate');
assert.ok(F.dust.rate < F.coop.rate && F.dust.comparison > F.coop.comparison && F.dust.extra > F.coop.extra);

// Dealer 0%: on time costs only the fees; $300 a month leaves $2,400 to run at 24%.
assert.equal(F.onTime.months, 12);
assert.equal(F.onTime.extra, 160);
assert.equal(F.slow.left, 2400);
assert.equal(F.slow.months, 21);
near(F.slow.interest, 241.84, 0.01, 'dealer interest after 12 months');

// Card at 20%: minimum (3% or $30) vs $280 a month.
assert.equal(F.cardMin.months, 178);
assert.ok(F.cardMin.interest > PRICE, 'minimum-only interest is more than the harvester');
assert.equal(F.cardSteady.months, 27);
near(F.cardSteady.interest, 1484.94, 0.01, 'card at $280 a month');
// A card paid at $500 a month clears faster than at $280.
assert.ok(cardPayoff(6000, { rate: 0.2, fixed: 500 }).months < F.cardSteady.months);
assert.equal(dealerPayoff(500).extra, 160);

// Saving: $500 spare a month on average, 12 months, four harvests of contractor fees.
assert.equal(F.spare, 500);
assert.equal(F.saveMonths, 12);
assert.equal(F.saveCost, 600);

// Cash flow: short in month 2, back above zero at the first harvest.
const y = cashYear(F.coop.pay);
assert.ok(y[1] < 0 && y[2] > 0, `cash year ${y}`);
near(y[1], -545.46, 0.01, 'month 2 shortfall');

console.log('credit lesson maths: all good');
