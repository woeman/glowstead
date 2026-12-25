// Checks every lesson in js/lessons.js: its files are there and saved for offline, its pictures
// exist, and its check questions are sound. Then runs each lesson's own sums (tests/<id>.test.mjs).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LESSONS } from '../js/lessons.js';

const at = (f) => new URL(`../${f}`, import.meta.url);
const sw = readFileSync(at('sw.js'), 'utf8');
const list = readFileSync(at('js/lessons.js'), 'utf8');

assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length, 'each lesson has its own id');
assert.deepEqual(LESSONS.map((l) => l.week), LESSONS.map((l) => l.week).sort((a, b) => a - b), 'lessons are in week order');

for (const l of LESSONS) {
  const file = `js/${list.match(new RegExp(`id: '${l.id}'.*import\\('\\./([^']+)'\\)`))[1]}`;
  assert.ok(sw.includes(`'${file}'`), `${file} is in sw.js`);
  const { open, QUIZ } = await l.load();
  assert.equal(typeof open, 'function', `${l.id} can be opened`);
  assert.equal(QUIZ.length, 3, `${l.id} has three questions`);
  if (Array.isArray(l.topic)) assert.equal(l.topic.length, QUIZ.length, `${l.id} has a topic for each question`);
  for (const q of QUIZ) {
    assert.ok(q.a >= 0 && q.a < q.o.length && q.x, `${l.id}: an answer and a reason for “${q.q}”`);
    assert.equal(new Set(q.o).size, q.o.length, `${l.id}: no two options alike in “${q.q}”`);
  }
  // Pictures named in full, and those built from a folder constant such as `${E}scales.webp`.
  // A slot is a picture still to come, so those are allowed to be missing.
  const text = readFileSync(at(file), 'utf8').replace(/slot: [^,]+,/g, '');
  const dirs = Object.fromEntries([...text.matchAll(/const (\w+) = '(art\/[^']*\/)'/g)].map((m) => [m[1], m[2]]));
  const pics = [...text.matchAll(/'(art\/[^']+\.\w+)'/g)].map((m) => m[1])
    .concat([...text.matchAll(/`\$\{(\w+)\}([\w./-]+\.\w+)`/g)].filter((m) => dirs[m[1]]).map((m) => dirs[m[1]] + m[2]));
  assert.ok(pics.length > 3, `${l.id} has pictures`);
  for (const p of pics) assert.ok(existsSync(at(p)), `${l.id}: ${p} exists`);
  await import(`./${l.id}.test.mjs`);
}
console.log(`lessons: ${LESSONS.length} checked`);
