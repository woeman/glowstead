// Background music: four Gemini songs (Will, Dec 12), sparse outback pieces that play one after another.
// Phones block sound until a tap, so nothing loads or plays before the first one. Each song loads only
// when it starts (preload none), and the service worker leaves music/ alone, so nothing is stored offline.
// On/off is kept in localStorage "glowstead-music"; the shed menu has the switch.
const SONGS = ['music/glowstead-1.mp3', 'music/glowstead-2.mp3', 'music/glowstead-3.mp3', 'music/glowstead-4.mp3'];
const KEY = 'glowstead-music', VOL = 0.4;
const el = new Audio();
el.preload = 'none';
el.volume = VOL;
let at = Math.floor(Math.random() * SONGS.length), unlocked = false;
// Drop-ins (AI-GUIDE.md): any new mp3 merged into music/ joins the playlist.
if ((typeof window !== 'undefined' && window.DROPINS)) window.DROPINS.ready.then(() => window.DROPINS.list('music').forEach((it) => { if (!SONGS.includes(it.path)) SONGS.push(it.path); }));

export const musicOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } };
function play() {
  if (!unlocked || !musicOn()) return;
  if (!el.src) el.src = SONGS[at];
  el.play().catch(() => {});
}
el.addEventListener('ended', () => { at = (at + 1) % SONGS.length; el.src = SONGS[at]; play(); });
export function toggleMusic() {
  const next = !musicOn();
  try { localStorage.setItem(KEY, next ? 'on' : 'off'); } catch (e) { /* private mode */ }
  if (next) { unlocked = true; play(); } else el.pause();
  return next;
}
function first() { unlocked = true; play(); removeEventListener('pointerdown', first, true); }
addEventListener('pointerdown', first, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) el.pause(); else play(); });
