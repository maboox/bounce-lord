import * as A from './art.js';
import { BATS, SKINS, BIOMES, biomeAt, biomeIndex } from './art.js';
import { Sfx } from './audio.js';
import { STR } from './i18n.js';
import { Net } from './net.js';

// ================= constants =================
const PX_M = 10;            // pixels per meter
const GRAV = 1000;
const R = 28;               // penguin radius
const PSCALE = 1.3;         // penguin draw scale
const BEAR_X = 60, BLOCK_X = 156, BLOCK_H = 56;
const HOP_BASE = BLOCK_H + R, HOP_AMP = 168;
const SHOULDER = { x: BEAR_X + 4, y: 110 };
const SWING_T = 0.16, CONTACT = 0.5;
const BEST_ANG = 41;          // launch angle (deg) that gives the longest flight
const DT = 1 / 120;
const UPG = {
  power: { max: 12, base: 120, mul: 1.55 },
  bounce: { max: 8, base: 150, mul: 1.6 },
  flaps: { max: 5, base: 300, mul: 2.1 },
  magnet: { max: 6, base: 200, mul: 1.7 },
  slide: { max: 6, base: 180, mul: 1.65 },
};
const WING = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M3 15c4-9 12-12 18-11-2 3-3 5-7 7 2 0 4 0 5-1-2 4-7 7-16 5z" fill="#2b2f6b"/></svg>';
const PCOLORS = ['#ff5252', '#40c4ff', '#69f0ae', '#ffd740', '#e040fb', '#ff6e40', '#b2ff59', '#18ffff'];

// ================= save =================
const SAVE_KEY = 'bouncemasters_web_save_v1';
const DEF = { coins: 0, best: 0, bat: 0, skin: 0, bats: [0], skins: [0], up: { power: 0, bounce: 0, flaps: 0, magnet: 0, slide: 0 }, name: '', lang: null, mute: false, low: false, ghost: null, daily: { date: '', best: 0 }, top: [], runs: 0 };
let S;
try { S = Object.assign(structuredClone(DEF), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); S.up = Object.assign({ ...DEF.up }, S.up); } catch (e) { S = structuredClone(DEF); }
const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} };
if (!S.lang) S.lang = 'en'; // default English; Persian via the language button
const t = k => (STR[S.lang] && STR[S.lang][k]) ?? STR.en[k] ?? k;
Sfx.muted = S.mute;

// ================= canvas =================
const cvs = document.getElementById('game');
const ctx = cvs.getContext('2d');
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(S.low ? 1 : 2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR);
}
addEventListener('resize', resize); resize();

// ================= rng =================
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(i, s = 0) { let h = (i * 374761393 + s * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;

// ================= game state =================
const G = {
  mode: 'menu', phase: 'idle', time: 0, seed: 1, rng: null,
  obs: [], nextX: 700, parts: [], pops: [], trail: [], flakes: [],
  pen: null, cam: { x: 140, y: 0, z: 1, shake: 0 },
  swing: 0, swinging: false, swingT: 0, hopT: 0, hopP: 1.15, hopN: 0, contactDone: false,
  stopT: 0, quality: null, lastZone: 0, coinsRun: 0, ghostRec: [], ghostT: 0, ghostPlay: null,
  race: null, daily: false, fair: false, banner: null, sendT: 0, fanCheer: 0,
};
const net = new Net();

function gear() {
  if (G.fair) return { power: 1.32 * 1.24, e: 0.5, flaps: 3, magnet: 2, mu: 0.12 };
  return {
    power: BATS[S.bat].power * (1 + 0.08 * S.up.power),
    e: 0.4 + 0.03 * S.up.bounce,
    flaps: 1 + S.up.flaps,
    magnet: S.up.magnet,
    mu: 0.14 * (1 - 0.08 * S.up.slide),
  };
}

function newRun(seed, opts = {}) {
  G.seed = seed; G.rng = mulberry(seed);
  G.obs = []; G.nextX = 720; G.parts = []; G.pops = []; G.trail = [];
  G.daily = !!opts.daily; G.fair = !!opts.fair;
  const gr = gear();
  G.pen = { eaten: false, x: BLOCK_X, y: HOP_BASE, vx: 0, vy: 0, rot: 0, flaps: gr.flaps, rocket: 0, squash: 0, flapAnim: 0, blink: 0, dizzy: false };
  G.phase = 'aim'; G.swing = 0; G.swinging = false; G.hopT = 0; G.hopP = 1.75; G.hopN = 0;
  G.stopT = 0; G.quality = null; G.lastZone = 0; G.coinsRun = 0; G.ghostRec = []; G.ghostT = 0;
  G.ghostPlay = (!G.race && !G.daily && S.ghost && S.ghost.length > 3) ? S.ghost : null;
  G.cam.x = 150; G.cam.y = 0;
  G.mode = 'play';
  genWorld(3000);
  showHUD(true);
  setBanner(t('aim'), '');
  updateFlapsUI();
}

// ================= world generation =================
const WEIGHTS = {
  ice: { fan: 2, spring: 1.2, drift: 3, ramp: 1, seal: 1, balloon: 0.6, rocket: 0.2, mush: 0.5, cannon: 0.15, wall: 1.6, slush: 2, orca: 1.2, storm: 1.2 },
  autumn: { moose: 2, drift: 3, ramp: 1, spring: 1, fan: 0.8, balloon: 0.6, rocket: 0.25, cannon: 0.2, wall: 2, slush: 2.2, orca: 1.2, storm: 1.5 },
  meadow: { mush: 2.5, fan: 1, spring: 0.8, drift: 3, ramp: 1, balloon: 0.6, moose: 0.8, rocket: 0.25, cannon: 0.2, wall: 2.2, slush: 2.4, orca: 1.4, storm: 1.6 },
  candy: { mush: 2, balloon: 1, spring: 1.2, drift: 3, ramp: 1, rocket: 0.3, cannon: 0.3, moose: 0.5, wall: 2.4, slush: 2.4, orca: 1.6, storm: 1.8 },
  aurora: { rocket: 0.4, balloon: 1, spring: 1.2, mush: 1.4, drift: 3, cannon: 0.35, seal: 0.8, moose: 0.6, wall: 2.6, slush: 2.6, orca: 1.8, storm: 2 },
};
const HAZ = { drift: 1, wall: 1, slush: 1, orca: 1, storm: 1 };
function pick(w, r) { let s = 0; for (const k in w) s += w[k]; let x = r * s; for (const k in w) { x -= w[k]; if (x <= 0) return k; } return Object.keys(w)[0]; }
function genWorld(until) {
  const rng = G.rng;
  while (G.nextX < until) {
    const x = G.nextX, m = x / PX_M, b = biomeAt(m);
    // the further you go, the more hazards (none right at the start)
    const w = {}; const hk = m < 60 ? 0 : 1 + Math.min(3, m / 900);
    for (const k in WEIGHTS[b.id]) w[k] = WEIGHTS[b.id][k] * (HAZ[k] ? hk : 1);
    const type = pick(w, rng());
    const o = { type, x, used: false, anim: 0, ph: rng() * 6 };
    if (type === 'ramp') { o.len = 150 + rng() * 80; o.h = 55 + rng() * 35; }
    if (type === 'balloon') { o.y = 140 + rng() * 380; o.col = ['#ff5252', '#ffd740', '#40c4ff', '#e040fb', '#69f0ae'][Math.floor(rng() * 5)]; }
    if (type === 'rocket') o.y = 180 + rng() * 420;
    if (type === 'wall') o.h = 130 + rng() * 150 + Math.min(220, m / 25);
    if (type === 'slush') o.len = 220 + rng() * 170;
    if (type === 'storm') o.y = 260 + rng() * 520;
    G.obs.push(o);
    // coin arcs
    if (rng() < 0.45) {
      const n = 5 + Math.floor(rng() * 4), cx = x + 140 + rng() * 120, h = 90 + rng() * 380, arc = rng() < 0.5;
      for (let i = 0; i < n; i++) G.obs.push({ type: 'coin', x: cx + i * 38, y: h + (arc ? Math.sin(i / (n - 1) * Math.PI) * 60 : 0), used: false, ph: i * 0.5 });
    }
    G.nextX += (300 + rng() * 420) * (1 + Math.min(0.5, m / 20000));
  }
}

// ================= input =================
function onTap() {
  Sfx.init();
  if (G.mode !== 'play') return;
  const p = G.pen;
  if (G.phase === 'aim' && !G.swinging) {
    G.swinging = true; G.swingT = 0; G.contactDone = false;
    G.pendingL = launchFor(p.y); G.batHitAng = batAngleTo(p.x, p.y);
  } else if ((G.phase === 'fly' || G.phase === 'slide') && p.flaps > 0) {
    p.flaps--; p.vy = Math.max(p.vy, 0) + 560; p.vx += 60; p.flapAnim = 1; G.phase = 'fly';
    Sfx.flap(); burst(p.x, p.y, 8, ['#ffffff', '#2b2f6b'], 220, 'feather');
    updateFlapsUI();
  }
}
cvs.addEventListener('pointerdown', e => { e.preventDefault(); onTap(); });
addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') { if (document.activeElement && document.activeElement.tagName === 'INPUT') return; e.preventDefault(); onTap(); }
  if (e.code === 'Escape' && G.mode === 'play' && !G.race) toMenu();
});

// ================= physics =================
function hopY(tt) { const u = tt / G.hopP; return HOP_BASE + HOP_AMP * 4 * u * (1 - u); }
function hopVy(tt) { const u = tt / G.hopP; return HOP_AMP * 4 * (1 - 2 * u) / G.hopP; }
// Where the penguin is when the bat meets it decides the launch angle: low on the hop = steep up,
// top of the hop = flat. The dotted line always shows exactly this launch, so what you see is what you get.
function launchAngle(y) { const u = clamp((y - HOP_BASE) / HOP_AMP, 0, 1); return 74 - u * 66; } // 74° .. 8°
function launchFor(y) {
  const deg = launchAngle(y), d = Math.abs(deg - BEST_ANG);
  const q = d < 4 ? 3 : d < 10 ? 2 : d < 20 ? 1 : 0;
  const qm = [0.62, 0.84, 1.0, 1.18][q];
  const ang = deg * Math.PI / 180;
  const sp = 1350 * gear().power * qm;
  return { q, deg, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp };
}
function batAngleTo(x, y) { return Math.atan2(-(y - SHOULDER.y), x - SHOULDER.x); }

function step(dt) {
  const p = G.pen; if (!p) return;
  G.time += dt;
  if (G.phase === 'aim') {
    G.hopT += dt;
    if (!G.swinging) {
      G.hopT += dt;
      if (G.hopT >= G.hopP) { G.hopT -= G.hopP; G.hopN++; G.hopP = Math.max(1.35, G.hopP * 0.97); if (G.hopN > 8) { G.hopN = 0; G.hopP = 1.75; } burst(BLOCK_X, BLOCK_H, 3, ['#e6f6ff'], 80); Sfx.bounce && G.hopN % 2 === 0 && 0; }
      p.y = hopY(G.hopT); p.x = BLOCK_X; p.rot = Math.sin(G.time * 3) * 0.08;
      p.squash = G.hopT < 0.06 ? 0.6 : Math.max(0, p.squash - dt * 4);
    }
    if (G.swinging) {
      // penguin is frozen where it was tapped; the bat swings straight at it
      G.swingT += dt; G.swing = Math.min(1, G.swingT / SWING_T);
      if (!G.contactDone && G.swing >= CONTACT) {
        G.contactDone = true;
        const L = G.pendingL || launchFor(p.y);
        G.quality = L.q; p.vx = L.vx; p.vy = L.vy; G.phase = 'fly'; p.rot = 0;
        Sfx.hit(Math.max(1, L.q)); G.cam.shake = 5 + L.q * 4;
        burst(p.x, p.y, 14 + L.q * 6, ['#ffffff', '#ffd54f', '#2b2f6b'], 420, 'feather');
        popText(p.x, p.y + 50, t(['ok', 'good', 'great', 'perfect'][L.q]), ['#ffffff', '#ffffff', '#69f0ae', '#ffd740'][L.q], 1.3);
        setBanner(t('hitFly'), 'green', 1400);
        G.fanCheer = 1.5;
      }
    }
    return;
  }
  if (G.swinging) { G.swingT += dt; G.swing = Math.min(1, G.swingT / SWING_T); if (G.swingT > SWING_T + 0.5) { G.swinging = false; G.swing = 0; } }

  const gr = gear();
  if (G.phase === 'fly' || G.phase === 'slide') {
    if (p.rocket > 0) {
      p.rocket -= dt; p.vx += 700 * dt; p.vy += 1300 * dt;
      if (Math.random() < 0.7) G.parts.push({ x: p.x - 20, y: p.y - 6, vx: -200 - Math.random() * 200, vy: (Math.random() - 0.5) * 120, life: 0.5, max: 0.5, c: Math.random() < 0.5 ? '#ffab40' : '#ff5252', s: 7, k: 'dot' });
    }
    if (G.phase === 'fly') {
      p.vy -= GRAV * dt;
      p.vx -= p.vx * (0.05 + Math.abs(p.vx) / 30000) * dt; if (p.vx > 2600) p.vx = 2600; if (p.vy > 1900) p.vy = 1900;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += (p.vx * 0.0045 + 2) * dt;
      if (p.y <= R) {
        if (p.vy < -230) {
          p.y = R; p.vy = -p.vy * gr.e; p.vx *= 0.8; p.squash = 0.8;
          Sfx.bounce(); burst(p.x, 4, 10, ['#ffffff', biomeAt(p.x / PX_M).shade], 260);
          G.cam.shake = Math.max(G.cam.shake, 3);
        } else { p.y = R; p.vy = 0; G.phase = 'slide'; }
      }
    } else {
      p.y = R; p.vx -= gr.mu * GRAV * dt;
      p.x += p.vx * dt;
      p.rot = lerp(p.rot, Math.round(p.rot / (Math.PI * 2)) * Math.PI * 2 + Math.PI / 2 * 0.95, Math.min(1, dt * 8));
      if (Math.random() < 0.4) G.parts.push({ x: p.x - 10, y: 6, vx: -p.vx * 0.2, vy: 60 + Math.random() * 80, life: 0.5, max: 0.5, c: '#ffffff', s: 5, k: 'dot' });
      if (p.vx <= 12) { p.vx = 0; G.phase = 'stop'; G.stopT = 0; p.dizzy = true; }
    }
    p.squash = Math.max(0, p.squash - dt * 4);
    p.flapAnim = Math.max(0, p.flapAnim - dt * 3);
    collide(p, gr);
    // trail
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > 500) G.trail.push({ x: p.x, y: p.y, life: 0.45 });
  } else if (G.phase === 'stop') {
    G.stopT += dt;
    p.rot = lerp(p.rot, Math.round(p.rot / (Math.PI * 2)) * Math.PI * 2 + Math.PI / 2 * 0.95, Math.min(1, dt * 8));
    if (G.stopT > 1.3 && G.mode === 'play') finishRun();
  }
  // zones
  const zi = biomeIndex(p.x / PX_M);
  if (zi > G.lastZone) { G.lastZone = zi; setBanner(t('newZone') + ': ' + t('zones')[zi], 'orange', 1800); Sfx.win(); }
  genWorld(p.x + 3500);
  // ghost record
  G.ghostT += dt;
  if (G.ghostT >= 1 / 15) { G.ghostT = 0; if (G.ghostRec.length < 4000) G.ghostRec.push([Math.round(p.x), Math.round(p.y), +p.rot.toFixed(2)]); }
}

function collide(p, gr) {
  const mag = 28 + gr.magnet * 22;
  for (const o of G.obs) {
    const dx = p.x - o.x;
    if (dx < -260) break;
    if (dx > 400) continue;
    if (o.type === 'coin') {
      if (o.used) continue;
      const d = Math.hypot(dx, p.y - o.y);
      if (d < mag) {
        if (d > 28) { o.x += (p.x - o.x) * 0.25; o.y += (p.y - o.y) * 0.25; continue; }
        o.used = true; G.coinsRun += 1; Sfx.coin(); sparkle(o.x, o.y);
      }
      continue;
    }
    if (o.type === 'ramp') {
      const rx = p.x - o.x;
      if (rx >= 0 && rx <= o.len) {
        const h = rx / o.len * o.h;
        if (p.y - R < h && p.y - R > h - 50 && p.vx > 0) {
          const a = Math.atan2(o.h, o.len), s = Math.max(Math.hypot(p.vx, p.vy), p.vx) * 0.92;
          p.y = h + R; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s; G.phase = 'fly';
          if (!o.used) { o.used = true; popText(p.x, p.y + 50, 'WHEE!', '#40c4ff', 0.9); }
        }
      }
      continue;
    }
    if (o.used) continue;
    const py = p.y;
    switch (o.type) {
      case 'mush':
        if (Math.abs(dx) < 58 && py - R < 92 && p.vy <= 50) {
          o.used = true; o.anim = 1; p.vy = Math.max(-p.vy * 0.75, 720); p.vx = p.vx * 0.95 + 40; p.y = 92 + R; G.phase = 'fly';
          Sfx.boing(); popText(o.x, 150, 'BOING!', '#ff5252', 1); G.coinsRun += 3;
        } break;
      case 'spring':
        if (Math.abs(dx) < 40 && py - R < 62 && p.vy <= 50) {
          o.used = true; o.anim = 1; p.vy = Math.max(-p.vy * 0.85, 860); p.vx *= 0.97; p.y = 62 + R; G.phase = 'fly';
          Sfx.boing(); popText(o.x, 120, 'SPRING!', '#ff7043', 1); G.coinsRun += 2;
        } break;
      case 'moose':
        if (Math.abs(p.x - (o.x - 40)) < 60 && py < 140) {
          o.used = true; o.anim = 0.001; p.vx = p.vx * 0.9 + 380; p.vy = Math.max(p.vy, 0) + 480; G.phase = 'fly';
          Sfx.kick(); G.cam.shake = 10; popText(o.x, 200, 'KICK!', '#ffd740', 1.2); G.coinsRun += 5;
          burst(p.x, p.y, 12, ['#ffffff', '#8e2a3c'], 300);
        } break;
      case 'fan':
        if (Math.abs(dx) < 30 && py < 76) {
          o.used = true; o.anim = 1; p.vy = Math.max(-p.vy * 0.6, 420); p.vx *= 0.97; G.phase = 'fly';
          Sfx.pop(); popText(o.x, 110, '+1', '#ffffff', 0.8); G.coinsRun += 1;
        } break;
      case 'seal':
        if (Math.abs(dx - 30) < 34 && py < 110) {
          o.used = true; o.anim = 1; p.vy = Math.max(p.vy, 0) + 600; p.vx += 80; G.phase = 'fly';
          Sfx.boing(); popText(o.x, 160, 'NICE!', '#40c4ff', 1); G.coinsRun += 3;
        } break;
      case 'cannon':
        if (Math.abs(dx) < 48 && py < 80) {
          o.used = true; o.anim = 1; p.vx = Math.max(p.vx, 700) + 350; p.vy = 850; p.y = 80; G.phase = 'fly';
          Sfx.kick(); Sfx.rocket(); G.cam.shake = 16; popText(o.x, 200, 'BOOM!', '#ff6e40', 1.4); G.coinsRun += 6;
          burst(o.x + 40, 60, 24, ['#ffab40', '#ff5252', '#555'], 500);
        } break;
      case 'drift':
        if (Math.abs(dx - 10) < 62 && py - R < 46) {
          o.used = true; p.vx *= 0.45; p.vy = Math.abs(p.vy) * 0.25 + 90; G.phase = 'fly';
          Sfx.slow(); popText(o.x, 110, 'OOF', '#90a4ae', 0.9);
          burst(o.x, 40, 22, ['#ffffff', '#c8e3fb'], 320);
        } break;
      case 'balloon':
        if (Math.hypot(dx, py - o.y) < 44) {
          o.used = true; p.vy = Math.max(p.vy, 0) + 560; G.phase = 'fly';
          Sfx.pop(); Sfx.boing(); burst(o.x, o.y, 14, [o.col, '#fff'], 300); G.coinsRun += 2;
        } break;
      case 'orca':
        if (Math.abs(dx) < 80 && py < 170) {
          o.used = true; o.jump = 0.001; G.phase = 'stop'; G.stopT = 0; p.vx = 0; p.vy = 0; p.y = R; p.x = o.x; p.dizzy = true; p.eaten = true;
          Sfx.kick(); G.cam.shake = 14; popText(o.x, 220, t('chomp'), '#ff5252', 1.5);
          burst(o.x, 40, 26, ['#ffffff', '#58a8f0'], 420);
        } break;
      case 'wall':
        if (Math.abs(dx) < 30 + R && py - R < o.h && p.vx > 0) {
          o.used = true; p.x = o.x - 30 - R; p.vx = -p.vx * 0.12; p.vy = Math.max(p.vy * 0.3, 120); G.phase = 'fly';
          Sfx.kick(); G.cam.shake = 12; popText(o.x, o.h + 40, t('bonk'), '#90caf9', 1.3);
          burst(o.x - 20, py, 18, ['#ffffff', '#bff0ff'], 320);
        } break;
      case 'storm':
        if (Math.hypot(dx, py - o.y) < 80) {
          o.used = true; p.vx *= 0.55; p.vy = -700; G.phase = 'fly';
          Sfx.slow(); G.cam.shake = 9; popText(o.x, o.y + 70, t('zap'), '#ffe066', 1.2);
          burst(p.x, p.y, 16, ['#ffe066', '#5b6a8f'], 300);
        } break;
      case 'slush':
        if (dx > 0 && dx < o.len && py - R < 12) {
          // deep slush soaks up speed while you touch it
          p.vx -= p.vx * 3.2 * DT; if (p.vy < 0) p.vy *= 0.5;
          if (!o.hit) { o.hit = true; Sfx.slow(); popText(p.x, 90, t('slush'), '#7fa7c6', 0.9); burst(p.x, 10, 12, ['#a9cbe4', '#ffffff'], 220); }
        } break;
      case 'rocket':
        if (Math.hypot(dx, py - o.y) < 46) {
          o.used = true; p.rocket = 0.8; G.phase = 'fly'; Sfx.rocket(); popText(o.x, o.y + 50, 'ROCKET!', '#ffab40', 1.2); G.coinsRun += 4;
        } break;
    }
  }
}

// ================= fx =================
function burst(x, y, n, cols, sp, k = 'dot') {
  if (S.low) n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = sp * (0.3 + Math.random() * 0.7);
    G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.abs(Math.sin(a)) * v, life: 0.6 + Math.random() * 0.4, max: 1, c: cols[i % cols.length], s: 4 + Math.random() * 6, k, r: Math.random() * 6, g: 1 });
  }
}
function sparkle(x, y) { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; G.parts.push({ x, y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, life: 0.35, max: 0.35, c: '#ffe082', s: 4, k: 'star' }); } }
function popText(x, y, txt, col, size = 1) { G.pops.push({ x, y, txt, col, size, life: 1.2 }); }
function updateFx(dt) {
  for (const q of G.parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.g) q.vy -= 700 * dt; q.r = (q.r || 0) + dt * 6; }
  G.parts = G.parts.filter(q => q.life > 0 && q.y > -20);
  for (const q of G.pops) { q.life -= dt; q.y += 50 * dt; }
  G.pops = G.pops.filter(q => q.life > 0);
  for (const q of G.trail) q.life -= dt;
  G.trail = G.trail.filter(q => q.life > 0);
  for (const o of G.obs) { if (o.anim > 0) o.anim = Math.max(0, o.anim - dt * 2.5); if (o.jump > 0 && o.jump < 1) o.jump = Math.min(1, o.jump + dt * 1.3); }
  G.fanCheer = Math.max(0, G.fanCheer - dt);
  // snowflakes (screen-space)
  const want = S.low ? 30 : 80;
  while (G.flakes.length < want) G.flakes.push({ x: Math.random() * W, y: Math.random() * H, s: 1 + Math.random() * 2.6, v: 20 + Math.random() * 40, w: Math.random() * 6 });
  for (const f of G.flakes) { f.y += f.v * dt; f.x += Math.sin(G.time + f.w) * 12 * dt - (G.pen ? G.pen.vx * 0.02 * f.s * dt : 0); if (f.y > H) { f.y = -5; f.x = Math.random() * W; } if (f.x < -5) f.x = W + 5; if (f.x > W + 5) f.x = -5; }
}

// ================= camera =================
const portrait = () => H > W * 1.15;
function baseZoom() { return portrait() ? clamp(W / 540, 0.5, 1.2) : clamp(Math.min(W / 820, H / 560), 0.42, 1.5); }
function updateCam(dt) {
  const c = G.cam, p = G.pen;
  const z0 = baseZoom();
  let tx = 150, ty = 0, tz = z0;
  if (p && G.mode !== 'menu') {
    if (G.phase === 'aim' || G.phase === 'countdown') { tz = z0 * (portrait() ? 1.08 : 1.22); tx = Math.min(portrait() ? 150 : 170, BEAR_X - 150 + (anchorX() - 6) / tz); ty = 0; }
    else {
      tz = z0 * clamp(1 - (p.y - 250) / 2600, 0.5, 1);
      tx = p.x + Math.min(260, p.vx * 0.12) / tz * 0.5;
      ty = Math.max(0, p.y - 0.55 * H / tz);
    }
  } else { tx = 150 + G.time * 60; }
  const k = Math.min(1, dt * 5);
  c.z = lerp(c.z, tz, Math.min(1, dt * 2.5));
  c.x = G.phase === 'aim' || G.mode === 'menu' ? lerp(c.x, tx, k) : lerp(c.x, tx, Math.min(1, dt * 9));
  c.y = lerp(c.y, ty, Math.min(1, dt * 6));
  c.shake = Math.max(0, c.shake - dt * 30);
}
const anchorX = () => W * (portrait() ? 0.26 : 0.32);
const groundSY = () => H * (portrait() ? 0.7 : 0.8);
function toScreen(x, y) { const c = G.cam; return [(x - c.x) * c.z + anchorX(), groundSY() - (y - c.y) * c.z]; }

// ================= rendering =================
function render() {
  const c = G.cam, z = c.z;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const sx = (Math.random() - 0.5) * c.shake, sy = (Math.random() - 0.5) * c.shake;
  ctx.translate(sx, sy);
  const camM = Math.max(0, c.x / PX_M);
  // sky (blend biomes)
  const bi = biomeIndex(camM), b = BIOMES[bi], nb = BIOMES[bi + 1];
  let blend = 0;
  if (nb) { const d = nb.from - camM; if (d < 150) blend = 1 - d / 150; }
  const col = (k, i) => nb ? A.lerpColor(b[k][i] ?? b[k], nb[k][i] ?? nb[k], blend) : (b[k][i] ?? b[k]);
  const skyTop = nb ? A.lerpColor(b.sky[0], nb.sky[0], blend) : b.sky[0];
  const skyBot = nb ? A.lerpColor(b.sky[1], nb.sky[1], blend) : b.sky[1];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, skyTop); g.addColorStop(1, skyBot);
  ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
  const curB = blend > 0.5 && nb ? nb : b;
  if (curB.id === 'aurora') drawAurora();
  else { ctx.fillStyle = 'rgba(255,255,255,0.18)'; A.circ(ctx, W * 0.82, H * 0.18 + c.y * z * 0.02, 46); ctx.fillStyle = 'rgba(255,255,255,0.12)'; A.circ(ctx, W * 0.82, H * 0.18 + c.y * z * 0.02, 70); }
  // clouds
  drawLayer(0.12, 900, (i, x, y, s, bb) => { if (hash(i, 7) < 0.6) A.drawCloud(ctx, s * (0.8 + hash(i, 8)), 'rgba(255,255,255,0.55)'); }, -220 - hash(1) * 40, 0.4);
  // far hills
  drawHills(0.08, b, nb, blend);
  // mid layer
  drawLayer(0.3, 520, (i, x, y, s, bb) => {
    const r = hash(i, 3);
    if (bb.id === 'ice') { if (r < 0.5) A.drawIgloo(ctx, s * 0.9, '#cfeaff'); else if (r < 0.8) A.drawCrystalTree(ctx, s * 1.2, '#8fd0ff'); }
    else if (bb.id === 'autumn') { if (r < 0.45) A.drawHouse(ctx, s); else if (r < 0.7) A.drawCrystalTree(ctx, s * 1.3, '#f3b05e'); }
    else if (bb.id === 'meadow') { if (r < 0.6) A.drawPillar(ctx, s * 0.6, ['#8fd98a', '#a58fe0', '#7fb8f0'][Math.floor(r * 5) % 3]); }
    else if (bb.id === 'candy') { if (r < 0.6) A.drawLolli(ctx, s * 0.6, ['#ff9ad0', '#ffd27a', '#9ae0ff'][Math.floor(r * 5) % 3]); }
    else { if (r < 0.5) A.drawIgloo(ctx, s * 0.9, '#9fb6e6'); else if (r < 0.8) A.drawCrystalTree(ctx, s * 1.2, '#5cffc8'); }
  }, 0, 0.55);
  // near layer
  drawLayer(0.6, 430, (i, x, y, s, bb) => {
    const r = hash(i, 5);
    if (bb.id === 'ice') { if (r < 0.45) A.drawPine(ctx, s * (0.8 + hash(i, 9) * 0.5)); else if (r < 0.65) A.drawCrystalTree(ctx, s, '#4aa3e0'); }
    else if (bb.id === 'autumn') { if (r < 0.55) A.drawAutumnTree(ctx, s * 0.75); }
    else if (bb.id === 'meadow') { if (r < 0.55) A.drawPillar(ctx, s * 0.85, ['#55bd5c', '#9b7fe0', '#4f9de8'][Math.floor(r * 7) % 3], r < 0.2); }
    else if (bb.id === 'candy') { if (r < 0.55) A.drawLolli(ctx, s * 0.85, ['#ff6fb5', '#ffb74d', '#4fc3f7'][Math.floor(r * 7) % 3]); }
    else { if (r < 0.5) A.drawPine(ctx, s, '#2f6b8f'); }
  }, 0, 0.8);

  // ---------- world ----------
  ctx.save();
  ctx.translate(anchorX() - c.x * z, groundSY() + c.y * z);
  ctx.scale(z, z);
  const viewL = c.x - anchorX() / z - 200, viewR = c.x + (W - anchorX()) / z + 300;
  drawGround(viewL, viewR, b, nb, blend);
  // start area
  if (viewL < 600) {
    ctx.save(); ctx.translate(BEAR_X - 30, 0); A.drawIceTower(ctx); ctx.restore();
    ctx.save(); ctx.translate(BLOCK_X, 0); A.drawIceBlock(ctx, BLOCK_H); ctx.restore();
    ctx.save(); ctx.translate(380, 0); A.drawFanPenguin(ctx, G.time, 0, 0); ctx.restore();
    ctx.save(); ctx.translate(BEAR_X, 0); A.drawBear(ctx, G.fair ? 2 : S.bat, G.swinging ? G.swing : 0, G.time, G.swinging ? G.batHitAng : null); ctx.restore();
    if (G.phase === 'aim' && G.mode === 'play') drawAim();
  }
  // obstacles
  for (const o of G.obs) {
    if (o.x < viewL - 300 || o.x > viewR) continue;
    if (o.type === 'storm') { if (!o.used) { ctx.save(); ctx.translate(o.x, -o.y); A.drawStorm(ctx, G.time + o.ph); ctx.restore(); } continue; }
    ctx.save(); ctx.translate(o.x, o.type === 'coin' || o.type === 'balloon' || o.type === 'rocket' ? -o.y : 0);
    switch (o.type) {
      case 'coin': if (!o.used) A.drawCoin(ctx, G.time, o.ph); break;
      case 'mush': A.drawMushroom(ctx, o.anim, G.time); break;
      case 'spring': A.drawSpring(ctx, o.anim); break;
      case 'moose': A.drawMoose(ctx, G.time + o.ph, o.used ? Math.min(1, (1 - o.anim)) : 0); break;
      case 'fan': A.drawFanPenguin(ctx, G.time, (Math.floor(o.ph * 10) % 2) ? 0 : 1, o.ph); break;
      case 'seal': A.drawSeal(ctx, G.time + o.ph, o.anim); break;
      case 'cannon': A.drawCannon(ctx, G.time, o.anim); break;
      case 'drift': A.drawSnowdrift(ctx); break;
      case 'ramp': A.drawRamp(ctx, o.len, o.h, biomeAt(o.x / PX_M).accent); break;
      case 'balloon': if (!o.used) A.drawBalloon(ctx, G.time + o.ph, o.col); break;
      case 'rocket': if (!o.used) A.drawRocketPickup(ctx, G.time); break;
      case 'orca': A.drawOrca(ctx, G.time + o.ph, o.jump || 0); break;
      case 'wall': A.drawIceWall(ctx, o.h); break;
      case 'slush': A.drawSlush(ctx, o.len); break;
    }
    ctx.restore();
  }
  // trail
  if (G.trail.length > 1) {
    const bc = BATS[G.fair ? 2 : S.bat].trail;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 1; i < G.trail.length; i++) {
      const a = G.trail[i - 1], q = G.trail[i];
      ctx.strokeStyle = bc; ctx.globalAlpha = Math.max(0, q.life / 0.45) * 0.7; ctx.lineWidth = 26 * (q.life / 0.45);
      ctx.beginPath(); ctx.moveTo(a.x, -a.y); ctx.lineTo(q.x, -q.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // best ghost
  if (G.ghostPlay && G.mode === 'play' && G.phase !== 'aim') {
    const idx = Math.min(G.ghostPlay.length - 1, Math.floor(G.flightT * 15));
    const gp = G.ghostPlay[idx];
    if (gp) { ctx.save(); ctx.translate(gp[0], -gp[1]); A.drawPenguin(ctx, S.skin, { rot: gp[2], alpha: 0.35 }); ctx.restore(); label(gp[0], gp[1] + 40, 'BEST', 'rgba(0,0,0,0.35)'); }
  }
  // remote players
  for (const pr of net.peers.values()) {
    if (pr.x == null || !G.race) continue;
    ctx.save(); ctx.translate(pr.x, -pr.y);
    ctx.fillStyle = pr.color; ctx.globalAlpha = 0.25; A.circ(ctx, 0, 0, 32); ctx.globalAlpha = 1;
    A.drawPenguin(ctx, pr.skin || 0, { rot: pr.rot || 0, alpha: 0.75 });
    ctx.restore();
    label(pr.x, pr.y + 46, pr.name, pr.color);
    if (pr.emo && pr.emoT > 0) { ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(pr.emo, pr.x, -pr.y - 70); }
  }
  // player
  const p = G.pen;
  if (p && G.mode !== 'menu' && !(p.eaten && (G.obs.find(o => o.jump > 0.45 && o.x === p.x) || 1))) {
    ctx.save(); ctx.translate(p.x, -p.y);
    ctx.fillStyle = 'rgba(0,40,90,0.15)'; A.ell(ctx, 0, p.y - 2, Math.max(6, 22 - p.y * 0.02), 5);
    if (p.rocket > 0) { ctx.save(); ctx.rotate(-Math.atan2(p.vy, p.vx)); A.drawRocketPickup(ctx, G.time); ctx.restore(); }
    const blink = (G.time % 3.2) < 0.12;
    if (G.phase === 'aim' || G.phase === 'countdown') ctx.scale(-1, 1);
    A.drawPenguin(ctx, S.skin, { rot: G.phase === 'aim' ? 0 : p.rot, flap: G.phase === 'aim' ? Math.sin(G.time * 10) * 0.3 : p.flapAnim + (G.phase === 'fly' ? Math.sin(G.time * 20) * 0.15 : 0), squash: p.squash, blink, dizzy: p.dizzy && G.phase === 'stop', scale: PSCALE });
    ctx.restore();
    if (net.code && G.race) label(p.x, p.y + 46, S.name || 'You', '#ffd54f');
  }
  // particles
  for (const q of G.parts) {
    ctx.globalAlpha = clamp(q.life / (q.max || 1), 0, 1);
    ctx.fillStyle = q.c;
    if (q.k === 'feather') { ctx.save(); ctx.translate(q.x, -q.y); ctx.rotate(q.r); A.ell(ctx, 0, 0, q.s, q.s * 0.4); ctx.restore(); }
    else if (q.k === 'star') { ctx.save(); ctx.translate(q.x, -q.y); ctx.rotate(q.r); ctx.fillRect(-q.s / 2, -q.s / 2, q.s, q.s); ctx.restore(); }
    else A.circ(ctx, q.x, -q.y, q.s);
  }
  ctx.globalAlpha = 1;
  // pop texts
  for (const q of G.pops) {
    const k = Math.min(1, (1.2 - q.life) * 8);
    ctx.save(); ctx.translate(q.x, -q.y); ctx.scale(q.size * (0.6 + 0.4 * k) / Math.max(0.6, z), q.size * (0.6 + 0.4 * k) / Math.max(0.6, z));
    ctx.globalAlpha = Math.min(1, q.life * 2);
    ctx.font = (S.lang === 'fa' ? '900 34px Vazirmatn' : '36px "Lilita One"') + ', sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(20,40,90,0.75)'; ctx.strokeText(q.txt, 0, 0);
    ctx.fillStyle = q.col; ctx.fillText(q.txt, 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // offscreen indicators for remote players
  if (G.race) for (const pr of net.peers.values()) {
    if (pr.x == null) continue;
    const [px, py] = toScreen(pr.x, pr.y);
    if (px > W - 10 || px < 10) {
      const right = px > W; const yy = clamp(py, 90, H - 60);
      ctx.fillStyle = pr.color; ctx.beginPath();
      if (right) { ctx.moveTo(W - 8, yy); ctx.lineTo(W - 26, yy - 12); ctx.lineTo(W - 26, yy + 12); }
      else { ctx.moveTo(8, yy); ctx.lineTo(26, yy - 12); ctx.lineTo(26, yy + 12); }
      ctx.fill();
      ctx.font = '14px "Lilita One", Vazirmatn, sans-serif'; ctx.textAlign = right ? 'right' : 'left';
      ctx.fillStyle = '#fff'; ctx.fillText(`${pr.name} ${Math.round((pr.dist || 0))}m`, right ? W - 30 : 30, yy + 5);
    }
  }
  // snow
  ctx.fillStyle = curB.id === 'autumn' ? 'rgba(255,240,230,0.85)' : 'rgba(255,255,255,0.85)';
  for (const f of G.flakes) {
    if (curB.id === 'autumn' && f.s > 2.6) { ctx.fillStyle = '#e8505b'; A.ell(ctx, f.x, f.y, f.s * 2, f.s, G.time + f.w); ctx.fillStyle = 'rgba(255,240,230,0.85)'; }
    else A.circ(ctx, f.x, f.y, f.s);
  }
  // high-altitude indicator
  if (p && G.mode === 'play' && G.phase !== 'aim') {
    const [, psy] = toScreen(p.x, p.y);
    if (psy < 0) { ctx.fillStyle = '#fff'; ctx.font = '18px "Lilita One", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('▲ ' + Math.round(p.y / PX_M) + 'm', anchorX(), 110); }
  }
}

function label(x, y, txt, col) {
  ctx.save(); ctx.translate(x, -y); const z = G.cam.z; ctx.scale(1 / Math.max(0.7, z), 1 / Math.max(0.7, z));
  ctx.font = '16px "Lilita One", Vazirmatn, sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(txt).width + 14;
  ctx.fillStyle = col; A.rrect(ctx, -w / 2, -14, w, 22, 9); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(txt, 0, 3);
  ctx.restore();
}

function drawLayer(f, tw, fn, yOff, scaleK) {
  const c = G.cam, z = c.z;
  const s = z * (0.55 + scaleK * 0.45);
  const base = groundSY() + c.y * z * Math.min(1, f * 1.3) + yOff * s;
  const off = c.x * f;
  const i0 = Math.floor((off - anchorX() / s) / tw) - 1, i1 = Math.ceil((off + (W - anchorX()) / s) / tw) + 1;
  for (let i = i0; i <= i1; i++) {
    const wx = i * tw + hash(i, 11) * tw * 0.5;
    const sx = (wx - off) * s + anchorX();
    const bb = biomeAt(Math.max(0, wx / f / PX_M));
    ctx.save(); ctx.translate(sx, base); fn(i, sx, base, 1, bb); ctx.restore();
  }
  void s;
}
function drawLayerScaled() {}

function drawHills(f, b, nb, blend) {
  const c = G.cam, z = c.z;
  const base = groundSY() + c.y * z * 0.1;
  const far = nb ? A.lerpColor(b.far, nb.far, blend) : b.far;
  const mid = nb ? A.lerpColor(b.mid, nb.mid, blend) : b.mid;
  ctx.fillStyle = far;
  ctx.beginPath(); ctx.moveTo(-10, H + 10);
  const off = c.x * f * z;
  for (let x = -10; x <= W + 20; x += 20) {
    const wx = (x + off) / 140;
    ctx.lineTo(x, base - 90 * z - (Math.sin(wx) * 0.5 + Math.sin(wx * 0.37 + 2) * 0.8 + 1.4) * 60 * z);
  }
  ctx.lineTo(W + 20, H + 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mid;
  ctx.beginPath(); ctx.moveTo(-10, H + 10);
  const off2 = c.x * 0.18 * z;
  for (let x = -10; x <= W + 20; x += 20) {
    const wx = (x + off2) / 90;
    ctx.lineTo(x, base + c.y * z * 0.1 - 30 * z - (Math.sin(wx * 0.6) * 0.6 + Math.sin(wx * 0.23 + 1) + 1.6) * 28 * z);
  }
  ctx.lineTo(W + 20, H + 10); ctx.closePath(); ctx.fill();
}

function drawAurora() {
  ctx.save(); ctx.globalAlpha = 0.35;
  ['#5cffc8', '#7c4dff', '#18ffff'].forEach((col, k) => {
    ctx.strokeStyle = col; ctx.lineWidth = 40 - k * 8; ctx.beginPath();
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * 0.18 + k * 30 + Math.sin(x / 140 + G.time * 0.6 + k) * 30);
    ctx.stroke();
  });
  ctx.restore();
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 40; i++) A.circ(ctx, hash(i, 3) * W, hash(i, 4) * H * 0.5, hash(i, 5) * 1.6 + 0.3);
}

function drawGround(l, r, b, nb, blend) {
  const gcol = nb ? A.lerpColor(b.ground, nb.ground, blend) : b.ground;
  const scol = nb ? A.lerpColor(b.shade, nb.shade, blend) : b.shade;
  const bottom = 2000;
  ctx.fillStyle = scol; ctx.fillRect(l, 4, r - l, bottom);
  ctx.fillStyle = gcol; ctx.fillRect(l, 14, r - l, bottom);
  // grass layer for meadow
  const meadowish = (nb && nb.id === 'meadow' && blend > 0.5) || (b.id === 'meadow' && !(nb && blend > 0.5));
  // lumpy snow edge
  const step = 70;
  for (let x = Math.floor(l / step) * step; x < r; x += step) {
    const i = x / step, rr = 26 + hash(i, 2) * 22;
    ctx.fillStyle = scol; A.circ(ctx, x, 6 + rr * 0.35, rr + 3);
    ctx.fillStyle = gcol; A.circ(ctx, x, 9 + rr * 0.35, rr);
  }
  if (meadowish) { ctx.fillStyle = '#6cc24a'; for (let x = Math.floor(l / 90) * 90; x < r; x += 90) { const i = x / 90; if (hash(i, 6) < 0.5) { A.ell(ctx, x, 4, 26, 7); } } }
  // distance markers every 100 m
  ctx.font = '22px "Lilita One", sans-serif'; ctx.textAlign = 'center';
  for (let m = Math.ceil(l / PX_M / 100) * 100; m * PX_M < r; m += 100) {
    if (m <= 0) continue;
    const x = m * PX_M + BLOCK_X;
    ctx.fillStyle = 'rgba(30,80,160,0.25)'; ctx.fillRect(x - 2, 14, 4, 30);
    ctx.fillStyle = 'rgba(30,80,160,0.45)'; ctx.fillText(m + 'm', x, 70);
  }
  // record line
  if (S.best > 0 && !G.race) {
    const x = S.best * PX_M + BLOCK_X;
    if (x > l && x < r) {
      ctx.fillStyle = '#ffd54f'; ctx.fillRect(x - 3, -160, 6, 170);
      ctx.fillStyle = '#e8435b'; ctx.beginPath(); ctx.moveTo(x + 3, -160); ctx.lineTo(x + 60, -142); ctx.lineTo(x + 3, -124); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '16px "Lilita One", sans-serif'; ctx.fillText('👑', x + 22, -136);
    }
  }
}

function drawAim() {
  const p = G.pen;
  if (G.swinging) return;
  const L = launchFor(p.y);
  // dotted predicted trajectory: exactly the launch a tap gives right now (a dot every ~40 px of path)
  let x = p.x, y = p.y, vx = L.vx, vy = L.vy, acc = 0, n = 0;
  const col = L.q === 3 ? '#ffd740' : L.q === 2 ? '#d9ffe4' : '#ffffff';
  for (let k = 0; k < 1200 && n < 26; k++) {
    const h = 0.004; vy -= GRAV * h; vx -= vx * (0.05 + Math.abs(vx) / 30000) * h;
    const nx = x + vx * h, ny = y + vy * h; acc += Math.hypot(nx - x, ny - y); x = nx; y = ny;
    if (y < 0) break;
    if (acc >= 40) {
      acc = 0; n++;
      const rr = Math.max(3.5, 9 - n * 0.2);
      ctx.globalAlpha = Math.max(0.3, 1 - n * 0.028);
      ctx.fillStyle = 'rgba(20,70,160,0.35)'; A.circ(ctx, x + 1.5, -y + 2, rr + 1.5);
      ctx.fillStyle = col; A.circ(ctx, x, -y, rr);
    }
  }
  ctx.globalAlpha = 1;
  drawAngleGauge(L);
}
// Angle gauge beside the ice block: coloured bands show where to hit, the needle shows the angle right now.
function drawAngleGauge(L) {
  const cx = BLOCK_X + 92, cy = -(BLOCK_H + 18), r = 88;
  const A0 = 8, A1 = 74, toRad = d => -d * Math.PI / 180;
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.fillStyle = 'rgba(15,45,110,0.38)';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r + 10, toRad(A1 + 3), toRad(A0 - 3)); ctx.closePath(); ctx.fill();
  const band = (a, b, col) => { ctx.strokeStyle = col; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(cx, cy, r - 4, toRad(b), toRad(a)); ctx.stroke(); };
  band(A0, A1, '#ff6b6b');
  band(BEST_ANG - 20, BEST_ANG + 20, '#ffc93c');
  band(BEST_ANG - 10, BEST_ANG + 10, '#7ed957');
  band(BEST_ANG - 4, BEST_ANG + 4, '#ffffff');
  // needle
  const a = toRad(L.deg);
  ctx.strokeStyle = '#1b2a5a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r + 6), cy + Math.sin(a) * (r + 6)); ctx.stroke();
  ctx.strokeStyle = ['#ff6b6b', '#ffc93c', '#7ed957', '#ffd740'][L.q]; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r + 4), cy + Math.sin(a) * (r + 4)); ctx.stroke();
  ctx.fillStyle = '#1b2a5a'; A.circ(ctx, cx, cy, 8);
  // live label
  ctx.font = (S.lang === 'fa' ? '900 20px Vazirmatn' : '22px "Lilita One"') + ', sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = ['#ff8a8a', '#ffd76a', '#a5f58a', '#ffe680'][L.q];
  ctx.strokeStyle = 'rgba(10,30,80,0.6)'; ctx.lineWidth = 4;
  const txt = t(['ok', 'good', 'great', 'perfect'][L.q]);
  ctx.strokeText(txt, cx + 30, cy + 30); ctx.fillText(txt, cx + 30, cy + 30);
  ctx.restore();
}

// ================= HUD / UI =================
const $ = id => document.getElementById(id);
function showHUD(on) { $('hud').classList.toggle('hidden', !on); $('emojiBar').classList.toggle('hidden', !(on && G.race)); }
let bannerTimer = 0;
function setBanner(txt, cls = '', dur = 0) {
  const b = $('banner'); b.className = cls; b.querySelector('span').textContent = txt;
  b.querySelector('span').style.animation = 'none'; void b.offsetWidth; b.querySelector('span').style.animation = '';
  clearTimeout(bannerTimer);
  if (dur) bannerTimer = setTimeout(() => b.classList.add('hidden'), dur);
}
function hideBanner() { $('banner').classList.add('hidden'); }
function toast(msg) { const d = document.createElement('div'); d.textContent = msg; $('toast').appendChild(d); setTimeout(() => d.remove(), 3000); }
function updateFlapsUI() {
  const n = gear().flaps, p = G.pen; const el = $('flaps'); el.innerHTML = '';
  for (let i = 0; i < n; i++) { const d = document.createElement('i'); d.innerHTML = WING; if (!p || i >= p.flaps) d.classList.add('off'); el.appendChild(d); }
}
function updateHUD() {
  const p = G.pen; if (!p) return;
  const d = Math.max(0, (p.x - BLOCK_X) / PX_M);
  $('distTag').textContent = Math.round(d) + ' m';
  const best = G.race ? Math.max(0, ...[...net.peers.values()].map(q => q.dist || 0), d) : (G.daily ? S.daily.best : S.best);
  $('bestTag').textContent = '👑 ' + Math.round(best);
  $('progFill').style.width = (best > 0 ? clamp(d / best, 0, 1) * 100 : 0) + '%';
  $('coinTag').textContent = '🐟 ' + (S.coins + G.coinsRun);
}
function applyLang() {
  document.body.classList.toggle('fa', S.lang === 'fa');
  document.documentElement.lang = S.lang; document.documentElement.dir = 'ltr';
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = t(el.dataset.t));
  $('btnMute').textContent = S.mute ? t('soundOff') : t('soundOn');
  $('btnQuality').textContent = S.low ? t('qLow') : t('qHigh');
  $('howText').innerHTML = t('howHtml');
  refreshMenu();
}
function refreshMenu() {
  $('menuCoins').textContent = '🐟 ' + S.coins;
  $('menuBest').textContent = '👑 ' + Math.round(S.best) + ' m';
}
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
  if (id) $(id).classList.remove('hidden');
}
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { Sfx.click(); G.mode === 'results' ? showScreen('results') : showScreen('menu'); }));

function toMenu() {
  G.mode = 'menu'; G.phase = 'idle'; G.pen = null; showHUD(false); hideBanner();
  if (net.code) { showScreen('lobby'); renderLobby(); } else { showScreen('menu'); refreshMenu(); }
}

$('btnPlay').onclick = () => { Sfx.init(); Sfx.click(); G.race = null; showScreen(null); newRun((Math.random() * 1e9) | 0); };
$('btnDaily').onclick = () => {
  Sfx.init(); Sfx.click(); G.race = null; showScreen(null);
  const d = new Date().toISOString().slice(0, 10); if (S.daily.date !== d) { S.daily = { date: d, best: 0 }; save(); }
  newRun(parseInt(d.replace(/-/g, ''), 10) * 7919, { daily: true }); setBanner(t('dailyRun') + ' — ' + t('aim'), 'orange');
};
$('btnShop').onclick = () => { Sfx.click(); openShop('bats'); };
$('btnResShop').onclick = () => { Sfx.click(); openShop('bats'); };
$('btnSettings').onclick = () => { Sfx.click(); renderTop(); showScreen('settings'); };
$('btnHow').onclick = () => { Sfx.click(); showScreen('how'); };
$('btnPause').onclick = () => { Sfx.click(); if (!G.race) toMenu(); };
$('btnLang').onclick = () => { S.lang = S.lang === 'fa' ? 'en' : 'fa'; save(); applyLang(); };
$('btnMute').onclick = () => { S.mute = !S.mute; Sfx.muted = S.mute; save(); applyLang(); };
$('btnQuality').onclick = () => { S.low = !S.low; save(); resize(); applyLang(); };
$('btnReset').onclick = () => { if (confirm(t('confirmReset'))) { localStorage.removeItem(SAVE_KEY); location.reload(); } };
function againSingle() {
  Sfx.click();
  if (G.race) { showScreen('lobby'); renderLobby(); return; }
  showScreen(null); if (G.daily) $('btnDaily').onclick(); else newRun((Math.random() * 1e9) | 0);
}
$('btnAgain').onclick = againSingle;
$('btnResMenu').onclick = () => { Sfx.click(); G.race = null; toMenu(); };

function renderTop() {
  const el = $('topList'); el.innerHTML = '';
  (S.top.length ? S.top : [{ d: 0, at: '' }]).forEach((r, i) => {
    const div = document.createElement('div'); div.className = 'rank';
    div.innerHTML = `<span class="pos">${i + 1}</span><span class="nm">${r.at || '-'}</span><span class="d">${Math.round(r.d)} m</span>`; el.appendChild(div);
  });
}

// ================= results =================
G.flightT = 0;
function finishRun() {
  G.mode = 'results'; hideBanner();
  const d = Math.max(0, (G.pen.x - BLOCK_X) / PX_M);
  const earned = G.coinsRun + Math.floor(d / 4) + (G.quality === 3 ? 25 : 0);
  S.coins += earned; S.runs++;
  let isNew = false;
  if (G.race) {
    net.sendEvent({ t: 'fin', d });
    G.race.fin[net.selfId] = d;
    checkRaceDone();
  } else if (G.daily) {
    if (d > S.daily.best) { S.daily.best = d; isNew = true; }
  } else {
    if (d > S.best) { S.best = d; isNew = d > 1; S.ghost = G.ghostRec.slice(0, 4000); }
    S.top.push({ d, at: new Date().toLocaleDateString(S.lang === 'fa' ? 'fa-IR' : 'en-US') });
    S.top.sort((a, b) => b.d - a.d); S.top = S.top.slice(0, 8);
  }
  save();
  if (isNew) Sfx.win();
  $('resTitle').textContent = G.race ? t('raceOver') : G.daily ? t('dailyRun') : t('yourRun');
  $('resDist').textContent = Math.round(d) + ' m';
  $('resNew').classList.toggle('hidden', !isNew);
  $('resBest').textContent = Math.round(G.daily ? S.daily.best : S.best) + ' m';
  $('resHit').textContent = G.quality ? t(['miss', 'good', 'great', 'perfect'][G.quality]) : '-';
  $('resCoins').textContent = '+' + earned;
  $('raceBoard').classList.toggle('hidden', !G.race);
  $('btnResShop').classList.toggle('hidden', !!G.race);
  if (!G.race) { $('btnAgain').textContent = t('again'); $('btnAgain').onclick = againSingle; }
  if (G.race) renderRaceBoard();
  showScreen('results');
  refreshMenu();
}

// ================= shop =================
let shopTab = 'bats';
document.querySelectorAll('.tab').forEach(b => b.onclick = () => { Sfx.click(); openShop(b.dataset.tab); });
function upCost(k) { const u = UPG[k]; return Math.round(u.base * Math.pow(u.mul, S.up[k]) / 10) * 10; }
function openShop(tab) {
  shopTab = tab; showScreen('shop');
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  $('shopCoins').textContent = '🐟 ' + S.coins;
  const L = $('shopList'); L.innerHTML = '';
  const mk = (drawFn, title, sub, btnTxt, btnCls, disabled, onClick, levels) => {
    const it = document.createElement('div'); it.className = 'item';
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; it.appendChild(c);
    const cx = c.getContext('2d'); cx.translate(64, 64); drawFn(cx);
    const info = document.createElement('div'); info.className = 'info';
    info.innerHTML = `<b>${title}</b><small>${sub}</small>`;
    if (levels) { const lv = document.createElement('div'); lv.className = 'lv'; for (let i = 0; i < levels[1]; i++) { const x = document.createElement('i'); if (i < levels[0]) x.className = 'on'; lv.appendChild(x); } info.appendChild(lv); }
    it.appendChild(info);
    const b = document.createElement('button'); b.textContent = btnTxt; if (btnCls) b.className = btnCls; b.disabled = disabled; b.onclick = onClick; it.appendChild(b);
    L.appendChild(it);
  };
  if (tab === 'bats') BATS.forEach((bt, i) => {
    const own = S.bats.includes(i), eq = S.bat === i;
    mk(cx => { cx.rotate(-0.7); cx.translate(-56, 0); cx.scale(0.75, 0.75); drawBatPreview(cx, i); }, bt.name[S.lang], `×${bt.power.toFixed(2)} ${t('power')}`,
      eq ? t('equipped') : own ? t('equip') : '🐟 ' + bt.price, eq ? 'cur' : own ? 'eq' : '', eq || (!own && S.coins < bt.price),
      () => { if (!own) { if (S.coins < bt.price) return toast(t('notEnough')); S.coins -= bt.price; S.bats.push(i); Sfx.win(); } S.bat = i; save(); openShop('bats'); });
  });
  if (tab === 'upgrades') ['power', 'bounce', 'flaps', 'magnet', 'slide'].forEach(k => {
    const lv = S.up[k], mx = UPG[k].max, cost = upCost(k), icons = { power: '💥', bounce: '🏀', flaps: '🐧', magnet: '🧲', slide: '🛷' };
    mk(cx => { cx.font = '64px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(icons[k], 0, 4); }, t(k), t(k + 'D'),
      lv >= mx ? t('max') : '🐟 ' + cost, lv >= mx ? 'cur' : '', lv >= mx || S.coins < cost,
      () => { if (S.coins < cost) return toast(t('notEnough')); S.coins -= cost; S.up[k]++; Sfx.coin(); save(); openShop('upgrades'); }, [lv, mx]);
  });
  if (tab === 'skins') SKINS.forEach((sk, i) => {
    const own = S.skins.includes(i), eq = S.skin === i;
    mk(cx => { cx.scale(1.6, 1.6); A.drawPenguin(cx, i, {}); }, sk.name[S.lang], '',
      eq ? t('equipped') : own ? t('equip') : '🐟 ' + sk.price, eq ? 'cur' : own ? 'eq' : '', eq || (!own && S.coins < sk.price),
      () => { if (!own) { if (S.coins < sk.price) return toast(t('notEnough')); S.coins -= sk.price; S.skins.push(i); Sfx.win(); } S.skin = i; save(); net.updateMe({ skin: i }); openShop('skins'); });
  });
}
function drawBatPreview(cx, i) {
  // reuse bear drawing internals by drawing only the bat via a tiny offscreen bear crop
  cx.save(); cx.translate(-36, 0);
  const bt = BATS[i];
  const save = A; void save;
  // draw a simple version
  cx.fillStyle = bt.c2; A.rrect(cx, 0, -6, 34, 12, 6); cx.fill();
  if (bt.fish) { cx.fillStyle = bt.c1; A.ell(cx, 80, 0, 48, 18); cx.beginPath(); cx.moveTo(30, 0); cx.lineTo(12, -18); cx.lineTo(12, 18); cx.fill(); cx.fillStyle = '#fff'; A.circ(cx, 112, -5, 5); cx.fillStyle = '#111'; A.circ(cx, 113, -5, 2.5); }
  else if (bt.hammer) { cx.fillStyle = '#6d4c41'; A.rrect(cx, 0, -6, 100, 12, 6); cx.fill(); cx.fillStyle = bt.c2; A.rrect(cx, 92, -30, 44, 60, 12); cx.fill(); cx.fillStyle = bt.c1; A.rrect(cx, 96, -26, 18, 52, 8); cx.fill(); }
  else { cx.fillStyle = bt.c1; cx.beginPath(); cx.moveTo(24, -6); cx.lineTo(110, -15); cx.quadraticCurveTo(134, -14, 134, 0); cx.quadraticCurveTo(134, 14, 110, 15); cx.lineTo(24, 6); cx.closePath(); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.35)'; cx.fillRect(36, -9, 80, 3); if (bt.rocket) { cx.fillStyle = '#ffab40'; cx.beginPath(); cx.moveTo(24, -6); cx.lineTo(6, -18); cx.lineTo(6, 18); cx.lineTo(24, 6); cx.fill(); } if (bt.cosmic) { cx.fillStyle = '#18ffff'; [[60, -3], [85, 4], [110, -4]].forEach(([x, y]) => A.circ(cx, x, y, 2.4)); } }
  cx.restore();
}

// ================= multiplayer UI =================
function randCode() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
const myColor = () => PCOLORS[Math.abs([...(S.name || 'x')].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 7)) % PCOLORS.length];
$('btnMP').onclick = () => { Sfx.init(); Sfx.click(); $('nameInput').value = S.name || ''; showScreen('mp'); };
$('btnCreate').onclick = () => enterRoom(randCode());
$('btnJoin').onclick = () => { const c = $('codeInput').value.trim().toUpperCase(); if (c.length >= 3) enterRoom(c); };
let myScore = 0;
async function enterRoom(code) {
  Sfx.click();
  S.name = ($('nameInput').value || S.name || ('Penguin' + Math.floor(Math.random() * 900 + 100))).slice(0, 14); save();
  $('roomCode').textContent = code; $('netStatus').textContent = t('connecting');
  showScreen('lobby'); renderLobby();
  history.replaceState(null, '', location.pathname + '?room=' + code);
  try {
    await net.join(code, { name: S.name, skin: S.skin, color: myColor(), score: myScore });
  } catch (e) { console.error(e); toast(t('relayFail')); }
  renderLobby();
}
$('btnLeave').onclick = async () => { Sfx.click(); await net.leave(); G.race = null; history.replaceState(null, '', location.pathname); showScreen('menu'); };
$('btnCopy').onclick = async () => {
  const link = location.origin + location.pathname + '?room=' + net.code;
  try { await navigator.clipboard.writeText(link); toast(t('linkCopied')); } catch (e) { prompt('Link', link); }
};
$('btnStartRace').onclick = () => {
  Sfx.click();
  const seed = (Math.random() * 1e9) | 0, fair = $('fairChk').checked;
  net.sendEvent({ t: 'start', seed, fair, delay: 3000 });
  startRaceCountdown(seed, fair, 3000);
};
document.querySelectorAll('[data-emo]').forEach(b => b.addEventListener('click', e => {
  e.stopPropagation(); Sfx.pop(); const emo = b.dataset.emo; net.sendEvent({ t: 'emo', e: emo }); toast((S.name || 'You') + ' ' + emo);
}));
for (const b of document.querySelectorAll('#emojiBar button')) b.addEventListener('pointerdown', e => e.stopPropagation());

function renderLobby() {
  const L = $('playerList'); L.innerHTML = '';
  const host = net.isHost();
  const rows = [{ id: net.selfId, name: S.name, color: myColor(), me: true, score: myScore, phase: G.mode }];
  for (const p of net.peers.values()) rows.push({ id: p.id, name: p.name, color: p.color, score: p.score || 0, phase: p.phase });
  const sortedIds = rows.map(r => r.id).filter(Boolean).sort();
  rows.forEach(r => {
    const d = document.createElement('div'); d.className = 'player' + (r.me ? ' me' : '');
    const isHost = sortedIds[0] === r.id;
    d.innerHTML = `<span class="dot" style="background:${r.color}"></span><span class="nm"></span><span class="st">${isHost ? '⭐ ' + t('host') + ' · ' : ''}${r.score} ${t('pts')}</span>`;
    d.querySelector('.nm').textContent = r.name + (r.me ? ' ' + t('you') : '');
    L.appendChild(d);
  });
  $('netStatus').textContent = net.connected ? (net.peers.size ? `${rows.length} ${t('players')}` : t('alone')) : t('connecting');
  $('btnStartRace').classList.toggle('hidden', !host);
  $('fairChk').parentElement.classList.toggle('hidden', !host);
  $('waitHost').classList.toggle('hidden', host);
}
net.on('peers', () => { if (!$('lobby').classList.contains('hidden')) renderLobby(); if (G.race && G.mode === 'results') renderRaceBoard(); });
net.on('join', id => setTimeout(() => { const p = net.peers.get(id); toast((p?.name || 'Player') + ' ' + t('joined')); Sfx.pop(); }, 800));
net.on('leave', (id, p) => { toast((p?.name || 'Player') + ' ' + t('left')); if (G.race) { delete G.race.fin[id]; checkRaceDone(); } });
net.on('event', (d, from) => {
  const p = net.peers.get(from);
  if (d.t === 'start') startRaceCountdown(d.seed, d.fair, d.delay || 3000);
  if (d.t === 'fin' && G.race) { G.race.fin[from] = d.d; if (p) { p.dist = d.d; p.phase = 'done'; } checkRaceDone(); if (G.mode === 'results') renderRaceBoard(); }
  if (d.t === 'emo') { if (p) { p.emo = d.e; p.emoT = 2.5; } toast((p?.name || '?') + ' ' + d.e); }
});

let cdTimer = null;
function startRaceCountdown(seed, fair, delay) {
  if (G.race && G.race.seed === seed) return;
  G.race = { seed, fair, fin: {}, done: false, startAt: performance.now() + delay };
  for (const p of net.peers.values()) { p.dist = 0; p.x = null; p.phase = 'ready'; }
  showScreen(null); newRun(seed, { fair }); hideBanner();
  G.phase = 'countdown';
  const el = $('countdown'); el.classList.remove('hidden');
  clearInterval(cdTimer);
  const tick = () => {
    const left = G.race.startAt - performance.now();
    if (left <= 0) { el.textContent = 'GO!'; Sfx.go(); G.phase = 'aim'; setBanner(t('aim')); clearInterval(cdTimer); setTimeout(() => el.classList.add('hidden'), 600); return; }
    const n = Math.ceil(left / 1000); if (el.textContent !== String(n)) { el.textContent = n; Sfx.count(); }
  };
  tick(); cdTimer = setInterval(tick, 100);
}
function checkRaceDone() {
  if (!G.race || G.race.done) return;
  const ids = [net.selfId, ...net.peers.keys()];
  if (ids.every(id => G.race.fin[id] != null)) finalizeRace();
}
function finalizeRace() {
  G.race.done = true;
  const ids = [net.selfId, ...net.peers.keys()].filter(id => G.race.fin[id] != null).sort((a, b) => G.race.fin[b] - G.race.fin[a]);
  const n = ids.length;
  ids.forEach((id, i) => { const pts = n - i; if (id === net.selfId) myScore += pts; else { const p = net.peers.get(id); if (p) p.score = (p.score || 0) + pts; } });
  if (ids[0] === net.selfId && n > 1) Sfx.win();
  net.updateMe({ score: myScore });
  renderRaceBoard();
}
function renderRaceBoard() {
  if (!G.race) return;
  const el = $('raceBoard'); el.innerHTML = '';
  const rows = [{ id: net.selfId, name: S.name, color: myColor() }, ...[...net.peers.values()].map(p => ({ id: p.id, name: p.name, color: p.color }))];
  rows.forEach(r => { r.d = G.race.fin[r.id]; if (r.d == null) { const p = net.peers.get(r.id); r.live = p ? p.dist || 0 : 0; } });
  rows.sort((a, b) => (b.d ?? -1) - (a.d ?? -1));
  rows.forEach((r, i) => {
    const d = document.createElement('div'); d.className = 'rank';
    d.innerHTML = `<span class="pos">${i + 1}</span><span class="dot" style="width:12px;height:12px;border-radius:50%;background:${r.color}"></span><span class="nm"></span><span class="d">${r.d != null ? Math.round(r.d) + ' m' : '✈️ ' + Math.round(r.live) + ' m…'}</span>`;
    d.querySelector('.nm').textContent = r.name + (r.id === net.selfId ? ' ' + t('you') : '');
    el.appendChild(d);
  });
  if (!G.race.done) { const w = document.createElement('p'); w.className = 'hint'; w.textContent = t('waitingOthers'); el.appendChild(w); }
  $('btnAgain').textContent = G.race.done ? (net.isHost() ? t('startRace') : t('room')) : t('room');
  $('btnAgain').onclick = () => {
    Sfx.click();
    if (G.race && G.race.done && net.isHost()) { G.race = null; $('btnStartRace').onclick(); }
    else { showScreen('lobby'); renderLobby(); }
  };
}
// a race waiting forever on a disconnected peer finishes after 60 s
setInterval(() => { if (G.race && !G.race.done && G.race.fin[net.selfId] != null && performance.now() - G.race.startAt > 90000) finalizeRace(); }, 2000);

// ================= main loop =================
let last = performance.now(), acc = 0;
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.mode === 'play' && G.phase !== 'countdown') {
    acc += dt;
    while (acc >= DT) { step(DT); acc -= DT; }
    if (G.phase !== 'aim') G.flightT += dt; else G.flightT = 0;
    updateHUD();
  } else { G.time += dt; acc = 0; }
  updateFx(dt);
  // remote interpolation
  for (const p of net.peers.values()) {
    if (p.x == null) continue;
    p.x = lerp(p.x, p.tx, Math.min(1, dt * 10)); p.y = lerp(p.y, p.ty, Math.min(1, dt * 10));
    if (p.emoT > 0) p.emoT -= dt;
  }
  // net send
  G.sendT += dt;
  if (net.code && G.race && G.pen && G.sendT > 1 / 15) {
    G.sendT = 0; const p = G.pen;
    net.sendState({ x: Math.round(p.x), y: Math.round(p.y), r: +p.rot.toFixed(2), p: G.phase, d: Math.max(0, (p.x - BLOCK_X) / PX_M) });
  }
  updateCam(dt);
  render();
  requestAnimationFrame(frame);
}

// ================= boot =================
applyLang();
updateFlapsUI();
const qs = new URLSearchParams(location.search);
if (qs.get('room')) {
  const code = qs.get('room').toUpperCase().slice(0, 6);
  $('codeInput').value = code; $('nameInput').value = S.name || '';
  showScreen('mp');
}
requestAnimationFrame(frame);
window.__G = G; window.__dbg = { step, launchFor, newRun, gear }; // debug
