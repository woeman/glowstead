// Checks the financial system lesson's sums (js/tutorial-system.js).
import assert from 'node:assert/strict';
import { figures, spread, FREEZER, QUIZ } from '../js/tutorial-system.js';

const F = figures();
assert.ok(F.town > FREEZER, 'the town has enough between them');
assert.ok(F.direct < FREEZER, 'but not on terms that suit');
assert.equal(F.direct + F.short, FREEZER);
assert.equal(F.keeps, 200);
assert.equal(F.raised, 2000);
// Margin's worked example: 4% and 6.5% on $10,000 leaves $250.
assert.ok(Math.abs(spread(0.04, 0.065, 10000).keeps - 250) < 1e-9);
assert.ok(Math.abs(spread(0.03, 0.075, 20000).keeps - 900) < 1e-9);
assert.equal(QUIZ[2].o[QUIZ[2].a], '$900');
console.log('system lesson maths: all good');
