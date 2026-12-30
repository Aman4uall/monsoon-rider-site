"use strict";
// Swipe through the bikes, start one, hold to rev. The engines are mixed the way the game mixes them.

// at: the rpm each recording belongs to, from idle to the red line. nom: the rpm all of them were made at.
const BIKES = [
  { id: "commuter", name: "Jhonka 125", kind: "Old-school single", line: "A gust of wind on two wheels. Light, honest, easy to mend.", nom: 3600, at: [1400, 3200, 5600, 8500], pops: 0.15, bark: 1.2, db: -1 },
  { id: "twin", name: "Fuhaar 250", kind: "Old-school twin", line: "Two small cylinders that love to sing. Light rain, high revs.", nom: 4000, at: [1300, 3800, 7000, 10500], pops: 0.45, bark: 1.1, db: 0.5 },
  { id: "classic", name: "Megh 350", kind: "Classic single", line: "Heavy, calm and thumping. Made for the open highway.", nom: 2200, at: [880, 1800, 3100, 5000], pops: 0.65, bark: 0.8, db: 2.5 },
  { id: "tourer", name: "Bavandar 400", kind: "Scrambler", line: "Tall, tough and muddy. Happy where the tarmac gives up.", nom: 2900, at: [1200, 2600, 4600, 7300], pops: 0.5, bark: 0.95, db: 1.5 },
  { id: "racer", name: "Sarsar 500", kind: "Old-school racer", line: "Low bars, long tank, one seat. It wants the next bend.", nom: 2900, at: [1150, 2700, 5000, 8000], pops: 0.95, bark: 0.85, db: 2.5 },
  { id: "cruiser", name: "Nawab 750", kind: "V-twin cruiser", line: "Long, low and never in a hurry. The road can wait.", nom: 2100, at: [820, 1700, 3000, 5300], pops: 0.6, bark: 0.75, db: 3.5 },
  { id: "four", name: "Chakravaat 1000", kind: "Classic four", line: "Four cylinders, four pipes, one long pull to the horizon.", nom: 3400, at: [1050, 3000, 5800, 9200], pops: 0.3, bark: 1.05, db: 2 },
  { id: "sport", name: "Vajra 1000", kind: "Superbike", line: "A thunderbolt with number plates. Look well ahead.", nom: 4200, at: [1300, 4400, 8600, 13000], pops: 0.9, bark: 1.25, db: 1 },
];
const $ = (id) => document.getElementById(id);
const stage = $("stage"), row = $("row"), go = $("go"), stopBtn = $("stop"), bar = $("revs").firstElementChild;
const tall = matchMedia("(max-aspect-ratio: 1/1)");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
const db = (x) => 10 ** (x / 20);
const wrap = (q) => ((q % BIKES.length) + BIKES.length) % BIKES.length;

// --- The bikes in a row -------------------------------------------------------------

let now = 2;            // the bike in front; counts on past the last one, so the row has no end
let shown = now;        // where the row is, in bikes; moves smoothly to `now`
let drag = null;
let shake = 0;
const cards = new Map(); // place in the row: its element

function card(place) {
  const c = document.createElement("canvas");
  c.className = "bike";
  row.append(c);
  paint(c, place);
  return c;
}

// Each bike is drawn once at the size of the screen, laid out as the empty place is (see .fill in the style sheet).
// Moving it is then nearly free, even for a cheap phone.
const pictures = new Map();
function picture(place) {
  const src = `bikes/${tall.matches ? "tall" : "wide"}_${BIKES[wrap(place)].id}.webp`;
  if (!pictures.has(src)) {
    const im = new Image();
    im.src = src;
    const p = im.decode().then(() => im);
    p.catch(() => pictures.delete(src));
    pictures.set(src, p);
  }
  return pictures.get(src);
}
async function paint(c, place) {
  try {
    const im = await picture(place);
    const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
    const [px, py] = tall.matches ? [0.5, 0.5] : [0.58, 0.38];
    const k = Math.max(W / im.width, H / im.height);
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(im, (W - im.width * k) * px, (H - im.height * k) * py, im.width * k, im.height * k);
    c.classList.add("ready");
  } catch { /* the name and the engine still work without the picture */ }
}

// Only the bike in front and its neighbours are kept; big pictures are heavy for a phone.
function lineUp() {
  const mid = Math.round(shown);
  for (const [p, d] of cards) if (Math.abs(p - mid) > 1 && Math.abs(p - now) > 1) { d.remove(); cards.delete(p); }
  for (const p of [now, now + 1, now - 1, mid]) if (!cards.has(p)) cards.set(p, card(p));
}

let resized;
addEventListener("resize", () => { clearTimeout(resized); resized = setTimeout(() => cards.forEach(paint), 120); });

function tell() {
  const b = BIKES[wrap(now)];
  $("kind").textContent = b.kind;
  $("name").textContent = b.name;
  $("line").textContent = b.line;
  [...$("dots").children].forEach((d, q) => d.classList.toggle("on", q === wrap(now)));
}

function show(place) {
  if (place === now) return;
  now = place;
  lineUp();
  tell();
  if (engine.on) engine.start(BIKES[wrap(now)]);
  else words();
}

BIKES.forEach(() => $("dots").append(document.createElement("i")));
$("prev").onclick = () => show(now - 1);
$("next").onclick = () => show(now + 1);

stage.addEventListener("pointerdown", (e) => {
  if (e.button || e.target.closest("button, a")) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: shown, t: e.timeStamp, dx: 0 };
  stage.setPointerCapture(e.pointerId);
  stage.classList.add("held");
});
stage.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.dx = e.clientX - drag.x;
  shown = drag.from - clamp(drag.dx / innerWidth, -1, 1);
});
function letGo(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { dx, t } = drag;
  drag = null;
  stage.classList.remove("held");
  const quick = Math.abs(dx) / Math.max(e.timeStamp - t, 1) > 0.35 && Math.abs(dx) > 24;
  if (e.type === "pointerup" && (quick || Math.abs(dx) > innerWidth * 0.18)) show(now - Math.sign(dx));
}
stage.addEventListener("pointerup", letGo);
stage.addEventListener("pointercancel", letGo);
let wheeled = 0;
stage.addEventListener("wheel", (e) => {
  if (Math.abs(e.deltaX) < 12 || Math.abs(e.deltaX) < Math.abs(e.deltaY) || e.timeStamp - wheeled < 600) return;
  wheeled = e.timeStamp;
  show(now + Math.sign(e.deltaX));
}, { passive: true });

// --- The engine -----------------------------------------------------------------------

let ctx, out;
const files = new Map(); // name: promise of its bytes
const buffers = new Map();

function fetched(name) {
  if (!files.has(name)) {
    const p = fetch(`sound/${name}.flac`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
    p.catch(() => files.delete(name)); // so that it can be tried again
    files.set(name, p);
  }
  return files.get(name);
}
function decoded(name) {
  if (!buffers.has(name)) {
    const p = fetched(name).then((b) => ctx.decodeAudioData(b.slice(0)));
    p.catch(() => buffers.delete(name));
    buffers.set(name, p);
  }
  return buffers.get(name);
}
const parts = (b) => [`start_${b.id}`, ...b.at.flatMap((_, q) => [`engine_${b.id}_${q}on`, `engine_${b.id}_${q}off`])];
const POPS = ["pop2", "pop", "pop3"];

function openSound() {
  if (!ctx) {
    if (navigator.audioSession) navigator.audioSession.type = "playback"; // heard on an iPhone with its ringer off
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const top = ctx.createDynamicsCompressor(); // keeps the loudest moments from breaking up
    top.threshold.value = -5; top.knee.value = 4; top.ratio.value = 14; top.attack.value = 0.002; top.release.value = 0.12;
    out = ctx.createGain();
    out.gain.value = 1.3;
    out.connect(top).connect(ctx.destination);
  }
  return ctx.resume();
}

function once(buffer, gain, rate = 1) {
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buffer; s.playbackRate.value = rate; g.gain.value = gain;
  s.connect(g).connect(out);
  s.start();
  return g;
}

const engine = {
  on: false, busy: false, gas: false, turn: 0,
  bike: null, voice: null, revs: 0, rpm: 0, load: 0, alive: 0, wait: 0, fuel: 0, pops: [], bangs: [],

  async start(b) {
    const turn = ++this.turn;
    this.on = true; this.busy = true; this.failed = false;
    this.hush(0.12);
    words();
    try {
      openSound(); // still inside the tap, or the browser stays silent
      const [first, ...loops] = await Promise.all(parts(b).map(decoded));
      this.bangs = await Promise.all(POPS.map(decoded));
      if (turn !== this.turn) return; // already on to another bike, or stopped
      const mix = ctx.createGain();
      mix.gain.value = 0;
      mix.connect(out);
      const t = ctx.currentTime + 0.03;
      const streams = loops.map((buffer) => {
        const s = ctx.createBufferSource(), g = ctx.createGain();
        s.buffer = buffer; s.loop = true; g.gain.value = 0;
        s.connect(g).connect(mix);
        s.start(t); // all together, so that the beats of the engine fall on each other
        return { s, g };
      });
      Object.assign(this, { bike: b, voice: { mix, streams }, rpm: b.at[0], revs: 0.2, load: 0, alive: 0, wait: 0.85, fuel: 0, pops: [], busy: false });
      this.crank = once(first, db(-7));
      words();
      // The neighbours are fetched while this one runs, so the next swipe is heard at once.
      for (const q of [1, -1]) parts(BIKES[wrap(now + q)]).forEach((n) => fetched(n).catch(() => {}));
    } catch (e) {
      if (turn !== this.turn) return;
      this.on = this.busy = false; this.failed = true;
      words();
    }
  },

  hush(sec) {
    if (this.crank) { this.crank.gain.setTargetAtTime(0, ctx.currentTime, sec / 3); this.crank = null; }
    if (!this.voice) return;
    const { mix, streams } = this.voice, t = ctx.currentTime;
    mix.gain.cancelScheduledValues(t);
    mix.gain.setTargetAtTime(0, t, sec / 3);
    streams.forEach(({ s }) => s.stop(t + sec * 2));
    this.voice = null; this.alive = 0; this.revs = 0;
  },

  stop() {
    this.turn++; this.on = this.busy = this.gas = false;
    this.hush(0.35);
    words();
  },

  step(dt, clock) {
    if (!this.voice) return;
    const b = this.bike, at = b.at, t = ctx.currentTime, slow = 0.02;
    const near = (from, to, speed) => from + (to - from) * (1 - Math.exp(-speed * dt));
    const open = this.gas && this.alive > 0.3 ? 1 : 0;
    this.wait = Math.max(this.wait - dt, 0);
    if (!this.wait) this.alive = Math.min(this.alive + dt * (1.6 + 3 * open), 1);
    this.revs = near(this.revs, 0.2 + 0.78 * open, open ? 5.5 : 3.2);
    this.load = near(this.load, open, open < this.load ? 16 : 9);
    const r = clamp((this.revs - 0.2) / 0.8, 0, 1.06);
    let want = at[0] + (at[3] - at[0]) * r;
    if (r < 0.05) want *= 1 + 0.025 * Math.sin(clock * 7.3) * Math.sin(clock * 2.9); // an idle is never quite even
    this.rpm = near(this.rpm, want, 14);
    this.voice.mix.gain.setTargetAtTime((0.3 + 0.34 * this.load + 0.3 * r) * this.alive * db(b.db), t, slow);
    // Blend the two nearest recordings, and pulling with coasting.
    let k = 0;
    while (k < 2 && this.rpm > at[k + 1]) k++;
    const x = clamp(Math.log(this.rpm / at[k]) / Math.log(at[k + 1] / at[k]), 0, 1) * Math.PI / 2;
    this.voice.streams.forEach(({ s, g }, i) => {
      const q = i >> 1, w = q === k ? Math.cos(x) : q === k + 1 ? Math.sin(x) : 0;
      s.playbackRate.setTargetAtTime(this.rpm / b.nom, t, slow);
      g.gain.setTargetAtTime(w * (i % 2 ? Math.sqrt(1 - this.load) * 0.72 : Math.sqrt(this.load)), t, slow);
    });
    this.crackle(dt, open, r);
  },

  // Shut the gas at high revs and the exhaust crackles, on the beat of the engine.
  crackle(dt, open, r) {
    const b = this.bike;
    if (open) this.fuel = Math.min(this.fuel + dt * 2.2 * r, 1);
    else if (this.fuel) {
      const s = clamp((r - 0.3) / 0.55, 0, 1);
      const many = Math.round(9 * b.pops * this.fuel * s * s * (3 - 2 * s));
      const beat = 120 / Math.max(this.rpm, 600);
      for (let q = 0, t = 0.06; q < many; q++) {
        this.pops.push([t, b.pops * (1 - 0.45 * q / many)]);
        t += beat * Math.max(Math.round((0.035 + Math.random() * 0.115) / beat), 1);
      }
      this.fuel = 0;
    }
    this.pops = this.pops.filter((p) => {
      if ((p[0] -= dt) > 0) return true;
      const which = clamp(Math.round(Math.random() * 2.4 - p[1] * 0.6), 0, 2);
      once(this.bangs[which], db(-14 + 9 * p[1] + Math.random() * 3.5 - 2.5), (0.88 + Math.random() * 0.24) * b.bark);
      return false;
    });
  },
};

function words() {
  $("act").textContent = engine.busy ? "Starting" : engine.on ? "Rev it" : "Start";
  $("hint").textContent = engine.failed && !engine.on ? "The sound did not load. Try again." : engine.on ? "Press and hold" : `Hear the ${BIKES[wrap(now)].name}`;
  stopBtn.hidden = !engine.on;
}

const press = () => { if (!engine.on) engine.start(BIKES[wrap(now)]); else engine.gas = true; go.classList.add("down"); };
const lift = () => { engine.gas = false; go.classList.remove("down"); };
go.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  go.setPointerCapture(e.pointerId);
  // Safari only lets sound begin when the finger comes up, so the first press starts on that.
  if (engine.on) press();
});
go.addEventListener("pointerup", lift);
go.addEventListener("pointercancel", lift);
go.addEventListener("lostpointercapture", lift);
go.addEventListener("contextmenu", (e) => e.preventDefault());
let held = false;
go.addEventListener("click", () => { if (!engine.on) { press(); lift(); } });
stopBtn.onclick = () => { engine.stop(); go.focus({ preventScroll: true }); };

addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (e.key === "ArrowLeft") show(now - 1);
  else if (e.key === "ArrowRight") show(now + 1);
  else if (e.key === "Escape" && engine.on) engine.stop();
  else if ((e.key === " " || e.key === "Enter" || e.key === "ArrowUp") && !(e.target.closest && e.target.closest("button:not(#go), a"))) {
    e.preventDefault();
    if (!e.repeat) { held = true; press(); }
  }
});
addEventListener("keyup", (e) => { if (held && [" ", "Enter", "ArrowUp"].includes(e.key)) { held = false; lift(); } });
addEventListener("blur", lift);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) lift();
  if (ctx) document.hidden ? ctx.suspend() : engine.on && ctx.resume();
});

// --- Every frame -------------------------------------------------------------------------

const were = new WeakMap();
/** Moves something, only if it is not there already. "" takes it out of the picture. */
function put(el, to) {
  if (were.get(el) === to) return;
  were.set(el, to);
  el.style.visibility = to ? "" : "hidden";
  if (to) el.style.transform = to;
}

let last = performance.now();
function frame(ms) {
  const dt = clamp((ms - last) / 1000, 0, 1);
  last = ms;
  if (!drag) {
    shown = calm.matches ? now : shown + (now - shown) * (1 - Math.exp(-9 * dt));
    if (Math.abs(now - shown) < 0.0005) shown = now;
  }
  lineUp();
  put(bar, `scaleX(${engine.voice ? (engine.revs * engine.alive).toFixed(2) : 0})`);
  shake = engine.voice && !calm.matches ? engine.revs * engine.alive : 0;
  for (const [p, c] of cards) {
    const own = p === now ? shake : 0;
    const x = (p - shown) * innerWidth + own * (Math.random() - 0.5) * 1.4, y = own * (Math.random() - 0.5) * 2;
    put(c, Math.abs(p - shown) < 1 ? `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)` : "");
  }
  requestAnimationFrame(frame);
}
lineUp();
tell();
words();
requestAnimationFrame(frame);

// The engine has a clock of its own, in small steps, so that it keeps time where the picture is slow.
let heard = performance.now();
setInterval(() => {
  const ms = performance.now(), dt = Math.min((ms - heard) / 1000, 1);
  for (let n = Math.ceil(dt / 0.04), q = 1; q <= n; q++) engine.step(dt / n, heard / 1000 + dt * q / n);
  heard = ms;
}, 25);

// The first engine is fetched ahead, so that Start answers at once.
addEventListener("load", () => {
  if (!(navigator.connection && navigator.connection.saveData)) parts(BIKES[wrap(now)]).concat(POPS).forEach((n) => fetched(n).catch(() => {}));
});
