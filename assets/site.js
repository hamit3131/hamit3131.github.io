// TIKO hops along the letters on the beat; tapping a letter sends it there and plays a note.
(() => {
  const stage = document.querySelector('.stage'), bot = document.querySelector('.bot');
  const keys = [...document.querySelectorAll('.key')];
  if (!stage || !bot || !keys.length) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const BEAT = 520, REST = 0.3;                    // ms per hop, share of it spent on the ground
  const NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]; // major pentatonic, always in tune
  let spots = [], from = 0, to = 0, t0 = 0, dir = 1, visible = true, raf = 0, audio;

  // Real top of each letter: the dot of İ and the breve of Ğ stand higher than the rest.
  function measure() {
    const box = stage.getBoundingClientRect(), css = getComputedStyle(keys[0]);
    const c = document.createElement('canvas').getContext('2d');
    c.font = css.fontWeight + ' ' + css.fontSize + ' ' + css.fontFamily;
    c.textBaseline = 'alphabetic';
    const m = c.measureText('D'), lineBox = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
    spots = keys.map(k => {
      const x = k.offsetLeft + k.offsetWidth / 2, h = k.offsetHeight;
      const base = k.offsetTop + (h - lineBox) / 2 + m.fontBoundingBoxAscent;
      return { x, y: base - c.measureText(k.dataset.k).actualBoundingBoxAscent };
    });
  }
  function place(x, y, sx, sy, r) {
    bot.style.transform = `translate(${x - bot.offsetWidth / 2}px, ${y - bot.offsetHeight + 3}px) rotate(${r}deg) scale(${sx}, ${sy})`;
  }
  function land(i) {
    const k = keys[i];
    k.animate([{ color: '#ffc93c' }, { color: '#ffc93c', offset: .3 }, {}], 600);
    if (!still.matches) k.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.9)' }, { transform: 'scaleY(1.03)' }, { transform: 'scaleY(1)' }], { duration: 320, easing: 'ease-out' });
  }
  function next() {
    from = to;
    if (from + dir < 0 || from + dir >= keys.length) dir = -dir;
    to = from + dir;
  }
  function frame(now) {
    raf = 0;
    if (!visible || still.matches) return;
    let p = (now - t0) / BEAT;
    if (p >= 1) { t0 = p > 2 ? now : t0 + BEAT; land(to); next(); p = (now - t0) / BEAT; }
    const a = spots[from], b = spots[to];
    if (p < REST) {                                // squash on landing
      const s = Math.sin(p / REST * Math.PI);
      place(a.x, a.y + s * bot.offsetHeight * .05, 1 + s * .12, 1 - s * .16, 0);
    } else {
      const q = (p - REST) / (1 - REST), high = bot.offsetHeight * .62 + Math.abs(b.x - a.x) * .08;
      place(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q - 4 * high * q * (1 - q), .96, 1.05, Math.sin(q * Math.PI) * 10 * Math.sign(b.x - a.x));
    }
    raf = requestAnimationFrame(frame);
  }
  function start() {
    cancelAnimationFrame(raf);
    if (still.matches) place(spots[to].x, spots[to].y, 1, 1, 0);
    else { place(spots[from].x, spots[from].y, 1, 1, 0); t0 = performance.now(); raf = requestAnimationFrame(frame); }
  }
  function note(i) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audio = audio || new AC();
    audio.resume();
    const t = audio.currentTime, g = audio.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(.16, t + .008);
    g.gain.exponentialRampToValueAtTime(.0001, t + .9);
    g.connect(audio.destination);
    [[1, 1], [4, .18]].forEach(([mul, vol]) => {   // two partials: a small music box
      const o = audio.createOscillator(), v = audio.createGain();
      o.frequency.value = 392 * 2 ** (NOTES[i] / 12) * mul;
      v.gain.value = vol;
      o.connect(v).connect(g); o.start(t); o.stop(t + 1);
    });
  }
  keys.forEach((k, i) => k.addEventListener('pointerdown', () => {
    note(i); land(i);
    if (still.matches) { to = i; start(); return; }
    if (to !== i) { dir = i > to ? 1 : -1; to = i; }
  }));
  measure(); to = 0; next(); start();
  new ResizeObserver(() => { measure(); if (still.matches) start(); }).observe(stage);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) start(); }).observe(stage);
  still.addEventListener('change', start);
})();
