// Flat-vector procedural art (all drawn with Canvas 2D, no image files)
// Coordinate convention for world drawing: ground is y=0, UP is negative y.

export const BATS = [
  { id: 'club', name: { fa: 'چماق چوبی', en: 'Wooden Club' }, power: 1.0, price: 0, c1: '#8a4b2a', c2: '#5e2f17', trail: '#b39ddb' },
  { id: 'hockey', name: { fa: 'چوب هاکی', en: 'Hockey Stick' }, power: 1.15, price: 400, c1: '#f2c14e', c2: '#2b2d42', trail: '#7ec8ff' },
  { id: 'pro', name: { fa: 'چوب بیسبال حرفه‌ای', en: 'Pro Baseball Bat' }, power: 1.32, price: 1200, c1: '#e8e0d0', c2: '#c0392b', trail: '#ff8a80' },
  { id: 'fish', name: { fa: 'ماهی یخ‌زده', en: 'Frozen Fish' }, power: 1.5, price: 3000, c1: '#5fb3e8', c2: '#2a6fb0', trail: '#80deea', fish: true },
  { id: 'gold', name: { fa: 'چوب طلایی', en: 'Golden Bat' }, power: 1.72, price: 7000, c1: '#ffd54f', c2: '#e0a800', trail: '#ffe082' },
  { id: 'hammer', name: { fa: 'چکش یخی', en: 'Ice Hammer' }, power: 2.0, price: 16000, c1: '#b3e5fc', c2: '#4fc3f7', trail: '#e1f5fe', hammer: true },
  { id: 'rocket', name: { fa: 'چوب موشکی', en: 'Rocket Bat' }, power: 2.4, price: 36000, c1: '#ff5252', c2: '#37474f', trail: '#ffab40', rocket: true },
  { id: 'cosmic', name: { fa: 'چوب کیهانی', en: 'Cosmic Bat' }, power: 2.9, price: 80000, c1: '#7c4dff', c2: '#18ffff', trail: '#ea80fc', cosmic: true },
];

export const SKINS = [
  { id: 'classic', name: { fa: 'کلاسیک', en: 'Classic' }, body: '#2b2f6b', belly: '#ffffff', price: 0 },
  { id: 'emperor', name: { fa: 'امپراتور', en: 'Emperor' }, body: '#22303f', belly: '#fff8e1', neck: '#ffc107', price: 500 },
  { id: 'santa', name: { fa: 'بابانوئل', en: 'Santa' }, body: '#2b2f6b', belly: '#ffffff', hat: 'santa', price: 800 },
  { id: 'pink', name: { fa: 'صورتی', en: 'Bubblegum' }, body: '#e0569b', belly: '#ffe4f1', price: 1200 },
  { id: 'ninja', name: { fa: 'نینجا', en: 'Ninja' }, body: '#1b1b1f', belly: '#e8e8e8', band: '#e53935', price: 2500 },
  { id: 'pirate', name: { fa: 'دزد دریایی', en: 'Pirate' }, body: '#3d2a5c', belly: '#fff', hat: 'pirate', patch: true, price: 4000 },
  { id: 'astro', name: { fa: 'فضانورد', en: 'Astronaut' }, body: '#eceff1', belly: '#90a4ae', helmet: true, price: 9000 },
  { id: 'gold', name: { fa: 'طلایی', en: 'Golden' }, body: '#d4a017', belly: '#fff3c4', glow: '#ffd54f', price: 20000 },
];

export const BIOMES = [
  { id: 'ice', from: 0, sky: ['#2386ec', '#9fe6ff'], far: '#a8dcff', mid: '#c8ecff', ground: '#ffffff', shade: '#d6ecff', accent: '#5fb3ff' },
  { id: 'autumn', from: 1200, sky: ['#ee7a2c', '#ffcf7a'], far: '#f3a85a', mid: '#f08a92', ground: '#fff7ec', shade: '#f6dcc4', accent: '#e85d5d' },
  { id: 'meadow', from: 3000, sky: ['#34bff2', '#b6eeff'], far: '#7fd770', mid: '#55bd5c', ground: '#ffffff', shade: '#dff3d5', accent: '#6cc24a' },
  { id: 'candy', from: 5500, sky: ['#8b5cf6', '#f9a8d4'], far: '#c79bff', mid: '#f48fc0', ground: '#fff0fa', shade: '#f7d3ea', accent: '#ff6fb5' },
  { id: 'aurora', from: 9000, sky: ['#071038', '#1f3f99'], far: '#243f8a', mid: '#2f5bb8', ground: '#eef4ff', shade: '#c9d8f5', accent: '#5cffc8' },
];

export function biomeAt(m) {
  let b = BIOMES[0];
  for (const x of BIOMES) if (m >= x.from) b = x;
  return b;
}
export function biomeIndex(m) { let i = 0; BIOMES.forEach((b, k) => { if (m >= b.from) i = k; }); return i; }

// ---------- helpers ----------
export function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); ctx.fill(); }
export function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); ctx.fill(); }
export function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function lerpColor(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = ((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t;
  const g = ((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t;
  const bl = (pa & 255) + ((pb & 255) - (pa & 255)) * t;
  return '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl)).toString(16).slice(1);
}
function shade(hex, f) { return lerpColor(hex, f > 0 ? '#ffffff' : '#000000', Math.abs(f)); }

// ---------- penguin ----------
export function drawPenguin(ctx, skin, o = {}) {
  const s = SKINS[skin] || SKINS[0];
  const flap = o.flap || 0, squash = o.squash || 0, blink = o.blink;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.rotate(o.rot || 0);
  ctx.scale((o.scale || 1) * (1 + squash * 0.25), (o.scale || 1) * (1 - squash * 0.25));
  if (s.glow) { ctx.shadowColor = s.glow; ctx.shadowBlur = 18; }
  // feet
  ctx.fillStyle = '#ff9a1f';
  ell(ctx, -7, 23, 8, 4); ell(ctx, 8, 23, 8, 4);
  // back wing
  ctx.fillStyle = shade(s.body, -0.25);
  ctx.save(); ctx.translate(-12, -2); ctx.rotate(-0.4 - flap * 1.1); ell(ctx, 0, 8, 6, 14); ctx.restore();
  // body
  ctx.fillStyle = s.body; ell(ctx, 0, 0, 20, 25);
  ctx.shadowBlur = 0;
  // belly
  ctx.fillStyle = s.belly; ell(ctx, 5, 5, 13.5, 18.5);
  if (s.neck) { ctx.fillStyle = s.neck; ell(ctx, 9, -9, 7, 5, -0.4); }
  // belly shade
  ctx.fillStyle = 'rgba(0,30,80,0.08)'; ell(ctx, 3, 15, 11, 7);
  // front wing
  ctx.fillStyle = shade(s.body, 0.08);
  ctx.save(); ctx.translate(-4, 0); ctx.rotate(0.35 + flap * 1.4); ell(ctx, 0, 9, 6, 15); ctx.restore();
  // face
  if (s.helmet) { ctx.fillStyle = 'rgba(180,230,255,0.45)'; circ(ctx, 4, -10, 17); ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(4, -10, 17, 0, Math.PI * 2); ctx.stroke(); }
  // eyes
  ctx.fillStyle = '#fff'; ell(ctx, 4, -11, 5, 6); ell(ctx, 13, -11, 4.5, 5.5);
  ctx.fillStyle = '#111';
  if (blink) { ctx.fillRect(1, -11, 7, 1.6); ctx.fillRect(10, -11, 6, 1.6); }
  else if (o.dizzy) {
    ctx.strokeStyle = '#111'; ctx.lineWidth = 1.6;
    [[4, -11], [13, -11]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3); ctx.moveTo(x + 3, y - 3); ctx.lineTo(x - 3, y + 3); ctx.stroke(); });
  } else { circ(ctx, 5.5, -10.5, 2.4); circ(ctx, 14, -10.5, 2.2); ctx.fillStyle = '#fff'; circ(ctx, 6.3, -11.5, 0.8); circ(ctx, 14.8, -11.5, 0.8); }
  if (s.patch) { ctx.fillStyle = '#111'; ell(ctx, 13, -11, 5, 5.5); ctx.fillRect(-14, -16, 32, 1.6); }
  // beak
  ctx.fillStyle = '#ff9a1f';
  ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(27, -3); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e07b00'; ctx.beginPath(); ctx.moveTo(14, -3); ctx.lineTo(26, -3); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
  // accessories
  if (s.band) { ctx.fillStyle = s.band; ctx.fillRect(-19, -20, 38, 5); ctx.beginPath(); ctx.moveTo(-18, -18); ctx.lineTo(-30, -24 + flap * 6); ctx.lineTo(-28, -14); ctx.closePath(); ctx.fill(); }
  if (s.hat === 'santa') {
    ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.moveTo(-14, -20); ctx.quadraticCurveTo(0, -42, -22, -40); ctx.lineTo(16, -20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; rrect(ctx, -17, -24, 34, 7, 3.5); ctx.fill(); circ(ctx, -22, -40, 5);
  }
  if (s.hat === 'pirate') {
    ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.moveTo(-22, -20); ctx.quadraticCurveTo(0, -46, 22, -20); ctx.quadraticCurveTo(0, -27, -22, -20); ctx.fill();
    ctx.fillStyle = '#fff'; circ(ctx, 0, -30, 3);
  }
  ctx.restore();
}

// ---------- polar bear batter ----------
export function drawBear(ctx, batIdx, swing, t, hitAng = null) {
  // swing: 0 = wound up, 1 = follow-through
  const bat = BATS[batIdx] || BATS[0];
  const breathe = Math.sin(t * 3) * 1.5;
  ctx.save();
  // shadow
  ctx.fillStyle = 'rgba(40,90,160,0.18)'; ell(ctx, 0, 0, 55, 9);
  // legs
  ctx.fillStyle = '#f4f7fb';
  rrect(ctx, -30, -52, 24, 50, 12); ctx.fill();
  rrect(ctx, 6, -52, 24, 50, 12); ctx.fill();
  ctx.fillStyle = '#dfe7f1'; ell(ctx, -18, -4, 15, 6); ell(ctx, 18, -4, 15, 6);
  // body
  ctx.fillStyle = '#f7f9fc'; ell(ctx, 0, -95 + breathe, 42, 52);
  // vest
  ctx.fillStyle = '#c9302c';
  ctx.beginPath(); ctx.moveTo(-40, -112 + breathe); ctx.quadraticCurveTo(-46, -60, -30, -55); ctx.lineTo(28, -55); ctx.quadraticCurveTo(44, -70, 38, -118 + breathe); ctx.lineTo(10, -132 + breathe); ctx.lineTo(4, -80); ctx.lineTo(-8, -132 + breathe); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a5221f'; ctx.fillRect(-30, -64, 58, 6);
  ctx.fillStyle = '#f3c74a'; circ(ctx, 12, -100, 3); circ(ctx, 12, -86, 3); circ(ctx, 12, -72, 3);
  ctx.fillStyle = '#e9d3b0'; ctx.font = 'bold 18px sans-serif'; ctx.fillText('B', 16, -104);
  // head
  const hx = 6, hy = -158 + breathe;
  ctx.fillStyle = '#f7f9fc'; circ(ctx, hx - 22, hy - 22, 11); circ(ctx, hx + 24, hy - 20, 11);
  ctx.fillStyle = '#e4c9cf'; circ(ctx, hx - 22, hy - 22, 5); circ(ctx, hx + 24, hy - 20, 5);
  ctx.fillStyle = '#f7f9fc'; ell(ctx, hx, hy, 32, 29);
  ctx.fillStyle = '#ffffff'; ell(ctx, hx + 8, hy + 10, 18, 13);
  ctx.fillStyle = '#1d1d24'; ell(ctx, hx + 9, hy + 3, 7, 5);
  ctx.fillStyle = '#c23b3b'; ell(ctx, hx + 9, hy + 18, 7, 4);
  // angry eyes
  ctx.fillStyle = '#1d1d24'; circ(ctx, hx - 6, hy - 8, 3.2); circ(ctx, hx + 20, hy - 8, 3.2);
  ctx.lineWidth = 4; ctx.strokeStyle = '#1d1d24'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - 13, hy - 18); ctx.lineTo(hx - 1, hy - 13); ctx.moveTo(hx + 27, hy - 18); ctx.lineTo(hx + 15, hy - 13); ctx.stroke();
  // bat + arms rotate around shoulder
  const sx = 4, sy = -110 + breathe;
  const a0 = -2.45, a1 = 0.55; // wound-up angle -> follow-through
  let ang;
  if (hitAng == null) { const e = swing < 0.5 ? swing * 2 * swing : 1 - Math.pow(-2 * swing + 2, 2) / 2; ang = a0 + (a1 - a0) * e; }
  else {
    // swing through the penguin: wind-up -> bat pointing at it (contact at 0.5) -> follow-through
    const c = Math.min(hitAng, a1 - 0.2), f = c + 1.1;
    ang = swing < 0.5 ? a0 + (c - a0) * Math.pow(swing / 0.5, 1.6) : c + (f - c) * (1 - Math.pow(1 - (swing - 0.5) / 0.5, 2));
  }
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
  // arms
  ctx.fillStyle = '#eef2f8'; rrect(ctx, -6, -11, 46, 22, 11); ctx.fill();
  ctx.fillStyle = '#f7f9fc'; circ(ctx, 42, 0, 12);
  // bat
  drawBatShape(ctx, bat, 36);
  ctx.restore();
  ctx.restore();
}
function drawBatShape(ctx, bat, x0) {
  ctx.save(); ctx.translate(x0, 0);
  if (bat.fish) {
    ctx.fillStyle = bat.c2; rrect(ctx, 0, -5, 30, 10, 5); ctx.fill();
    ctx.fillStyle = bat.c1; ell(ctx, 70, 0, 45, 17);
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(10, -16); ctx.lineTo(10, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; circ(ctx, 100, -5, 5); ctx.fillStyle = '#111'; circ(ctx, 101, -5, 2.5);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ell(ctx, 66, -7, 30, 5);
  } else if (bat.hammer) {
    ctx.fillStyle = '#6d4c41'; rrect(ctx, 0, -5, 90, 10, 5); ctx.fill();
    ctx.fillStyle = bat.c2; rrect(ctx, 80, -26, 40, 52, 10); ctx.fill();
    ctx.fillStyle = bat.c1; rrect(ctx, 84, -22, 18, 44, 8); ctx.fill();
  } else {
    ctx.fillStyle = bat.c2; rrect(ctx, -2, -5, 30, 10, 5); ctx.fill();
    const g = ctx.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, shade(bat.c1, 0.25)); g.addColorStop(1, bat.c1);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(20, -5); ctx.lineTo(95, -13); ctx.quadraticCurveTo(116, -12, 116, 0); ctx.quadraticCurveTo(116, 12, 95, 13); ctx.lineTo(20, 5); ctx.closePath(); ctx.fill();
    if (bat.rocket) { ctx.fillStyle = '#ffab40'; ctx.beginPath(); ctx.moveTo(20, -6); ctx.lineTo(4, -16); ctx.lineTo(4, 16); ctx.lineTo(20, 6); ctx.fill(); ctx.fillStyle = '#fff'; circ(ctx, 70, 0, 4); }
    if (bat.cosmic) { ctx.fillStyle = '#fff'; [[50, -3], [70, 4], [90, -4], [105, 2]].forEach(([x, y]) => circ(ctx, x, y, 1.8)); }
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(30, -8, 70, 3);
  }
  ctx.restore();
}

// ---------- start area scenery ----------
export function drawIceTower(ctx) {
  ctx.save();
  ctx.globalAlpha = 0.92;
  const g = ctx.createLinearGradient(0, -330, 0, 0); g.addColorStop(0, '#9fe3ff'); g.addColorStop(1, '#3fa9f0');
  ctx.fillStyle = g;
  rrect(ctx, -150, -250, 230, 250, 18); ctx.fill();
  ctx.fillStyle = '#7fd4ff'; rrect(ctx, -200, -330, 330, 90, 45); ctx.fill();
  ctx.fillStyle = '#c4efff'; rrect(ctx, -190, -322, 300, 30, 15); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  rrect(ctx, -130, -230, 26, 220, 13); ctx.fill(); rrect(ctx, -90, -230, 10, 200, 5); ctx.fill();
  ctx.fillStyle = '#5ec2ff'; rrect(ctx, -175, -205, 70, 40, 18); ctx.fill();
  ctx.fillStyle = '#ffffff'; circ(ctx, -120, -335, 22); circ(ctx, -60, -340, 30); circ(ctx, 10, -336, 22); circ(ctx, 70, -332, 16);
  // swirl
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(-35, -120, 40, 0.3, 4.2); ctx.stroke();
  ctx.restore();
}
export function drawIceBlock(ctx, h = 64) {
  ctx.save();
  ctx.fillStyle = '#2b9be8';
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-26, -h + 8); ctx.lineTo(-8, -h); ctx.lineTo(20, -h + 4); ctx.lineTo(34, -h + 18); ctx.lineTo(30, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6fcaff';
  ctx.beginPath(); ctx.moveTo(-26, -h + 8); ctx.lineTo(-8, -h); ctx.lineTo(20, -h + 4); ctx.lineTo(2, -h + 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4ab4f5';
  ctx.beginPath(); ctx.moveTo(-30, -6); ctx.lineTo(-22, -h + 12); ctx.lineTo(0, -h + 20); ctx.lineTo(-6, -4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; ell(ctx, -8, -h + 2, 16, 4);
  ctx.restore();
}
export function drawFanPenguin(ctx, t, skin = 0, cheer = 0) {
  ctx.save();
  const bob = Math.abs(Math.sin(t * 6 + cheer)) * 6;
  ctx.translate(0, -26 - bob);
  // foam fingers
  ctx.fillStyle = '#e53935';
  [[-26, -1], [26, 1]].forEach(([x, d]) => {
    ctx.save(); ctx.translate(x * 0.6, -6); ctx.rotate(d * (0.4 + Math.sin(t * 8) * 0.25));
    rrect(ctx, -9, -28, 18, 24, 6); ctx.fill(); rrect(ctx, -4, -42, 8, 18, 4); ctx.fill();
    ctx.restore();
  });
  ctx.scale(-1, 1);
  drawPenguin(ctx, skin, { scale: 0.85, flap: 0.3 });
  ctx.restore();
}

// ---------- obstacles ----------
export function drawMushroom(ctx, sq = 0, t = 0) {
  ctx.save(); ctx.scale(1 + sq * 0.25, 1 - sq * 0.3);
  ctx.fillStyle = '#f3dcb8'; rrect(ctx, -22, -50, 44, 50, 14); ctx.fill();
  ctx.fillStyle = '#e2c49a'; rrect(ctx, -22, -14, 44, 14, 7); ctx.fill();
  ctx.fillStyle = '#222'; ell(ctx, -8, -30, 3, 4.5); ell(ctx, 8, -30, 3, 4.5);
  ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.ellipse(0, -52, 52, 40, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c62828'; ctx.fillRect(-52, -56, 104, 6);
  ctx.fillStyle = '#fff'; circ(ctx, -24, -70, 8); circ(ctx, 10, -82, 10); circ(ctx, 30, -64, 6); circ(ctx, -4, -62, 5);
  ctx.fillStyle = '#fff'; ell(ctx, -8, -90, 20, 5); // snow cap
  ctx.restore();
}
export function drawSpring(ctx, sq = 0) {
  ctx.save();
  const h = 40 * (1 - sq * 0.6);
  ctx.fillStyle = '#546e7a'; rrect(ctx, -30, -8, 60, 8, 4); ctx.fill();
  ctx.strokeStyle = '#b0bec5'; ctx.lineWidth = 5; ctx.beginPath();
  for (let i = 0; i <= 6; i++) { const y = -8 - (h * i) / 6; ctx.lineTo(i % 2 ? 18 : -18, y); }
  ctx.stroke();
  ctx.fillStyle = '#ff7043'; rrect(ctx, -34, -h - 18, 68, 12, 6); ctx.fill();
  ctx.fillStyle = '#ffab91'; rrect(ctx, -30, -h - 17, 60, 4, 2); ctx.fill();
  ctx.restore();
}
export function drawMoose(ctx, t, kick = 0) {
  ctx.save();
  const k = Math.sin(Math.min(1, kick) * Math.PI);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ell(ctx, 0, 0, 70, 8);
  // legs
  ctx.fillStyle = '#7a2032';
  const leg = (x, a) => { ctx.save(); ctx.translate(x, -70); ctx.rotate(a); rrect(ctx, -6, 0, 12, 70, 6); ctx.fill(); ctx.fillStyle = '#5a1424'; ell(ctx, 0, 70, 9, 5); ctx.fillStyle = '#7a2032'; ctx.restore(); };
  leg(-45, 0.05 + k * 1.2); leg(-30, -0.05); leg(30, 0.08); leg(45, -0.05);
  // body
  ctx.fillStyle = '#8e2a3c'; ell(ctx, 0, -95, 72, 40);
  ctx.fillStyle = '#a33a4c'; for (let i = 0; i < 9; i++) ell(ctx, -50 + i * 12, -112 + (i % 2) * 6, 3, 8, 0.3);
  ctx.fillStyle = '#6d1a2b'; ell(ctx, -60, -100, 12, 14);
  // neck + head
  ctx.fillStyle = '#8e2a3c';
  ctx.beginPath(); ctx.moveTo(40, -120); ctx.quadraticCurveTo(90, -110, 95, -60); ctx.lineTo(70, -55); ctx.quadraticCurveTo(60, -85, 30, -80); ctx.fill();
  ell(ctx, 95, -48, 30, 22, 0.5);
  ctx.fillStyle = '#b0475a'; ell(ctx, 112, -34, 16, 12, 0.5);
  ctx.fillStyle = '#ff7aa0'; ell(ctx, 104, -22, 6, 12, -0.3);
  // antlers
  ctx.fillStyle = '#7b6cd9';
  ctx.save(); ctx.translate(82, -66); ctx.rotate(-0.4);
  rrect(ctx, -6, -40, 12, 40, 6); ctx.fill(); rrect(ctx, -6, -44, 40, 12, 6); ctx.fill();
  rrect(ctx, 12, -60, 10, 22, 5); ctx.fill(); rrect(ctx, 26, -56, 10, 18, 5); ctx.fill();
  ctx.restore();
  // googly eyes
  ctx.fillStyle = '#fff'; circ(ctx, 92, -60, 9); circ(ctx, 106, -54, 8);
  ctx.fillStyle = '#111'; circ(ctx, 94 + Math.sin(t * 5) * 2, -58, 3.5); circ(ctx, 107 + Math.sin(t * 5) * 2, -52, 3.2);
  ctx.restore();
}
export function drawSnowdrift(ctx) {
  ctx.save();
  ctx.fillStyle = '#c8e3fb'; circ(ctx, -30, -14, 26); circ(ctx, 16, -22, 32); circ(ctx, 50, -10, 20);
  ctx.fillStyle = '#ffffff'; circ(ctx, -32, -18, 24); circ(ctx, 14, -26, 30); circ(ctx, 48, -14, 18);
  ctx.fillStyle = '#5d4037'; ctx.fillRect(-4, -70, 5, 22); ctx.fillRect(-14, -66, 12, 3);
  ctx.restore();
}
export function drawRamp(ctx, len, h, color = '#4fb6f5') {
  ctx.save();
  ctx.fillStyle = shade(color, -0.2);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, -h); ctx.lineTo(len, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, -h); ctx.lineTo(len, -h + 10); ctx.lineTo(8, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, -h); ctx.lineTo(len, -h + 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(color, -0.35); ctx.fillRect(len - 8, -h, 8, h);
  ctx.restore();
}
export function drawBalloon(ctx, t, color = '#ff5252') {
  ctx.save(); ctx.translate(0, Math.sin(t * 2) * 6);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(8, 50, 0, 70); ctx.stroke();
  ctx.fillStyle = color; ell(ctx, 0, 0, 22, 27);
  ctx.beginPath(); ctx.moveTo(-5, 26); ctx.lineTo(5, 26); ctx.lineTo(0, 20); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ell(ctx, -8, -10, 5, 9, -0.4);
  ctx.restore();
}
export function drawRocketPickup(ctx, t) {
  ctx.save(); ctx.translate(0, Math.sin(t * 3) * 5); ctx.rotate(-0.6);
  ctx.shadowColor = '#ffab40'; ctx.shadowBlur = 20;
  ctx.fillStyle = '#eceff1'; rrect(ctx, -18, -9, 36, 18, 9); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.moveTo(18, -9); ctx.quadraticCurveTo(34, 0, 18, 9); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(-24, -18); ctx.lineTo(-8, -8); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-14, 8); ctx.lineTo(-24, 18); ctx.lineTo(-8, 8); ctx.fill();
  ctx.fillStyle = '#4fc3f7'; circ(ctx, 4, 0, 4.5);
  ctx.fillStyle = '#ffab40'; ctx.beginPath(); ctx.moveTo(-18, -5); ctx.lineTo(-30 - Math.random() * 8, 0); ctx.lineTo(-18, 5); ctx.fill();
  ctx.restore();
}
export function drawCoin(ctx, t, phase = 0) {
  const w = Math.abs(Math.cos(t * 4 + phase));
  ctx.save(); ctx.scale(0.25 + 0.75 * w, 1);
  ctx.fillStyle = '#e0a000'; circ(ctx, 0, 0, 11);
  ctx.fillStyle = '#ffd54f'; circ(ctx, 0, 0, 8.5);
  ctx.fillStyle = '#e0a000';
  // little fish emblem
  ell(ctx, -1, 0, 4.5, 2.6); ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(6, -3); ctx.lineTo(6, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ell(ctx, -3, -4, 2.5, 1.5, -0.5);
  ctx.restore();
}
export function drawSeal(ctx, t, hit = 0) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ell(ctx, 0, 0, 40, 6);
  ctx.fillStyle = '#7d8fa6'; ctx.beginPath(); ctx.moveTo(-45, -6); ctx.quadraticCurveTo(-10, -10, 10, -40); ctx.quadraticCurveTo(30, -60, 34, -30); ctx.quadraticCurveTo(36, -4, 0, 0); ctx.lineTo(-45, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#93a5bd'; circ(ctx, 26, -44, 16);
  ctx.fillStyle = '#111'; circ(ctx, 30, -48, 2.5); circ(ctx, 38, -42, 3);
  ctx.fillStyle = '#e57373'; circ(ctx, 40, -38, 2);
  // ball on nose
  const by = -70 - Math.abs(Math.sin(t * 4)) * 14 - hit * 30;
  ctx.fillStyle = '#ffeb3b'; circ(ctx, 38, by, 10); ctx.fillStyle = '#2196f3'; ctx.beginPath(); ctx.arc(38, by, 10, 0, Math.PI); ctx.fill();
  ctx.restore();
}
export function drawCannon(ctx, t, fired = 0) {
  ctx.save();
  ctx.fillStyle = '#5d4037'; rrect(ctx, -36, -22, 72, 22, 8); ctx.fill();
  ctx.fillStyle = '#3e2723'; circ(ctx, -20, -4, 12); circ(ctx, 20, -4, 12);
  ctx.save(); ctx.translate(0, -26); ctx.rotate(-0.7 - fired * 0.2);
  ctx.fillStyle = '#37474f'; rrect(ctx, -10, -16, 70, 32, 14); ctx.fill();
  ctx.fillStyle = '#263238'; ell(ctx, 60, 0, 6, 16);
  ctx.fillStyle = '#ffca28'; ctx.fillRect(20, -16, 6, 32);
  ctx.restore();
  ctx.restore();
}

// ---------- background deco (drawn in layer space) ----------
export function drawPine(ctx, s = 1, col = '#3aa66b') {
  ctx.save(); ctx.scale(s, s);
  ctx.fillStyle = '#6d4c41'; ctx.fillRect(-6, -24, 12, 24);
  const layers = [[-96, 30], [-70, 40], [-42, 50]];
  layers.forEach(([y, w]) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, y - 30); ctx.lineTo(w, y + 22); ctx.lineTo(-w, y + 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(0, y - 30); ctx.lineTo(w * 0.62, y + 4); ctx.quadraticCurveTo(w * 0.2, y + 10, 0, y + 2); ctx.quadraticCurveTo(-w * 0.2, y + 10, -w * 0.62, y + 4); ctx.closePath(); ctx.fill();
  });
  ctx.restore();
}
export function drawCrystalTree(ctx, s = 1, col = '#5aa9e6') {
  ctx.save(); ctx.scale(s, s);
  ctx.fillStyle = '#9575cd'; ctx.fillRect(-3, -40, 6, 40);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -120); ctx.lineTo(14, -40); ctx.lineTo(-14, -40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(col, 0.3); ctx.beginPath(); ctx.moveTo(0, -120); ctx.lineTo(0, -40); ctx.lineTo(-14, -40); ctx.closePath(); ctx.fill();
  ctx.restore();
}
export function drawIgloo(ctx, s = 1, col = '#cfeaff') {
  ctx.save(); ctx.scale(s, s);
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 50, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = shade(col, -0.12); ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, 50, Math.PI + i * 0.12, -i * 0.12); ctx.stroke(); }
  ctx.fillStyle = shade(col, -0.25); ctx.beginPath(); ctx.arc(28, 0, 16, Math.PI, 0); ctx.fill();
  ctx.restore();
}
export function drawAutumnTree(ctx, s = 1) {
  ctx.save(); ctx.scale(s, s);
  ctx.fillStyle = '#9b3c87'; rrect(ctx, -12, -220, 24, 220, 10); ctx.fill();
  ctx.save(); ctx.translate(0, -150); ctx.rotate(-0.7); rrect(ctx, -6, -70, 12, 70, 6); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#e8505b'; rrect(ctx, -110, -300, 220, 80, 40); ctx.fill();
  ctx.fillStyle = '#f26b6b'; rrect(ctx, -90, -300, 150, 34, 17); ctx.fill();
  ctx.fillStyle = '#d64553'; rrect(ctx, -140, -200, 90, 40, 20); ctx.fill();
  ctx.fillStyle = '#fff'; rrect(ctx, -60, -306, 120, 12, 6); ctx.fill(); rrect(ctx, -130, -205, 50, 9, 4.5); ctx.fill();
  ctx.restore();
}
export function drawHouse(ctx, s = 1) {
  ctx.save(); ctx.scale(s, s);
  ctx.fillStyle = '#e08a8a'; ctx.fillRect(-40, -50, 80, 50);
  ctx.fillStyle = '#b85c6b'; ctx.beginPath(); ctx.moveTo(-50, -48); ctx.lineTo(0, -86); ctx.lineTo(50, -48); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-50, -48); ctx.lineTo(0, -86); ctx.lineTo(50, -48); ctx.lineTo(44, -44); ctx.lineTo(0, -78); ctx.lineTo(-44, -44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a3e4a'; ctx.fillRect(-10, -28, 20, 28); ctx.fillStyle = '#ffe9a8'; ctx.fillRect(18, -38, 14, 12); ctx.fillRect(-32, -38, 14, 12);
  ctx.restore();
}
export function drawPillar(ctx, s = 1, col = '#5cbf62', face = false) {
  ctx.save(); ctx.scale(s, s);
  ctx.fillStyle = col; rrect(ctx, -45, -260, 90, 260, 45); ctx.fill();
  ctx.strokeStyle = shade(col, -0.15); ctx.lineWidth = 5;
  for (let y = -220; y < -20; y += 34) { ctx.beginPath(); ctx.moveTo(-30, y); ctx.lineTo(0, y + 14); ctx.lineTo(30, y); ctx.stroke(); }
  if (face) { ctx.fillStyle = shade(col, -0.3); ctx.fillRect(-22, -210, 14, 5); ctx.fillRect(8, -210, 14, 5); ctx.fillRect(-14, -188, 28, 5); }
  ctx.restore();
}
export function drawLolli(ctx, s = 1, col = '#ff6fb5') {
  ctx.save(); ctx.scale(s, s);
  ctx.fillStyle = '#fff'; ctx.fillRect(-4, -150, 8, 150);
  ctx.fillStyle = col; circ(ctx, 0, -180, 46);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 9;
  ctx.beginPath(); for (let a = 0; a < 12; a += 0.2) ctx.lineTo(Math.cos(a) * a * 3.6, -180 + Math.sin(a) * a * 3.6); ctx.stroke();
  ctx.restore();
}
export function drawCloud(ctx, s = 1, col = '#ffffff') {
  ctx.save(); ctx.scale(s, s); ctx.fillStyle = col;
  rrect(ctx, -60, -20, 120, 28, 14); ctx.fill(); circ(ctx, -20, -22, 22); circ(ctx, 16, -28, 28);
  ctx.restore();
}

// ---------- hazards (slow you down or end the run) ----------
export function drawOrca(ctx, t, jump = 0) {
  // jump: 0 = waiting under water, >0 = leaping (0..1)
  ctx.save();
  // water hole
  ctx.fillStyle = '#2f7fd6'; ell(ctx, 0, -2, 95, 16);
  ctx.fillStyle = '#58a8f0'; ell(ctx, 0, -5, 82, 11);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ell(ctx, -30 + Math.sin(t * 2) * 8, -6, 18, 3); ell(ctx, 32, -4, 12, 2);
  const up = jump > 0 ? Math.sin(Math.min(1, jump) * Math.PI) * 150 : 10 + Math.sin(t * 2.4) * 6;
  ctx.save(); ctx.beginPath(); ctx.rect(-200, -400, 400, 394); ctx.clip();
  ctx.translate(0, -up); ctx.rotate(jump > 0 ? -0.5 + jump : -0.15);
  ctx.fillStyle = '#1c1f3a'; ell(ctx, 0, 0, 34, 62);
  ctx.beginPath(); ctx.moveTo(-6, -40); ctx.lineTo(-40, -70); ctx.lineTo(-2, -58); ctx.fill(); // fin
  ctx.fillStyle = '#ffffff'; ell(ctx, 10, 18, 20, 36); ell(ctx, -14, -30, 9, 6);
  ctx.fillStyle = '#e8435b'; ctx.beginPath(); ctx.moveTo(4, -56); ctx.lineTo(32, -34); ctx.lineTo(8, -26); ctx.fill();
  ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(8 + i * 6, -50 + i * 6); ctx.lineTo(12 + i * 6, -44 + i * 6); ctx.lineTo(6 + i * 6, -44 + i * 6); ctx.fill(); }
  ctx.fillStyle = '#fff'; circ(ctx, -8, -46, 6); ctx.fillStyle = '#111'; circ(ctx, -6, -46, 3);
  ctx.restore();
  ctx.restore();
}
export function drawIceWall(ctx, h = 150) {
  ctx.save();
  const g = ctx.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, '#bff0ff'); g.addColorStop(1, '#4aa8ee');
  ctx.fillStyle = g; rrect(ctx, -26, -h, 52, h, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; rrect(ctx, -18, -h + 10, 10, h - 20, 5); ctx.fill();
  ctx.fillStyle = '#ffffff'; circ(ctx, -14, -h, 14); circ(ctx, 8, -h - 4, 18); circ(ctx, 24, -h + 2, 10);
  ctx.strokeStyle = 'rgba(30,90,170,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-10, -h * 0.6); ctx.lineTo(6, -h * 0.5); ctx.lineTo(-4, -h * 0.35); ctx.stroke();
  ctx.restore();
}
export function drawStorm(ctx, t) {
  ctx.save();
  ctx.fillStyle = '#5b6a8f'; circ(ctx, -40, 0, 30); circ(ctx, 0, -14, 40); circ(ctx, 42, 0, 30); rrect(ctx, -70, 0, 140, 28, 14); ctx.fill();
  ctx.fillStyle = '#7d8bb0'; circ(ctx, -6, -22, 26); circ(ctx, -40, -6, 18);
  // angry eyes
  ctx.fillStyle = '#fff'; circ(ctx, -14, 4, 7); circ(ctx, 14, 4, 7); ctx.fillStyle = '#111'; circ(ctx, -12, 6, 3.5); circ(ctx, 12, 6, 3.5);
  ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-24, -6); ctx.lineTo(-8, 0); ctx.moveTo(24, -6); ctx.lineTo(8, 0); ctx.stroke();
  // lightning
  if ((t * 2) % 1 < 0.25) { ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.moveTo(-6, 30); ctx.lineTo(10, 30); ctx.lineTo(0, 52); ctx.lineTo(14, 52); ctx.lineTo(-10, 86); ctx.lineTo(-2, 60); ctx.lineTo(-14, 60); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
export function drawSlush(ctx, len = 260) {
  ctx.save();
  ctx.fillStyle = '#8fb7d6'; ell(ctx, len / 2, -2, len / 2, 10);
  ctx.fillStyle = '#a9cbe4'; ell(ctx, len / 2, -4, len / 2 - 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 5; i++) ell(ctx, 30 + i * (len - 60) / 4, -5, 10, 2);
  ctx.fillStyle = '#5d4037'; ctx.fillRect(len - 20, -48, 4, 46); ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.moveTo(len - 16, -48); ctx.lineTo(len + 10, -40); ctx.lineTo(len - 16, -32); ctx.fill();
  ctx.restore();
}
