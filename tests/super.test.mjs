// Checks the super lesson's maths (js/tutorial-super.js) against worked answers.
import assert from 'node:assert/strict';
import { guarantee, yearly, pile, alone, path, fundEnd, OPTIONS, OLD, EARN, QUIZ } from '../js/tutorial-super.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

near(guarantee(800), 96, 1e-9, '12% of $800, from the week 11 notes');
near(pile(2550, 40, 0.07), 509069.54, 1, 'forty years at 7%, from the week 11 notes');
near(pile(2550, 40, 0.06), 394643.01, 1, 'and at 6%');
near(yearly(), 2652, 1e-9, '$60 a week for a year, less 15%');

// What the cards say.
const at = (n) => pile(yearly(), n, EARN);
assert.ok(at(10) - yearly() * 10 < yearly() * 10, 'the first decade is mostly money put in');
assert.ok(at(30) - yearly() * 30 > yearly() * 30, 'later, growth overtakes it');
const each = alone(OLD.each, OLD.fee, OLD.years, EARN);
const one = alone(OLD.each * OLD.accounts, OLD.fee, OLD.years, EARN);
near(one - each * 3, 2 * pile(OLD.fee, OLD.years, EARN), 1e-6, 'combining saves two lots of fees');
const end = (id) => path(OPTIONS[id].r).at(-1);
assert.ok(end('growth') > end('balanced') && end('balanced') > end('steady'), 'more risk ended higher over ten years');
assert.ok(Math.min(...OPTIONS.growth.r) < Math.min(...OPTIONS.balanced.r), 'and fell further on the way');
assert.ok(fundEnd('low') > fundEnd('none') && fundEnd('none') > fundEnd('dear') && fundEnd('dear') > fundEnd('safe'));

near(guarantee(650), 78, 1e-9, 'question 1');
assert.equal(QUIZ[0].o[QUIZ[0].a], '$78.00');
assert.equal(QUIZ[1].o[QUIZ[1].a], '$1,700');
console.log('super lesson maths: all good');
