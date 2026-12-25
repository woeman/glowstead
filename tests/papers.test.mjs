// The papers and the wireless tell the story Will set on 12 December: a sleepy country town whose
// locals cracked fusion. These checks stop the old end-of-the-world story creeping back in.
// The Post-Human is left out: it is Will's own text, kept word for word.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// posters.js (which holds the ads the papers print) also draws 3D posters, so stand in for Three.js.
registerHooks({
  resolve: (spec, ctx, next) => (spec === 'three' ? { url: 'data:text/javascript,export default {}', shortCircuit: true } : next(spec, ctx)),
});
const { renderPaper } = await import('../js/paper.js');
const { BULLETINS } = await import('../js/gags.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`✓ ${name}`);
}

const OLD_STORY = /apocalyp|wasteland|fallout|end of the world|change of era|bunker|event of survival|survivors?|radiation|irradiat|mutant|(last|only) (person|one) (left|alive)|everyone (else )?left|departure of everybody|nobody left|no guests|there are no aircraft/i;
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('a year of every daily paper is free of the old story', () => {
  const start = Date.UTC(2026, 11, 25);
  for (const which of ['courier', 'shout', 'hours']) {
    for (let d = 0; d < 365; d += 7) {
      const page = text(renderPaper({ which, weather: 'clear', farm: { harvested: d, fuelH: 1 }, now: start + d * 86400000 }));
      const hit = page.match(OLD_STORY);
      assert.ok(!hit, `${which}, day ${d}: "${hit && page.slice(Math.max(0, hit.index - 60), hit.index + 60)}"`);
      assert.doesNotMatch(page, /undefined|NaN/, which);
    }
  }
});
test('no line in the papers\' own lists or on the wireless tells it either', () => {
  for (const f of ['paper', 'paper-shout', 'paper-hours', 'gazette-greening']) {
    const code = readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8').split('\n').filter((l) => !l.startsWith('//')).join('\n');
    assert.doesNotMatch(code, OLD_STORY, f);
  }
  for (const b of BULLETINS) assert.doesNotMatch(b.text, OLD_STORY, b.from);
});
console.log(`\n${passed} tests passed`);
