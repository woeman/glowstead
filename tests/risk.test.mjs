// Checks the risk and return lesson's maths (js/tutorial-risk.js) against worked answers.
// Run: node tests/risk.test.mjs
import assert from 'node:assert/strict';
import { expected, spread, mix, portfolioRisk, capm, figures, SEASONS, LIMIT, QUIZ } from '../js/tutorial-risk.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

near(SEASONS.reduce((s, x) => s + x.p, 0), 1, 1e-12, 'the chances add to 1');
// Margin's own worked example: 30% chance of 20%, 50% of 8%, 20% of -10% is 8%.
near(expected([0.2, 0.08, -0.1], [0.3, 0.5, 0.2]), 0.08, 1e-12, 'textbook expected return');
// Margin's own standard deviation question: 10%, 6%, 2% at 0.3, 0.4, 0.3 is 3.10%.
near(spread([0.1, 0.06, 0.02], [0.3, 0.4, 0.3]), 0.031, 0.0001, 'textbook standard deviation');

const F = figures();
near(F.wheat.er, 0.06, 1e-12, 'wheat expected');
near(F.salt.er, 0.07, 1e-12, 'saltbush expected');
near(F.salt.sd, 0.0458, 0.0001, 'saltbush spread');
near(F.gourd.er, 0.12, 1e-12, 'gourds expected');
near(F.gourd.sd, 0.2337, 0.0001, 'gourds spread');
near(F.gourd.worst, -800, 1e-9, 'gourds in a dry season');
near(F.half.er, 0.095, 1e-12, 'half and half expected');
near(F.half.sd, 0.0999, 0.0001, 'half and half spread');
near(F.half.worst, -200, 1e-9, 'half and half in a dry season');
near(F.fifth.er, 0.08, 1e-12, 'one-fifth gourds expected');
near(F.fifth.sd, 0.029, 0.0001, 'one-fifth gourds spread');

// What the cards claim.
assert.ok(F.wheat.sd < F.salt.sd && F.salt.sd < F.gourd.sd && F.wheat.er < F.salt.er && F.salt.er < F.gourd.er, 'more return comes with more risk');
assert.ok(F.fifth.er > F.salt.er && F.fifth.sd < F.salt.sd, 'a few gourds: more return, less risk than all saltbush');
assert.ok(F.fifth.er > F.wheat.er && F.fifth.sd < F.wheat.sd, 'and better than all wheat on both');
assert.ok(mix(0.2).every((r) => r > 0), 'one-fifth gourds makes money in every season');
assert.ok(-F.gourd.worst > LIMIT, 'all gourds breaks the limit');
for (const k of ['half', 'fifth', 'wheat', 'salt']) assert.ok(-F[k].worst <= LIMIT, `${k} stays inside the limit`);

// Spreading: one share is all its own swing, many shares fall towards the market's swing.
near(portfolioRisk(1).total, 0.24, 1e-12, 'one share');
near(portfolioRisk(2).total, 0.1897, 0.0001, 'two shares');
near(portfolioRisk(1e9).total, 0.12, 1e-6, 'the floor');
near(portfolioRisk(20).total, 0.1287, 0.0001, 'twenty shares');

near(capm(1.2), 0.112, 1e-12, 'CAPM, from Margin’s tutorial');
near(capm(1), 0.1, 1e-12, 'a beta of 1 earns the market return');

// The check questions' answers.
near(expected([0.1, 0.04, -0.06], [0.5, 0.3, 0.2]), 0.05, 1e-12, 'question 1');
assert.equal(QUIZ[0].o[QUIZ[0].a], '5.0%');
near(capm(1.5), 0.13, 1e-12, 'question 3');
assert.equal(QUIZ[2].o[QUIZ[2].a], '13%');

console.log('risk lesson maths: all good');
