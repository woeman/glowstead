// The question bank: Margin's own course questions, loaded from the Margin site so both apps
// always ask the same thing. Margin stays a separate app; Glowstead only reads its question files.
// Margin's files are plain scripts that set shared names (T for topics, G for question makers,
// mk and friends in utils), so they are added to the page as script tags, once, when first needed.
// Nothing in the game waits on them: without Margin, Study deals from the shed quiz (shed-quiz.js).

// On the live site both apps share an address, so the files come from next door. Anywhere else
// (a computer at home, a test) they come from the live Margin site.
const MARGIN_JS = location.hostname === 'woeman.github.io'
  ? new URL('../margin/js/', location.href).href
  : 'https://woeman.github.io/margin/js/';
const FILES = ['utils.js', 'content.js', 'questions.js'];

let loading = null;
const WAIT_MS = 8000; // a phone with no signal can hang for a minute; the shed quiz steps in long before that

function addScript(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.async = false;
    el.onload = resolve;
    el.onerror = () => reject(new Error(`Could not load ${src}`));
    document.head.appendChild(el);
  });
}

// The shared names live in the page's global scope, which a module can only reach by name.
function bank() {
  /* global T, G, SUBJ, shuf */
  try {
    if (typeof T === 'object' && typeof G === 'object' && typeof shuf === 'function') {
      return { T, G, SUBJ: typeof SUBJ === 'object' ? SUBJ : null, shuf };
    }
  } catch { /* not loaded yet */ }
  return null;
}

export function loadBank() {
  if (bank()) return Promise.resolve(bank());
  if (!loading) {
    const got = FILES.reduce((p, f) => p.then(() => addScript(MARGIN_JS + f)), Promise.resolve());
    loading = Promise.race([got, new Promise((_, no) => setTimeout(() => no(new Error('The question bank took too long.')), WAIT_MS))])
      .then(() => {
        const b = bank();
        if (!b) throw new Error('The question bank loaded, but looks different from expected.');
        return b;
      })
      .catch((e) => { loading = null; throw e; });
  }
  return loading;
}

// The decks a player can pick: each subject, then each topic in teaching-week order.
export function decks(b) {
  const out = [];
  const subjName = (s) => (b.SUBJ && b.SUBJ[s] && b.SUBJ[s].name) || (s === 'e' ? 'Economics' : 'Finance');
  for (const s of ['e', 'f']) {
    const ids = Object.keys(b.T).filter((id) => b.T[id].s === s && usable(b.T[id]));
    if (!ids.length) continue;
    ids.sort((x, y) => (b.T[x].w || 0) - (b.T[y].w || 0));
    out.push({ id: `all-${s}`, name: `All of ${subjName(s)}`, subject: subjName(s), topics: ids });
    for (const id of ids) out.push({ id, name: `Wk ${b.T[id].w} · ${b.T[id].t}`, subject: subjName(s), topics: [id] });
  }
  return out;
}

function usable(t) {
  return (t.mcq && t.mcq.length) || (t.gen && t.gen.length);
}

// One question from a deck, in Margin's own shape: { topic, q, o: options, a: right index, x: worked answer }.
// About two in three come from Margin's question makers (fresh numbers every time) where a topic has them.
let lastQ = '';
export function nextQuestion(b, deck) {
  for (let n = 0; n < 8; n++) {
    const topic = deck.topics[Math.floor(Math.random() * deck.topics.length)];
    const t = b.T[topic];
    let Q = null;
    try {
      const gens = (t.gen || []).filter((k) => typeof b.G[k] === 'function');
      if (gens.length && (Math.random() < 0.67 || !(t.mcq && t.mcq.length))) {
        Q = b.G[gens[Math.floor(Math.random() * gens.length)]]();
      } else if (t.mcq && t.mcq.length) {
        const m = t.mcq[Math.floor(Math.random() * t.mcq.length)];
        const o = m[1].map((x, i) => [x, i]);
        b.shuf(o);
        Q = { q: m[0], o: o.map((x) => x[0]), a: o.findIndex((x) => x[1] === m[2]), x: m[3] };
      }
    } catch { Q = null; }
    if (!Q || !Array.isArray(Q.o) || Q.a < 0 || Q.a >= Q.o.length) continue;
    if (Q.q === lastQ && n < 7) continue;
    lastQ = Q.q;
    return { topic, title: t.t, ...Q };
  }
  return null;
}
