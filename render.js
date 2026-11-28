/* render.js - Eighth Ember (Ato I): Clean 3D Dark-Fantasy High-DPI Renderer, Fullscreen Responsive HUD, Splash Zoom-Out, StS2-style Menu & Modals. */

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let bctx = ctx;

const GFX_STORAGE_KEY = 'eighth_ember_gfx_v1';
const RES_SCALES = { low: 0.65, med: 0.85, high: 1.0, native: 2.0 };
let GFX = { resScale: 'high', fpsCap: 0, showFps: false, shadows: 'fast' };
try {
  const rawGfx = localStorage.getItem(GFX_STORAGE_KEY);
  if (rawGfx) {
    const parsedGfx = JSON.parse(rawGfx);
    if (parsedGfx && typeof parsedGfx === 'object') {
      if (RES_SCALES[parsedGfx.resScale]) GFX.resScale = parsedGfx.resScale;
      if ([0, 30, 60, 120].includes(Number(parsedGfx.fpsCap))) GFX.fpsCap = Number(parsedGfx.fpsCap);
      if (typeof parsedGfx.showFps === 'boolean') GFX.showFps = parsedGfx.showFps;
      if (parsedGfx.shadows === 'fast' || parsedGfx.shadows === 'full') GFX.shadows = parsedGfx.shadows;
    }
  }
} catch (e) {}
function saveGfx() {
  try { localStorage.setItem(GFX_STORAGE_KEY, JSON.stringify(GFX)); } catch (e) {}
}
function getEffectiveDpr() {
  const hwDpr = Math.min(window.devicePixelRatio || 1, 2);
  if (GFX.resScale === 'native') return hwDpr;
  return RES_SCALES[GFX.resScale] || 1.0;
}

let W = 960, H = 540, dpr = 1;
let L = {}, K = {}, tt = 0, shake = 0, shakeDir = [0, 0], flash = 0, flashCol = '#FFE9B0';
let bossHit = 0, sweep = 0, pAnim = 'idle', pT = 0;
let parts = [], floats = [], fx = [], btns = [], sliders = [];
let hoverXY = [-999, -999], menuHover = -1, wardTipT = 0, settingsTab = 'audio', sanctuaryTab = 'upgrades';

// Offscreen performance caches
let bgCache = null, bgCacheKey = '';
let arenaCache = null, arenaCacheKey = '';
let frameCache = null, frameCacheKey = '';
const cellSprites = new Map();

function makeOffscreen(pw, ph) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(pw));
  c.height = Math.max(1, Math.round(ph));
  return c;
}

function invalidateCaches() {
  bgCacheKey = '';
  arenaCacheKey = '';
  frameCacheKey = '';
  cellSprites.clear();
}

// ---------- Hybrid High-Res PNG Sprite Loader (with seamless vector fallback) ----------
const SPRITES = {};
let spriteFlashCanvas = null;
(function initHybridSprites() {
  const defs = {
    player: 'player.png',
    boss1: 'boss1.png',
    boss2: 'boss2.png',
    boss3: 'boss3.png'
  };
  for (const key in defs) {
    const file = defs[key];
    const entry = { img: null, loaded: false, failed: false, w: 0, h: 0 };
    SPRITES[key] = entry;
    if (typeof Image === 'undefined') {
      entry.failed = true;
      continue;
    }
    const paths = ['../sprites/' + file, '/sprites/' + file, 'sprites/' + file, 'public/sprites/' + file];
    let pIdx = 0;
    const img = new Image();
    img.onload = () => {
      entry.img = img;
      entry.loaded = true;
      entry.w = img.naturalWidth || img.width || 128;
      entry.h = img.naturalHeight || img.height || 128;
    };
    img.onerror = () => {
      pIdx++;
      if (pIdx < paths.length) {
        img.src = paths[pIdx];
      } else {
        entry.failed = true;
      }
    };
    img.src = paths[0];
  }
})();

function drawSpriteHybrid(sp, x, y, targetH, opts) {
  if (!sp || !sp.loaded || !sp.img || !sp.w || !sp.h) return false;
  const o = opts || {};
  const breath = Math.sin(tt * (o.breathFreq || 2.3));
  const scaleY = 1 + breath * 0.022;
  const scaleX = 1 - breath * 0.011;
  const drawH = targetH;
  const drawW = targetH * (sp.w / sp.h);
  const offX = o.offX || 0;
  const offY = o.offY || 0;
  const rot = o.rot || 0;

  bctx.save();
  bctx.translate(x + offX, y + offY + breath * 1.4);

  // Dynamic foot illumination pool & ground shadow
  if (o.footGlowCol) {
    const fg = bctx.createRadialGradient(0, drawH * 0.42, 2, 0, drawH * 0.42, drawW * 0.68);
    fg.addColorStop(0, o.footGlowCol);
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    bctx.fillStyle = fg;
    bctx.beginPath();
    bctx.ellipse(0, drawH * 0.42, drawW * 0.68, drawH * 0.16, 0, 0, 7);
    bctx.fill();
  }
  bctx.fillStyle = 'rgba(0,0,0,0.52)';
  bctx.beginPath();
  bctx.ellipse(0, drawH * 0.42, drawW * 0.36, Math.max(4, drawH * 0.08), 0, 0, 7);
  bctx.fill();

  bctx.rotate(rot);
  bctx.scale((o.flipX ? -1 : 1) * scaleX, scaleY);

  if (o.rimGlow > 0) {
    bctx.save();
    bctx.shadowColor = o.rimCol || '#7FE8FF';
    bctx.shadowBlur = 16 * o.rimGlow;
    bctx.drawImage(sp.img, -drawW / 2, -drawH / 2, drawW, drawH);
    bctx.restore();
  } else {
    bctx.drawImage(sp.img, -drawW / 2, -drawH / 2, drawW, drawH);
  }

  // White impact flash overlay on hurt
  if (o.hurtFlash > 0.02 && typeof document !== 'undefined') {
    const fw = Math.max(16, Math.round(drawW));
    const fh = Math.max(16, Math.round(drawH));
    if (!spriteFlashCanvas || spriteFlashCanvas.width !== fw || spriteFlashCanvas.height !== fh) {
      spriteFlashCanvas = makeOffscreen(fw, fh);
    }
    const fc = spriteFlashCanvas.getContext('2d');
    if (fc) {
      fc.clearRect(0, 0, fw, fh);
      fc.globalCompositeOperation = 'source-over';
      fc.drawImage(sp.img, 0, 0, fw, fh);
      fc.globalCompositeOperation = 'source-in';
      fc.fillStyle = '#FFFFFF';
      fc.fillRect(0, 0, fw, fh);
      fc.globalCompositeOperation = 'source-over';
      bctx.save();
      bctx.globalAlpha = Math.min(0.85, o.hurtFlash);
      bctx.drawImage(spriteFlashCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
      bctx.restore();
    }
  }
  bctx.restore();
  return true;
}

const SANS = '"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const SERIF = '"Cinzel","Palatino Linotype","Book Antiqua",Palatino,Georgia,serif';
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

function refreshThemeTokens() {
  K = {
    bg: css('--bg') || '#120F14',
    ink: css('--ink') || '#FFF4DE',
    muted: css('--muted') || '#A9A0AE',
    gold: css('--gold') || '#FFD84A',
    shade: css('--ward') || '#3AC8FF',
    gloom: css('--gloom') || '#0B090E',
    bad: css('--bad') || '#FF3D55',
    line: css('--line') || '#3E3648'
  };
}

function resize() {
  const vw = Math.max(320, window.innerWidth || cv.clientWidth || 960);
  const vh = Math.max(240, window.innerHeight || cv.clientHeight || 540);
  dpr = getEffectiveDpr();

  W = vw;
  H = vh;
  cv.width = Math.round(vw * dpr);
  cv.height = Math.round(vh * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  refreshThemeTokens();
  invalidateCaches();
  computeLayout();
}

function computeLayout() {
  const S = Math.max(0.86, Math.min(1.42, Math.min(W / 430, H / 720)));
  L.S = S;
  L.U = S;
  L.wide = W >= H * 1.15 && W >= 560;
  L.showSidebars = W > 1024;

  // Responsive Central Column (keeps 8x8 board spacious; Desktop >1024px reserves flanking sidebars)
  const colW = L.showSidebars
    ? Math.round(Math.min(580, W - 456, Math.max(390, H * 0.70)))
    : Math.round(Math.min(W - 8, Math.max(340, Math.min(620, H * 0.74))));
  const colX = Math.round((W - colW) / 2);
  L.col = { x: colX, w: colW };

  if (L.showSidebars) {
    const sideW = Math.max(196, colX - 18);
    L.leftSide = { x: 10, y: 8, w: sideW, h: H - 16 };
    L.rightSide = { x: colX + colW + 8, y: 8, w: sideW, h: H - 16 };
  } else {
    L.leftSide = null;
    L.rightSide = null;
  }

  // Zero-Gap Vertical Layout: compute Middle Grid + Tray, then expand Top & Bottom panels flush to edges
  const minTopH = Math.round(Math.max(112, Math.min(148, H * 0.168)));
  const minBotH = Math.round(Math.max(122, Math.min(172, H * 0.195)));
  const hintH = Math.round(16 * S);
  const gapGT = Math.round(8 * S);

  const availMid = Math.max(180, H - minTopH - minBotH - 10);
  const cs = Math.max(18, Math.floor(Math.min((colW - 14) / 8, (availMid - gapGT - hintH) / 10.15)));
  const gridW = cs * 8;
  const tc = Math.max(10, Math.min(Math.floor(cs * 0.52), Math.floor((availMid - gridW - gapGT - hintH - Math.round(8 * S)) / 4.2)));
  const th = Math.round(tc * 4.15 + Math.round(10 * S));
  const totalMid = gridW + gapGT + th + hintH;

  const extraH = Math.max(0, H - minTopH - minBotH - totalMid - 10);
  const topY = 0;
  const topH = Math.round(minTopH + extraH * 0.46);
  const gy = topH + 6;
  const gx = Math.round(colX + (colW - gridW) / 2);
  const tw = Math.min(colW, Math.max(gridW + Math.round(12 * S), tc * 15 + Math.round(20 * S)));
  const tx = Math.round(colX + (colW - tw) / 2);
  const ty = gy + gridW + gapGT;

  const botY = Math.min(H - minBotH, ty + th + hintH + 2);
  const botH = Math.max(minBotH, H - botY);

  L.topHud = { x: colX, y: topY, w: colW, h: topH };
  L.botHud = { x: colX, y: botY, w: colW, h: botH };
  L.arena = L.topHud;

  L.cs = cs;
  L.gx = gx;
  L.gy = gy;
  L.tc = tc;
  L.tx = tx;
  L.ty = ty;
  L.tw = tw;
  L.th = th;

  // Enemy centered vertically in Top Banner; Hero positioned with room below for Armor button
  L.foeScale = Math.max(0.62, Math.min(1.12, topH / 108));
  L.foeX = Math.round(colX + topH * 0.46);
  L.foeY = Math.round(topY + topH * 0.54);

  L.playerScale = Math.max(0.64, Math.min(1.06, (botH - 26 * S) / 94));
  L.playerX = Math.round(colX + Math.max(46 * S, botH * 0.36));
  L.playerY = Math.round(botY + botH * 0.40);

  // Central Duel Focus for Rhythmic Parry Ring
  L.ringTarget = Math.round(Math.max(25, Math.min(40, cs * 0.74)));
  L.parryX = Math.round(colX + colW / 2);
  L.parryY = Math.round(gy + gridW * 0.54);
  L.parryZone = { x: colX, y: topH, w: colW, h: H - topH };

  L.wardZone = { x: 0, y: 0, w: 0, h: 0 };
  L.armorBtn = { x: 0, y: 0, w: 72, h: 24 };
  L.menuBtn = { x: 0, y: 0, w: 68, h: 26 };
  L.settingsBtn = { x: 0, y: 0, w: 80, h: 26 };
}

addEventListener('resize', resize);
resize();

// ---------- Drawing Primitives ----------
function rr(x, y, w, h, r, c) {
  const g = c || bctx;
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
}

function T(s, x, y, size, col, weight, align, serif, ls) {
  bctx.font = (weight || 600) + ' ' + Math.round(size * 10) / 10 + 'px ' + (serif ? SERIF : SANS);
  bctx.fillStyle = col;
  bctx.textAlign = align || 'center';
  if ('letterSpacing' in bctx) bctx.letterSpacing = (ls || 0) + 'px';
  bctx.fillText(String(s), x, y);
  if ('letterSpacing' in bctx) bctx.letterSpacing = '0px';
}

function para(s, x, y, maxW, lh, size, col, align) {
  bctx.font = '400 ' + Math.round(size * 10) / 10 + 'px ' + SANS;
  const words = String(s).split(' ');
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + ' ' + words[i] : words[i];
    if (bctx.measureText(test).width > maxW && line) {
      T(line, x, y, size, col, 400, align || 'center', false);
      y += lh;
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) {
    T(line, x, y, size, col, 400, align || 'center', false);
    y += lh;
  }
  return y;
}

function inBox(px, py, b) {
  return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
}

function btn(label, x, y, w, h, fn, sz, opts) {
  const o = opts || {};
  const box = { x, y, w, h, fn, disabled: !!o.disabled };
  btns.push(box);
  const hov = !o.disabled && inBox(hoverXY[0], hoverXY[1], box);
  const S = L.S || 1;
  const rad = o.radius != null ? o.radius : Math.round(6 * S);

  if (!o.disabled) {
    if (GFX.shadows === 'full') {
      bctx.save();
      bctx.shadowColor = hov ? 'rgba(255,205,90,0.22)' : 'rgba(0,0,0,0.45)';
      bctx.shadowBlur = hov ? 12 : 6;
      bctx.shadowOffsetY = 2;
    } else {
      bctx.fillStyle = hov ? 'rgba(255,205,90,0.12)' : 'rgba(0,0,0,0.34)';
      rr(x - (hov ? 1 : 0), y + 2, w + (hov ? 2 : 0), h, rad);
      bctx.fill();
    }
  }
  const g = bctx.createLinearGradient(x, y, x, y + h);
  if (o.disabled) {
    g.addColorStop(0, 'rgba(30,26,38,0.72)');
    g.addColorStop(1, 'rgba(15,12,20,0.85)');
  } else if (o.danger) {
    g.addColorStop(0, hov ? 'rgba(146,42,56,0.96)' : 'rgba(104,26,38,0.92)');
    g.addColorStop(1, 'rgba(42,11,18,0.96)');
  } else {
    g.addColorStop(0, hov ? 'rgba(78,62,88,0.96)' : 'rgba(48,40,58,0.92)');
    g.addColorStop(1, 'rgba(18,14,24,0.96)');
  }
  bctx.fillStyle = g;
  rr(x, y, w, h, rad);
  bctx.fill();
  if (!o.disabled && GFX.shadows === 'full') bctx.restore();

  // Subtle top highlight for clean 3D bevel
  if (!o.disabled) {
    bctx.strokeStyle = 'rgba(255,255,255,0.12)';
    bctx.lineWidth = 1;
    rr(x + 1, y + 1, w - 2, h - 2, Math.max(2, rad - 1));
    bctx.stroke();
  }

  bctx.strokeStyle = o.disabled ? '#2E2836' : (o.accent || (hov ? '#FFE57F' : K.gold));
  bctx.lineWidth = hov ? 1.6 : 1.1;
  rr(x, y, w, h, rad);
  bctx.stroke();

  const fontSz = sz || Math.round(11 * S);
  T(label, x + w / 2, y + h / 2 + fontSz * 0.35, fontSz, o.disabled ? K.muted : (o.textCol || K.ink), 700, 'center', !!o.serif, o.ls || 0.5);
  return box;
}

// Ornate Gothic Bronze & Engraved Stone Button (for Top-Right Menu/Settings & Hero Armor)
function ornateBtn(label, x, y, w, h, fn, sz, iconKind) {
  const box = { x, y, w, h, fn, disabled: false };
  btns.push(box);
  const hov = inBox(hoverXY[0], hoverXY[1], box);
  const S = L.S || 1;
  const rad = Math.round(5 * S);

  // Subtle ambient hover glow
  if (hov) {
    bctx.fillStyle = 'rgba(255,204,92,0.16)';
    rr(x - 2, y - 2, w + 4, h + 4, rad + 2);
    bctx.fill();
  }

  // Stone gradient body
  const bgG = bctx.createLinearGradient(x, y, x, y + h);
  bgG.addColorStop(0, hov ? 'rgba(66,54,72,0.96)' : 'rgba(38,32,44,0.94)');
  bgG.addColorStop(0.55, hov ? 'rgba(42,34,48,0.96)' : 'rgba(22,18,28,0.96)');
  bgG.addColorStop(1, 'rgba(13,10,18,0.98)');
  bctx.fillStyle = bgG;
  rr(x, y, w, h, rad);
  bctx.fill();

  // Outer engraved bronze border + inner stone hairline bevel
  bctx.strokeStyle = hov ? '#FFE48C' : '#9E8254';
  bctx.lineWidth = hov ? 1.7 : 1.3;
  rr(x, y, w, h, rad);
  bctx.stroke();

  bctx.strokeStyle = hov ? 'rgba(255,228,140,0.34)' : 'rgba(170,158,182,0.22)';
  bctx.lineWidth = 0.9;
  rr(x + 2, y + 2, w - 4, h - 4, Math.max(2, rad - 2));
  bctx.stroke();

  // Corner bronze studs
  bctx.fillStyle = hov ? '#FFE48C' : '#B8965E';
  [[x + 4, y + 4], [x + w - 4, y + 4], [x + 4, y + h - 4], [x + w - 4, y + h - 4]].forEach(([cx, cy]) => {
    bctx.beginPath();
    bctx.arc(cx, cy, 1.15, 0, 7);
    bctx.fill();
  });

  // Crisp icon + serif label
  const fz = sz || Math.round(11 * S);
  const icSz = Math.round(fz * 0.92);
  const padX = Math.round(8 * S);
  let textX = x + w / 2;
  let align = 'center';

  if (iconKind) {
    const ix = label ? (x + padX + icSz * 0.5) : (x + w / 2);
    const iy = y + h / 2;
    bctx.save();
    bctx.strokeStyle = hov ? '#FFE48C' : '#DFC896';
    bctx.fillStyle = hov ? '#FFE48C' : '#DFC896';
    bctx.lineWidth = 1.5;
    bctx.lineCap = 'round';
    if (iconKind === 'menu') {
      const hw = icSz * 0.48;
      for (let r = -1; r <= 1; r++) {
        bctx.beginPath();
        bctx.moveTo(ix - hw, iy + r * icSz * 0.34);
        bctx.lineTo(ix + hw, iy + r * icSz * 0.34);
        bctx.stroke();
      }
    } else if (iconKind === 'gear') {
      const r0 = icSz * 0.36;
      bctx.beginPath();
      bctx.arc(ix, iy, r0 * 0.65, 0, 7);
      bctx.stroke();
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4;
        bctx.beginPath();
        bctx.moveTo(ix + Math.cos(ang) * r0 * 0.72, iy + Math.sin(ang) * r0 * 0.72);
        bctx.lineTo(ix + Math.cos(ang) * r0 * 1.18, iy + Math.sin(ang) * r0 * 1.18);
        bctx.stroke();
      }
    } else if (iconKind === 'armor') {
      bctx.beginPath();
      bctx.moveTo(ix, iy - icSz * 0.48);
      bctx.lineTo(ix + icSz * 0.42, iy - icSz * 0.24);
      bctx.lineTo(ix + icSz * 0.32, iy + icSz * 0.24);
      bctx.lineTo(ix, iy + icSz * 0.48);
      bctx.lineTo(ix - icSz * 0.32, iy + icSz * 0.24);
      bctx.lineTo(ix - icSz * 0.42, iy - icSz * 0.24);
      bctx.closePath();
      bctx.stroke();
    }
    bctx.restore();
    if (label) {
      textX = x + padX + icSz + (w - padX - icSz) / 2;
    }
  }

  if (label) {
    T(label, textX, y + h / 2 + fz * 0.35, fz, hov ? '#FFF6DC' : '#EFE2C4', 700, align, true, 0.5);
  }
  return box;
}

// Stylized Gothic Blood / Ember Vitality Bar
function drawGothicHpBar(x, y, w, h, cur, max, enr, fontPx) {
  const ratio = Math.max(0, Math.min(1, max > 0 ? cur / max : 0));
  const rad = Math.max(3, Math.round(h * 0.22));

  // Outer stone/bronze bezel
  bctx.fillStyle = '#120C14';
  rr(x, y, w, h, rad);
  bctx.fill();

  bctx.fillStyle = '#1E1622';
  rr(x + 2, y + 2, w - 4, h - 4, Math.max(2, rad - 1));
  bctx.fill();

  if (ratio > 0) {
    const fw = Math.max(6, (w - 4) * ratio);
    bctx.save();
    rr(x + 2, y + 2, w - 4, h - 4, Math.max(2, rad - 1));
    bctx.clip();

    const hg = bctx.createLinearGradient(x, y, x, y + h);
    if (enr) {
      hg.addColorStop(0, '#FF9E5A');
      hg.addColorStop(0.45, '#E2441E');
      hg.addColorStop(1, '#7A160B');
    } else {
      hg.addColorStop(0, '#FF687A');
      hg.addColorStop(0.35, '#C81E34');
      hg.addColorStop(1, '#580B18');
    }
    bctx.fillStyle = hg;
    bctx.fillRect(x + 2, y + 2, fw, h - 4);

    // Subtle blood sheen + ember leading edge
    bctx.fillStyle = 'rgba(255,220,224,0.22)';
    bctx.fillRect(x + 2, y + 2, fw, Math.max(2, h * 0.26));
    bctx.fillStyle = enr ? '#FFE49E' : '#FFAD8A';
    bctx.fillRect(x + 2 + fw - 2, y + 2, 2.5, h - 4);
    bctx.restore();
  }

  // Ornate bronze frame & end notches
  bctx.strokeStyle = enr ? '#FF8A4A' : '#8A7350';
  bctx.lineWidth = 1.25;
  rr(x, y, w, h, rad);
  bctx.stroke();

  bctx.fillStyle = '#C8A054';
  bctx.fillRect(x - 1, y + 2, 2.5, h - 4);
  bctx.fillRect(x + w - 1.5, y + 2, 2.5, h - 4);

  const label = Math.max(0, Math.ceil(cur)) + ' / ' + max;
  const fz = fontPx || Math.round(h * 0.62);
  T(label, x + w / 2 + 1, y + h / 2 + fz * 0.36 + 1, fz, 'rgba(0,0,0,0.85)', 700, 'center', false);
  T(label, x + w / 2, y + h / 2 + fz * 0.36, fz, '#FFF7E8', 700, 'center', false);
}

// Bilingual EN | PT Segmented Language Switcher
function drawLangToggle(x, y, w, h) {
  const S = L.S || 1;
  const cur = getLang();
  const half = Math.floor((w - 4) / 2);

  bctx.fillStyle = 'rgba(18,14,24,0.92)';
  rr(x, y, w, h, 5);
  bctx.fill();
  bctx.strokeStyle = '#6B5A42';
  bctx.lineWidth = 1.1;
  bctx.stroke();

  const opts = [
    { id: 'en', label: 'EN', bx: x + 2 },
    { id: 'pt', label: 'PT', bx: x + 2 + half }
  ];
  opts.forEach(o => {
    const active = cur === o.id;
    const box = { x: o.bx, y: y + 2, w: half, h: h - 4, fn: () => { setLang(o.id); invalidateCaches(); } };
    btns.push(box);
    const hov = inBox(hoverXY[0], hoverXY[1], box);
    if (active || hov) {
      bctx.fillStyle = active ? 'rgba(200,160,84,0.34)' : 'rgba(255,255,255,0.08)';
      rr(box.x, box.y, box.w, box.h, 3.5);
      bctx.fill();
    }
    if (active) {
      bctx.strokeStyle = K.gold;
      bctx.lineWidth = 1;
      rr(box.x, box.y, box.w, box.h, 3.5);
      bctx.stroke();
    }
    const fz = Math.round(10.5 * S);
    T(o.label, box.x + box.w / 2, box.y + box.h / 2 + fz * 0.36, fz, active ? K.gold : K.muted, 700, 'center', false);
  });
}

function shieldIcon(x, y, s, active, shattered) {
  bctx.save();
  bctx.translate(x, y);
  bctx.beginPath();
  bctx.moveTo(0, -s * 0.62);
  bctx.lineTo(s * 0.54, -s * 0.35);
  bctx.lineTo(s * 0.44, s * 0.24);
  bctx.lineTo(0, s * 0.64);
  bctx.lineTo(-s * 0.44, s * 0.24);
  bctx.lineTo(-s * 0.54, -s * 0.35);
  bctx.closePath();
  if (active) {
    const sg = bctx.createLinearGradient(0, -s * 0.6, 0, s * 0.6);
    sg.addColorStop(0, '#8CE6FF');
    sg.addColorStop(1, '#1A8CFF');
    bctx.fillStyle = sg;
    if (GFX.shadows === 'full') {
      bctx.shadowColor = 'rgba(58,200,255,0.55)';
      bctx.shadowBlur = 8;
    }
  } else {
    bctx.fillStyle = 'rgba(58,50,70,0.48)';
  }
  bctx.fill();
  bctx.shadowBlur = 0;
  bctx.strokeStyle = active ? '#D5F6FF' : '#4E445C';
  bctx.lineWidth = 1.2;
  bctx.stroke();
  if (active) {
    bctx.fillStyle = 'rgba(255,255,255,0.45)';
    bctx.beginPath();
    bctx.moveTo(0, -s * 0.46);
    bctx.lineTo(-s * 0.32, -s * 0.24);
    bctx.lineTo(-s * 0.24, s * 0.16);
    bctx.lineTo(0, s * 0.38);
    bctx.closePath();
    bctx.fill();
  } else if (shattered) {
    bctx.strokeStyle = '#6A5B78';
    bctx.beginPath();
    bctx.moveTo(-s * 0.2, -s * 0.25);
    bctx.lineTo(s * 0.18, s * 0.22);
    bctx.stroke();
  }
  bctx.restore();
}

function heartIcon(x, y, s, fill) {
  bctx.save();
  bctx.translate(x, y);
  const pathHeart = () => {
    bctx.beginPath();
    bctx.moveTo(0, s * 0.48);
    bctx.bezierCurveTo(-s * 0.65, s * 0.08, -s * 0.64, -s * 0.45, -s * 0.28, -s * 0.48);
    bctx.bezierCurveTo(-s * 0.10, -s * 0.50, 0, -s * 0.30, 0, -s * 0.24);
    bctx.bezierCurveTo(0, -s * 0.30, s * 0.10, -s * 0.50, s * 0.28, -s * 0.48);
    bctx.bezierCurveTo(s * 0.64, -s * 0.45, s * 0.65, s * 0.08, 0, s * 0.48);
    bctx.closePath();
  };
  // Dark carved stone socket
  pathHeart();
  bctx.fillStyle = 'rgba(32,24,36,0.92)';
  bctx.fill();

  const f = Math.max(0, Math.min(1, fill));
  if (f > 0.02) {
    bctx.save();
    pathHeart();
    bctx.clip();
    const hg = bctx.createLinearGradient(0, -s * 0.5, 0, s * 0.5);
    hg.addColorStop(0, '#FF6B7D');
    hg.addColorStop(0.55, '#E22944');
    hg.addColorStop(1, '#8C1026');
    bctx.fillStyle = hg;
    bctx.fillRect(-s * 0.7, -s * 0.55, s * 1.4 * f, s * 1.1);
    // Crystalline top-left facet highlight
    bctx.fillStyle = 'rgba(255,220,226,0.42)';
    bctx.beginPath();
    bctx.ellipse(-s * 0.24, -s * 0.24, s * 0.14, s * 0.08, -0.5, 0, 7);
    bctx.fill();
    bctx.restore();
  }
  pathHeart();
  bctx.strokeStyle = f > 0.05 ? 'rgba(255,150,165,0.65)' : 'rgba(90,78,102,0.6)';
  bctx.lineWidth = 1;
  bctx.stroke();
  bctx.restore();
}

function diamondIcon(x, y, s, active) {
  bctx.save();
  bctx.translate(x, y);
  bctx.beginPath();
  bctx.moveTo(0, -s * 0.58);
  bctx.lineTo(s * 0.48, 0);
  bctx.lineTo(0, s * 0.58);
  bctx.lineTo(-s * 0.48, 0);
  bctx.closePath();
  if (active) {
    const dg = bctx.createLinearGradient(-s * 0.3, -s * 0.5, s * 0.3, s * 0.5);
    dg.addColorStop(0, '#BFF4FF');
    dg.addColorStop(0.45, '#3AC8FF');
    dg.addColorStop(1, '#0F5CD6');
    bctx.fillStyle = dg;
    bctx.fill();
    bctx.fillStyle = 'rgba(255,255,255,0.48)';
    bctx.beginPath();
    bctx.moveTo(0, -s * 0.44);
    bctx.lineTo(0, 0);
    bctx.lineTo(-s * 0.34, 0);
    bctx.closePath();
    bctx.fill();
    bctx.strokeStyle = '#D8F8FF';
    bctx.lineWidth = 1.15;
    bctx.beginPath();
    bctx.moveTo(0, -s * 0.58);
    bctx.lineTo(s * 0.48, 0);
    bctx.lineTo(0, s * 0.58);
    bctx.lineTo(-s * 0.48, 0);
    bctx.closePath();
    bctx.stroke();
  } else {
    bctx.fillStyle = 'rgba(38,32,48,0.72)';
    bctx.fill();
    bctx.strokeStyle = '#534962';
    bctx.lineWidth = 1;
    bctx.stroke();
  }
  bctx.restore();
}

// ---------- Particles & Effects ----------
function burst(x, y, n, col, sp, up) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283;
    const s = (0.3 + Math.random()) * sp;
    parts.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - (up ? sp * 0.55 : sp * 0.15),
      life: 0.42 + Math.random() * 0.55,
      col,
      size: 1.8 + Math.random() * 2.6,
      g: up ? -40 : 280
    });
  }
}

function sparks(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283;
    const s = 140 + Math.random() * 260;
    parts.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.24 + Math.random() * 0.28,
      col: Math.random() < 0.5 ? '#FFF6C8' : '#FFD84A',
      size: 2,
      g: 380,
      ln: 1
    });
  }
}

function wave(x, y, col) {
  fx.push({ x, y, r: 6, life: 0.42, max: 0.42, col });
}

function say(s, x, y, col, size, life) {
  const sc = L.S || 1;
  floats.push({ x, y, txt: s, life: life || 1.15, max: life || 1.15, col, size: (size || 12) * Math.min(1.45, Math.max(1, sc * 0.95)) });
}

// ---------- Clean 3D Atmospheric Backgrounds & Zone Palettes ----------
const TW = [], RU = [], ash = [], CLOUDS = [];
for (let i = 0; i < 10; i++) TW.push({ x: i / 9, w: 0.04 + Math.random() * 0.045, h: 0.15 + Math.random() * 0.22, sp: Math.random() });
for (let i = 0; i < 5; i++) RU.push({ x: i * 0.22 + Math.random() * 0.04, w: 0.18, h: 0.08 + Math.random() * 0.12 });
for (let i = 0; i < 60; i++) ash.push({ x: Math.random(), y: Math.random(), v: 0.015 + Math.random() * 0.04, ph: Math.random() * 6, s: 1.2 + Math.random() * 1.8, o: Math.random() < 0.35 });
for (let i = 0; i < 7; i++) CLOUDS.push({ x: i * 0.18, y: 0.10 + (i % 3) * 0.09, r: 0.14 + (i % 2) * 0.07, sp: 0.006 + i * 0.002 });

const ZK = ['s0', 's1', 's2', 'mn', 'mg', 'tw', 'ru', 'gr', 'fog', 'a1', 'a2', 'win', 'flr', 'flrL'];
const ZONE_FADE = 2.6;
const zc = (r, g, b, a) => [r, g, b, a == null ? 1 : a];

const ZONES = [
  { n: 'Ruínas Exteriores', tc: '#F0D8A8', s0: zc(16,19,34), s1: zc(48,34,44), s2: zc(14,11,18), mn: zc(255,212,130,0.88), mg: zc(245,168,64,0.34), tw: zc(24,21,32), ru: zc(15,13,21), gr: zc(10,9,14), fog: zc(160,128,118,0.14), a1: zc(205,190,175), a2: zc(255,172,72), win: zc(255,196,98,0.62), flr: zc(34,30,40), flrL: zc(96,82,102) },
  { n: 'Catedral Afogada', tc: '#7FD8FF', s0: zc(7,18,40), s1: zc(14,40,74), s2: zc(5,11,24), mn: zc(186,232,255,0.85), mg: zc(70,192,250,0.34), tw: zc(11,26,48), ru: zc(7,18,34), gr: zc(4,10,20), fog: zc(75,155,218,0.15), a1: zc(125,210,255), a2: zc(210,242,255), win: zc(110,232,255,0.68), flr: zc(16,32,52), flrL: zc(58,116,162) },
  { n: 'Forja de Cinzas',   tc: '#FFB060', s0: zc(36,10,12), s1: zc(66,22,16), s2: zc(16,5,7), mn: zc(255,132,48,0.90), mg: zc(255,90,32,0.38), tw: zc(32,11,12), ru: zc(20,7,8), gr: zc(12,4,5), fog: zc(215,88,40,0.16), a1: zc(255,148,65), a2: zc(255,222,105), win: zc(255,168,58,0.72), flr: zc(38,17,15), flrL: zc(128,54,34) }
];

let PAL = {}, palFrom = null, palTo = ZONES[0], palT = 1, curZone = 0;
function zoneSet(i, instant) {
  const idx = ((i % ZONES.length) + ZONES.length) % ZONES.length;
  curZone = idx;
  const to = ZONES[idx];
  palTo = to;
  if (instant || !PAL.s0) {
    for (const k of ZK) PAL[k] = to[k].slice();
    palFrom = null;
    palT = 1;
  } else {
    palFrom = {};
    for (const k of ZK) palFrom[k] = PAL[k].slice();
    palT = 0;
  }
}
function palUpdate(dt) {
  if (palT >= 1 || !palFrom) return;
  palT = Math.min(1, palT + dt / ZONE_FADE);
  const e = palT * palT * (3 - 2 * palT);
  for (const k of ZK) PAL[k] = palFrom[k].map((v, j) => v + (palTo[k][j] - v) * e);
}
const rgba = (c, a) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? c[3] : a) + ')';
zoneSet(0, true);

// Draw gothic pointed lancet arch helper
function pointedArchPath(cx, baseY, halfW, archH) {
  bctx.beginPath();
  bctx.moveTo(cx - halfW, baseY);
  bctx.lineTo(cx - halfW, baseY - archH * 0.52);
  bctx.quadraticCurveTo(cx - halfW * 0.85, baseY - archH * 0.88, cx, baseY - archH);
  bctx.quadraticCurveTo(cx + halfW * 0.85, baseY - archH * 0.88, cx + halfW, baseY - archH * 0.52);
  bctx.lineTo(cx + halfW, baseY);
  bctx.closePath();
}

function buildBgCache() {
  const P = PAL;
  const horY = H * 0.68;
  const bridgeY = H * 0.78;
  if (!bgCache || bgCache.width !== Math.round(W * dpr) || bgCache.height !== Math.round(H * dpr)) {
    bgCache = makeOffscreen(W * dpr, H * dpr);
  }
  const c = bgCache.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const prev = bctx;
  bctx = c;
  try {
    // Dramatic twilight / nocturnal / cinder gradient sky
    const sky = bctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, rgba(P.s0));
    sky.addColorStop(0.54, rgba(P.s1));
    sky.addColorStop(0.84, rgba(P.s2));
    sky.addColorStop(1, rgba(P.gr));
    bctx.fillStyle = sky;
    bctx.fillRect(0, 0, W, H);

    // Stage-specific colossal celestial / mythic backdrop (Elden Ring & Dark Souls vibes)
    const fx = W * 0.68, fy = curZone === 0 ? H * 0.36 : H * 0.21;
    const haloR = Math.max(180, H * 0.44);
    const mg = bctx.createRadialGradient(fx, fy, 6, fx, fy, haloR);
    mg.addColorStop(0, rgba(P.mg, 0.65));
    mg.addColorStop(0.45, rgba(P.mg, 0.18));
    mg.addColorStop(1, rgba(P.mg, 0));
    bctx.fillStyle = mg;
    bctx.fillRect(0, 0, W, H);

    if (curZone === 0) {
      bctx.save();
      const tx = W * 0.66, ty = horY + 12;
      const treeH = H * 0.56;
      const tg = bctx.createLinearGradient(tx, ty - treeH, tx, ty);
      tg.addColorStop(0, 'rgba(255,236,162,0.52)');
      tg.addColorStop(0.5, 'rgba(245,176,66,0.34)');
      tg.addColorStop(1, 'rgba(180,104,34,0.12)');
      bctx.fillStyle = tg;
      bctx.strokeStyle = 'rgba(255,222,135,0.44)';

      bctx.beginPath();
      bctx.moveTo(tx - 16, ty);
      bctx.quadraticCurveTo(tx - 6, ty - treeH * 0.45, tx - 8, ty - treeH * 0.72);
      bctx.lineTo(tx + 9, ty - treeH * 0.72);
      bctx.quadraticCurveTo(tx + 7, ty - treeH * 0.45, tx + 20, ty);
      bctx.closePath();
      bctx.fill();

      const branches = [[-0.24, -0.88, -0.08], [-0.14, -0.98, -0.02], [0.02, -1.03, 0.04], [0.16, -0.96, 0.10], [0.26, -0.84, 0.16]];
      bctx.lineCap = 'round';
      for (let i = 0; i < branches.length; i++) {
        const [bx, by2, ctrl] = branches[i];
        bctx.lineWidth = Math.max(2, 5 - i * 0.4);
        bctx.beginPath();
        bctx.moveTo(tx, ty - treeH * 0.66);
        bctx.quadraticCurveTo(tx + treeH * ctrl, ty + treeH * (by2 + 0.14), tx + treeH * bx, ty + treeH * by2);
        bctx.stroke();
      }
      const cg = bctx.createRadialGradient(tx, ty - treeH * 0.85, 8, tx, ty - treeH * 0.82, treeH * 0.46);
      cg.addColorStop(0, 'rgba(255,228,142,0.28)');
      cg.addColorStop(0.6, 'rgba(235,165,68,0.10)');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      bctx.fillStyle = cg;
      bctx.beginPath();
      bctx.arc(tx, ty - treeH * 0.84, treeH * 0.46, 0, 7);
      bctx.fill();

      bctx.strokeStyle = 'rgba(255,214,120,0.17)';
      bctx.lineWidth = 1.4;
      const rr1 = Math.max(24, H * 0.075);
      bctx.beginPath(); bctx.arc(tx - rr1 * 0.45, H * 0.18, rr1, 0, 7); bctx.stroke();
      bctx.beginPath(); bctx.arc(tx + rr1 * 0.45, H * 0.18, rr1, 0, 7); bctx.stroke();
      bctx.beginPath(); bctx.arc(tx, H * 0.24, rr1 * 0.82, 0, 7); bctx.stroke();
      bctx.restore();
    } else if (curZone === 1) {
      const mr = Math.max(24, H * 0.078);
      bctx.save();
      const mHalo = bctx.createRadialGradient(fx, fy, mr * 0.7, fx, fy, mr * 2.1);
      mHalo.addColorStop(0, 'rgba(120,218,255,0.40)');
      mHalo.addColorStop(1, 'rgba(120,218,255,0)');
      bctx.fillStyle = mHalo;
      bctx.beginPath(); bctx.arc(fx, fy, mr * 2.1, 0, 7); bctx.fill();
      bctx.fillStyle = rgba(P.mn);
      bctx.beginPath(); bctx.arc(fx, fy, mr, 0, 7); bctx.fill();
      bctx.strokeStyle = 'rgba(150,228,255,0.26)';
      bctx.lineWidth = 1.2;
      bctx.beginPath(); bctx.arc(fx, fy, mr * 1.45, 0, 7); bctx.stroke();
      bctx.restore();
    } else {
      const mr = Math.max(26, H * 0.088);
      bctx.save();
      const eHalo = bctx.createRadialGradient(fx, fy, mr * 0.65, fx, fy, mr * 2.2);
      eHalo.addColorStop(0, 'rgba(255,110,36,0.58)');
      eHalo.addColorStop(1, 'rgba(255,110,36,0)');
      bctx.fillStyle = eHalo;
      bctx.beginPath(); bctx.arc(fx, fy, mr * 2.2, 0, 7); bctx.fill();
      bctx.strokeStyle = '#FF9C3A';
      bctx.lineWidth = Math.max(3, mr * 0.13);
      bctx.beginPath(); bctx.arc(fx, fy, mr, 0, 7); bctx.stroke();
      bctx.fillStyle = '#0D0507';
      bctx.beginPath(); bctx.arc(fx, fy, mr * 0.90, 0, 7); bctx.fill();
      bctx.fillStyle = 'rgba(255,112,38,0.45)';
      bctx.beginPath();
      bctx.moveTo(fx - mr * 0.25, fy + mr * 0.82);
      bctx.quadraticCurveTo(fx, fy + mr * 2.1, fx + mr * 0.22, fy + mr * 0.82);
      bctx.fill();
      bctx.restore();
    }

    // Distant jagged medieval mountain ridges
    bctx.fillStyle = rgba(P.tw, 0.72);
    bctx.beginPath();
    bctx.moveTo(0, horY);
    const peaks = [0, 0.10, 0.18, 0.27, 0.36, 0.48, 0.58, 0.70, 0.82, 0.91, 1.0];
    const peakH = [0.06, 0.16, 0.10, 0.20, 0.11, 0.17, 0.09, 0.19, 0.12, 0.18, 0.08];
    for (let i = 0; i < peaks.length; i++) {
      bctx.lineTo(peaks[i] * W, horY - peakH[i] * H);
    }
    bctx.lineTo(W, horY);
    bctx.closePath();
    bctx.fill();

    // Midground Medieval Architecture: Cathedral spires & lancets
    bctx.fillStyle = rgba(P.tw);
    for (let i = 0; i < TW.length; i++) {
      const t = TW[i];
      const x = t.x * W;
      const w = t.w * W;
      const h = t.h * H;
      bctx.fillRect(x, horY - h, w, h);
      bctx.beginPath();
      bctx.moveTo(x - w * 0.12, horY - h);
      bctx.lineTo(x + w * 0.5, horY - h - w * 1.45);
      bctx.lineTo(x + w * 1.12, horY - h);
      bctx.closePath();
      bctx.fill();
      bctx.fillRect(x - w * 0.06, horY - h - w * 0.28, w * 0.14, w * 0.28);
      bctx.fillRect(x + w * 0.92, horY - h - w * 0.28, w * 0.14, w * 0.28);

      if (t.sp > 0.45) {
        bctx.fillStyle = rgba(P.win);
        pointedArchPath(x + w * 0.5, horY - h * 0.45, Math.max(2, w * 0.13), Math.max(8, h * 0.18));
        bctx.fill();
        bctx.fillStyle = rgba(P.tw);
      }
    }

    // Grand ruined medieval stone aqueduct / gothic bridge arches spanning the mid-distance
    const archSpan = Math.max(58, W * 0.085);
    bctx.fillStyle = rgba(P.ru);
    for (let ax = -archSpan * 0.5; ax < W + archSpan; ax += archSpan) {
      const pierW = archSpan * 0.24;
      const archH = H * 0.14;
      bctx.fillRect(ax, bridgeY - archH, pierW, archH + 12);
      bctx.beginPath();
      bctx.moveTo(ax, bridgeY - archH);
      bctx.lineTo(ax + archSpan, bridgeY - archH);
      bctx.lineTo(ax + archSpan, bridgeY - archH * 0.52);
      bctx.quadraticCurveTo(ax + archSpan * 0.5, bridgeY - archH * 0.96, ax + pierW, bridgeY - archH * 0.52);
      bctx.closePath();
      bctx.fill();
      bctx.fillRect(ax + 4, bridgeY - archH - 7, archSpan * 0.28, 7);
      bctx.fillRect(ax + archSpan * 0.52, bridgeY - archH - 7, archSpan * 0.28, 7);
    }

    // Ruined Gothic Stone Columns & Volumetric Light Shafts (Scene Atmosphere Upgrade)
    bctx.save();
    const colPositions = [0.09, 0.24, 0.77, 0.91];
    colPositions.forEach((xp, idx) => {
      const cx = W * xp;
      const cw = Math.max(14, W * 0.026);
      const ch = H * (idx % 2 === 0 ? 0.56 : 0.44);
      const topY = bridgeY - ch;
      const cg = bctx.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0);
      cg.addColorStop(0, rgba(P.ru, 0.95));
      cg.addColorStop(0.5, rgba(P.tw, 0.85));
      cg.addColorStop(1, 'rgba(8,6,12,0.95)');
      bctx.fillStyle = cg;
      bctx.beginPath();
      bctx.moveTo(cx - cw * 0.5, bridgeY);
      bctx.lineTo(cx - cw * 0.45, topY + (idx % 2 ? 12 : 0));
      bctx.lineTo(cx, topY + (idx % 2 ? 0 : 14));
      bctx.lineTo(cx + cw * 0.48, topY + 6);
      bctx.lineTo(cx + cw * 0.5, bridgeY);
      bctx.closePath();
      bctx.fill();
      bctx.fillRect(cx - cw * 0.65, bridgeY - 12, cw * 1.3, 12);
    });

    // Subtle volumetric light shafts descending across the sanctuary ruins
    for (let b = 0; b < 3; b++) {
      const bx = W * (0.28 + b * 0.22);
      const lg = bctx.createLinearGradient(bx, 0, bx - W * 0.14, bridgeY);
      lg.addColorStop(0, rgba(P.mg, 0.11));
      lg.addColorStop(0.65, rgba(P.mg, 0.04));
      lg.addColorStop(1, rgba(P.mg, 0));
      bctx.fillStyle = lg;
      bctx.beginPath();
      bctx.moveTo(bx - 18, 0);
      bctx.lineTo(bx + 36, 0);
      bctx.lineTo(bx - W * 0.12 + 70, bridgeY);
      bctx.lineTo(bx - W * 0.12 - 30, bridgeY);
      bctx.closePath();
      bctx.fill();
    }
    bctx.restore();

    // Monumental Fallen Knight Stone Statue Silhouette on horizon ridge
    const stX = W * 0.52, stY = bridgeY - H * 0.14;
    bctx.fillStyle = rgba(P.ru);
    bctx.fillRect(stX - 10, stY - 36, 20, 36);
    bctx.beginPath();
    bctx.moveTo(stX - 14, stY - 22);
    bctx.lineTo(stX - 4, stY - 46);
    bctx.lineTo(stX + 6, stY - 46);
    bctx.lineTo(stX + 14, stY - 18);
    bctx.closePath();
    bctx.fill();
    bctx.fillRect(stX + 12, stY - 52, 3, 52);
    bctx.fillRect(stX + 6, stY - 42, 15, 3);

    // Dark foreground abyss / caldera ground
    bctx.fillStyle = rgba(P.gr);
    bctx.fillRect(0, bridgeY, W, H - bridgeY);
    if (curZone === 2) {
      bctx.strokeStyle = 'rgba(255,105,32,0.42)';
      bctx.lineWidth = 1.6;
      for (let idx = 0; idx < 4; idx++) {
        const cx = W * (0.12 + idx * 0.24);
        bctx.beginPath();
        bctx.moveTo(cx, bridgeY + 10);
        bctx.lineTo(cx + 28, bridgeY + 34);
        bctx.lineTo(cx + 12, bridgeY + 68);
        bctx.stroke();
      }
    }
  } finally {
    bctx = prev;
  }
}

function bg(enr) {
  const P = PAL;
  const key = W + 'x' + H + '@' + dpr + '_z' + curZone + (palT < 1 ? '_t' + Math.round(palT * 24) : '');
  if (bgCacheKey !== key) {
    bgCacheKey = key;
    buildBgCache();
  }
  bctx.drawImage(bgCache, 0, 0, W, H);

  const px = Math.sin(tt * 0.14) * 6;
  const bridgeY = H * 0.78;
  const fx = W * 0.68;

  // Stage 2 rotating astrolabe outer arc + shimmering water reflections
  if (curZone === 1) {
    const mr = Math.max(24, H * 0.078);
    bctx.strokeStyle = 'rgba(150,228,255,0.26)';
    bctx.lineWidth = 1.2;
    bctx.beginPath();
    bctx.arc(fx, H * 0.21, mr * 1.85, tt * 0.12, tt * 0.12 + 4.4);
    bctx.stroke();

    for (let r = 0; r < 8; r++) {
      const ry = bridgeY + 8 + r * ((H - bridgeY) / 9);
      bctx.fillStyle = 'rgba(110,210,255,' + Math.max(0.03, 0.16 - r * 0.016) + ')';
      rr(fx - 44 + Math.sin(tt * 2 + r) * 6, ry, 88 - r * 6, 2, 1);
      bctx.fill();
    }
  } else if (curZone === 2) {
    // Floating shattered sky ruins in Stage 3
    bctx.fillStyle = rgba(P.ru);
    for (let i = 0; i < 6; i++) {
      const rx = (0.14 + i * 0.15) * W + px * 0.45;
      const ry = (0.16 + (i % 3) * 0.11) * H + Math.sin(tt * 0.9 + i * 1.7) * 7;
      const rw = 16 + (i % 3) * 11, rh = 24 + (i % 2) * 18;
      bctx.fillRect(rx, ry, rw, rh);
      bctx.fillStyle = 'rgba(255,120,40,0.45)';
      bctx.fillRect(rx + 2, ry + rh - 3, rw - 4, 2);
      bctx.fillStyle = rgba(P.ru);
    }
  }

  // Tattered medieval war banners fluttering in the wind
  for (let i = 0; i < 3; i++) {
    const bx = W * (0.22 + i * 0.31);
    const by = bridgeY - H * 0.14;
    const sway = Math.sin(tt * 2.8 + i * 1.9) * 5;
    bctx.fillStyle = rgba(P.ru);
    bctx.fillRect(bx - 1, by - 30, 2.5, 30);
    bctx.fillStyle = curZone === 1 ? 'rgba(42,102,158,0.65)' : 'rgba(128,32,38,0.72)';
    bctx.beginPath();
    bctx.moveTo(bx + 1, by - 28);
    bctx.quadraticCurveTo(bx + 9 + sway * 0.5, by - 20, bx + 12 + sway, by - 6);
    bctx.lineTo(bx + 4 + sway * 0.6, by - 12);
    bctx.lineTo(bx + 1, by - 5);
    bctx.closePath();
    bctx.fill();
  }

  // Lightweight drifting mist ribbons
  bctx.fillStyle = rgba(P.fog, 0.25);
  for (let i = 0; i < 3; i++) {
    const x = ((tt * (14 + i * 7) + i * 260) % (W + 400)) - 200;
    const y = H * (0.50 + 0.11 * i) + Math.sin(tt * 0.35 + i * 2) * 10;
    bctx.beginPath();
    bctx.ellipse(x, y, Math.max(120, W * 0.14), 24 + i * 8, 0, 0, 7);
    bctx.fill();
  }

  // Smooth drifting embers & ash motes
  for (let i = 0; i < ash.length; i++) {
    const m = ash[i];
    bctx.globalAlpha = 0.34 + 0.36 * Math.sin(tt * 2.2 + m.ph);
    bctx.fillStyle = m.o ? rgba(P.a2, 1) : rgba(P.a1, 1);
    bctx.fillRect(m.x * W - m.s * 0.5, m.y * H - m.s * 0.5, m.s * 1.5, m.s * 1.5);
  }
  bctx.globalAlpha = 1;

  if (enr) {
    bctx.fillStyle = 'rgba(255,36,20,' + (0.06 + 0.04 * Math.sin(tt * 6)) + ')';
    bctx.fillRect(0, 0, W, H);
  }
}

// ---------- Panoramic Clean 3D Gothic Spire Scene ----------
function drawMenuPanorama(zoom, focusX, focusY) {
  bctx.save();
  if (zoom > 1.001) {
    bctx.translate(W / 2, H / 2);
    bctx.scale(zoom, zoom);
    bctx.translate(-focusX, -focusY);
  }

  // Stormy slate-grey & fire-lit sky
  const sky = bctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0C1018');
  sky.addColorStop(0.45, '#1D2332');
  sky.addColorStop(0.74, '#3B272A');
  sky.addColorStop(1, '#120F14');
  bctx.fillStyle = sky;
  bctx.fillRect(-W, -H, W * 3, H * 3);

  // Volumetric storm clouds lit in ember orange from underneath
  for (let i = 0; i < CLOUDS.length; i++) {
    const c = CLOUDS[i];
    const cx = (((c.x + tt * c.sp) % 1.3) - 0.15) * W;
    const cy = c.y * H;
    const rx = c.r * W;
    const cg = bctx.createRadialGradient(cx, cy + rx * 0.22, 6, cx, cy, rx);
    cg.addColorStop(0, 'rgba(255,118,42,0.22)');
    cg.addColorStop(0.5, 'rgba(54,60,78,0.42)');
    cg.addColorStop(1, 'rgba(18,20,28,0)');
    bctx.fillStyle = cg;
    bctx.fillRect(cx - rx, cy - rx * 0.6, rx * 2, rx * 1.2);
  }

  // Colossal ruined gothic tower / cathedral on the right (clean 3D faceted shading)
  const tx = W * 0.74;
  const baseY = H * 0.80;
  const tw = Math.max(110, W * 0.17);
  const th = H * 0.68;
  const topY = baseY - th;

  const tg = bctx.createRadialGradient(tx, topY + th * 0.22, 8, tx, topY + th * 0.22, tw * 2.0);
  tg.addColorStop(0, 'rgba(255,126,38,0.36)');
  tg.addColorStop(0.55, 'rgba(255,80,25,0.10)');
  tg.addColorStop(1, 'rgba(0,0,0,0)');
  bctx.fillStyle = tg;
  bctx.fillRect(tx - tw * 2.2, topY - 100, tw * 4.4, th + 150);

  // Smooth 3D stone tower cylinder/prism gradient
  const towG = bctx.createLinearGradient(tx - tw / 2, 0, tx + tw / 2, 0);
  towG.addColorStop(0, '#2B2C3D');
  towG.addColorStop(0.38, '#1B1B27');
  towG.addColorStop(1, '#0E0E15');
  bctx.fillStyle = towG;
  bctx.fillRect(tx - tw / 2, topY + th * 0.08, tw, th * 0.92);

  // Flying buttresses & cathedral wings
  bctx.fillStyle = '#141520';
  bctx.beginPath();
  bctx.moveTo(tx - tw * 0.9, baseY);
  bctx.lineTo(tx - tw * 0.85, baseY - th * 0.44);
  bctx.lineTo(tx - tw * 0.48, baseY - th * 0.52);
  bctx.lineTo(tx - tw * 0.48, baseY);
  bctx.closePath();
  bctx.fill();

  bctx.beginPath();
  bctx.moveTo(tx + tw * 0.48, baseY);
  bctx.lineTo(tx + tw * 0.48, baseY - th * 0.42);
  bctx.lineTo(tx + tw * 0.82, baseY - th * 0.34);
  bctx.lineTo(tx + tw * 0.86, baseY);
  bctx.closePath();
  bctx.fill();

  // Jagged ruined spire
  const spG = bctx.createLinearGradient(tx - tw * 0.45, topY, tx + tw * 0.45, topY);
  spG.addColorStop(0, '#28293A');
  spG.addColorStop(1, '#101018');
  bctx.fillStyle = spG;
  bctx.beginPath();
  bctx.moveTo(tx - tw * 0.46, topY + th * 0.08);
  bctx.lineTo(tx - tw * 0.08, topY - th * 0.10);
  bctx.lineTo(tx + tw * 0.14, topY - th * 0.03);
  bctx.lineTo(tx + tw * 0.46, topY + th * 0.08);
  bctx.closePath();
  bctx.fill();

  // Glowing incandescent lancet windows (fast radial glow when shadows=fast)
  const flicker = 0.80 + 0.20 * Math.sin(tt * 5.2);
  const wins = [
    [tx - tw * 0.18, topY + th * 0.18, tw * 0.10, th * 0.11],
    [tx + tw * 0.08, topY + th * 0.18, tw * 0.10, th * 0.11],
    [tx - tw * 0.06, topY + th * 0.36, tw * 0.12, th * 0.13],
    [tx - tw * 0.24, topY + th * 0.56, tw * 0.09, th * 0.09],
    [tx + tw * 0.15, topY + th * 0.56, tw * 0.09, th * 0.09]
  ];
  for (let i = 0; i < wins.length; i++) {
    const [wx, wy, ww, wh] = wins[i];
    if (GFX.shadows === 'full') {
      bctx.save();
      bctx.shadowColor = 'rgba(255,140,40,' + (0.65 * flicker) + ')';
      bctx.shadowBlur = 14;
      bctx.fillStyle = '#FFB84A';
      rr(wx, wy, ww, wh, ww * 0.45);
      bctx.fill();
      bctx.restore();
    } else {
      bctx.fillStyle = 'rgba(255,140,40,' + (0.28 * flicker) + ')';
      rr(wx - 4, wy - 4, ww + 8, wh + 8, ww * 0.65);
      bctx.fill();
      bctx.fillStyle = '#FFB84A';
      rr(wx, wy, ww, wh, ww * 0.45);
      bctx.fill();
    }
    bctx.fillStyle = '#FFF3C4';
    rr(wx + ww * 0.22, wy + wh * 0.12, ww * 0.56, wh * 0.72, ww * 0.28);
    bctx.fill();
  }

  // Lower gothic battlements silhouette
  bctx.fillStyle = '#0D0E14';
  bctx.fillRect(0, baseY - 14, W, H - baseY + 14);
  const merlonW = Math.max(18, W * 0.022);
  for (let x = 0; x < W; x += merlonW * 1.8) {
    bctx.fillRect(x, baseY - 26, merlonW, 14);
  }

  // Dark reflective water at the bottom
  const waterY = H * 0.83;
  const wg = bctx.createLinearGradient(0, waterY, 0, H);
  wg.addColorStop(0, '#090B12');
  wg.addColorStop(1, '#120F14');
  bctx.fillStyle = wg;
  bctx.fillRect(0, waterY, W, H - waterY);

  for (let i = 0; i < 14; i++) {
    const ry = waterY + 5 + i * ((H - waterY) / 15);
    const rw = Math.max(12, tw * 0.65 - i * 3 + Math.sin(tt * 3 + i) * 8);
    bctx.fillStyle = 'rgba(255,130,45,' + Math.max(0.04, 0.24 - i * 0.015) + ')';
    rr(tx - rw / 2 + Math.sin(tt * 2.5 + i) * 4, ry, rw, 2, 1);
    bctx.fill();
  }

  // Rolling mist over dark water
  for (let i = 0; i < 3; i++) {
    const mx = ((tt * (16 + i * 6) + i * 280) % (W + 400)) - 200;
    const rad = Math.max(150, W * 0.18);
    const mf = bctx.createRadialGradient(mx, waterY, 6, mx, waterY, rad);
    mf.addColorStop(0, 'rgba(140,154,182,0.16)');
    mf.addColorStop(1, 'rgba(140,154,182,0)');
    bctx.fillStyle = mf;
    bctx.fillRect(mx - rad, waterY - 40, rad * 2, 80);
  }

  // Smooth floating embers
  for (const m of ash) {
    bctx.globalAlpha = 0.38 + 0.4 * Math.sin(tt * 2.5 + m.ph);
    bctx.fillStyle = m.o ? '#FF9A2A' : '#B8C2D6';
    bctx.beginPath();
    bctx.arc(m.x * W, m.y * H, m.s, 0, 7);
    bctx.fill();
  }
  bctx.globalAlpha = 1;
  bctx.restore();
}

// ---------- Eighth Ember Octagonal Seal Emblem ----------
function drawEmblemEE(cx, cy, r, glow) {
  bctx.save();
  bctx.translate(cx, cy);

  const g = bctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.2);
  g.addColorStop(0, 'rgba(255,138,40,' + (0.36 * glow) + ')');
  g.addColorStop(0.55, 'rgba(58,200,255,' + (0.16 * glow) + ')');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  bctx.fillStyle = g;
  bctx.beginPath();
  bctx.arc(0, 0, r * 2.2, 0, 7);
  bctx.fill();

  bctx.strokeStyle = 'rgba(255,216,74,' + glow + ')';
  bctx.lineWidth = Math.max(1.8, r * 0.06);
  bctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) bctx.moveTo(px, py);
    else bctx.lineTo(px, py);
  }
  bctx.closePath();
  bctx.stroke();

  bctx.strokeStyle = 'rgba(58,200,255,' + (0.55 * glow) + ')';
  bctx.lineWidth = 1.2;
  bctx.strokeRect(-r * 0.48, -r * 0.48, r * 0.96, r * 0.96);

  const fl = 0.85 + 0.15 * Math.sin(tt * 9);
  bctx.fillStyle = 'rgba(255,122,40,' + glow + ')';
  bctx.beginPath();
  bctx.moveTo(0, -r * 0.44 * fl);
  bctx.quadraticCurveTo(r * 0.24, 0, 0, r * 0.34);
  bctx.quadraticCurveTo(-r * 0.24, 0, 0, -r * 0.44 * fl);
  bctx.fill();

  bctx.fillStyle = 'rgba(255,242,192,' + glow + ')';
  bctx.beginPath();
  bctx.moveTo(0, -r * 0.24 * fl);
  bctx.quadraticCurveTo(r * 0.12, 0, 0, r * 0.22);
  bctx.quadraticCurveTo(-r * 0.12, 0, 0, -r * 0.24 * fl);
  bctx.fill();
  bctx.restore();
}

// ---------- Clean 3D Medieval Stone Sanctum Arena ----------
function drawWallBrazier(bx, by, sc, blueSoul) {
  bctx.save();
  bctx.translate(bx, by);
  const fl = 0.85 + 0.18 * Math.sin(tt * 11 + bx);
  // Warm radial torch aura
  const aura = bctx.createRadialGradient(0, -10 * sc, 2, 0, -10 * sc, 54 * sc);
  aura.addColorStop(0, blueSoul ? 'rgba(90,210,255,0.34)' : 'rgba(255,148,46,0.34)');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  bctx.fillStyle = aura;
  bctx.beginPath();
  bctx.arc(0, -10 * sc, 54 * sc, 0, 7);
  bctx.fill();

  // Wrought-iron sconce bracket & bowl
  bctx.fillStyle = '#25212C';
  bctx.fillRect(-2.5 * sc, 0, 5 * sc, 13 * sc);
  bctx.beginPath();
  bctx.moveTo(-7 * sc, 0);
  bctx.lineTo(7 * sc, 0);
  bctx.lineTo(4 * sc, 6 * sc);
  bctx.lineTo(-4 * sc, 6 * sc);
  bctx.closePath();
  bctx.fill();
  bctx.strokeStyle = '#6A6176';
  bctx.lineWidth = 1;
  bctx.stroke();

  // Animated flame
  bctx.fillStyle = blueSoul ? '#3AC8FF' : '#FF7E24';
  bctx.beginPath();
  bctx.moveTo(0, -15 * sc * fl);
  bctx.quadraticCurveTo(6 * sc, -5 * sc, 0, 1 * sc);
  bctx.quadraticCurveTo(-6 * sc, -5 * sc, 0, -15 * sc * fl);
  bctx.fill();

  bctx.fillStyle = blueSoul ? '#D6F6FF' : '#FFF1B8';
  bctx.beginPath();
  bctx.moveTo(0, -9 * sc * fl);
  bctx.quadraticCurveTo(3 * sc, -3 * sc, 0, 0.5 * sc);
  bctx.quadraticCurveTo(-3 * sc, -3 * sc, 0, -9 * sc * fl);
  bctx.fill();
  bctx.restore();
}

function buildArenaCache(box) {
  const w = box.w, h = box.h;
  const P = PAL;
  const S = L.S || 1;
  const fy = h * 0.56;
  const fh = h - fy;
  if (!arenaCache || arenaCache.width !== Math.round(w * dpr) || arenaCache.height !== Math.round(h * dpr)) {
    arenaCache = makeOffscreen(w * dpr, h * dpr);
  }
  const c = arenaCache.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const prev = bctx;
  bctx = c;
  try {
    bctx.save();
    rr(0, 0, w, h, 10);
    bctx.clip();

    const wallG = bctx.createLinearGradient(0, 0, 0, fy);
    wallG.addColorStop(0, 'rgba(12,10,18,0.78)');
    wallG.addColorStop(0.55, 'rgba(20,17,28,0.46)');
    wallG.addColorStop(1, 'rgba(14,12,20,0.62)');
    bctx.fillStyle = wallG;
    bctx.fillRect(0, 0, w, fy + 4);

    const archCount = 3;
    const archSpacing = w / (archCount + 0.55);
    const archW = archSpacing * 0.34;
    const archH = Math.max(46, fy * 0.66);
    for (let i = 0; i < archCount; i++) {
      const acx = w * (0.22 + i * 0.28);
      const wg = bctx.createLinearGradient(acx, fy - archH, acx, fy);
      wg.addColorStop(0, rgba(P.mg, 0.26));
      wg.addColorStop(1, rgba(P.s1, 0.14));
      bctx.fillStyle = wg;
      pointedArchPath(acx, fy - 4, archW, archH);
      bctx.fill();

      bctx.strokeStyle = 'rgba(148,136,166,0.34)';
      bctx.lineWidth = 1.6;
      bctx.stroke();
      bctx.beginPath();
      bctx.moveTo(acx, fy - archH + 6);
      bctx.lineTo(acx, fy - 4);
      bctx.stroke();
      bctx.beginPath();
      bctx.arc(acx, fy - archH * 0.66, archW * 0.42, 0, 7);
      bctx.stroke();
    }

    bctx.fillStyle = 'rgba(24,20,32,0.88)';
    bctx.fillRect(0, fy - 12, w, 14);
    const merW = Math.max(12, w * 0.045);
    for (let mx = 8; mx < w - merW; mx += merW * 1.9) {
      bctx.fillRect(mx, fy - 20, merW, 9);
    }
    bctx.strokeStyle = rgba(P.flrL, 0.55);
    bctx.lineWidth = 1;
    bctx.beginPath();
    bctx.moveTo(0, fy - 12);
    bctx.lineTo(w, fy - 12);
    bctx.stroke();

    const shX = w * 0.5, shY = fy - 6;
    bctx.fillStyle = '#362D40';
    bctx.beginPath();
    bctx.moveTo(shX - 10, shY + 4);
    bctx.lineTo(shX, shY - 5);
    bctx.lineTo(shX + 10, shY + 4);
    bctx.closePath();
    bctx.fill();
    bctx.strokeStyle = '#9A90A8';
    bctx.lineWidth = 1.4;
    bctx.beginPath();
    bctx.moveTo(shX, shY - 22);
    bctx.lineTo(shX + 2, shY);
    bctx.moveTo(shX - 5, shY - 16);
    bctx.lineTo(shX + 6, shY - 14);
    bctx.stroke();

    const pilW = Math.max(12, Math.round(w * 0.055));
    [0, w - pilW].forEach((px0, side) => {
      const pg = bctx.createLinearGradient(px0, 0, px0 + pilW, 0);
      pg.addColorStop(0, side === 0 ? '#181420' : '#352E42');
      pg.addColorStop(0.5, '#2A2434');
      pg.addColorStop(1, side === 0 ? '#383046' : '#14101A');
      bctx.fillStyle = pg;
      bctx.fillRect(px0, 0, pilW, fy + 6);
      bctx.strokeStyle = 'rgba(0,0,0,0.42)';
      bctx.lineWidth = 1;
      for (let sy = 26; sy < fy; sy += 24) {
        bctx.beginPath();
        bctx.moveTo(px0, sy);
        bctx.lineTo(px0 + pilW, sy);
        bctx.stroke();
      }
    });

    bctx.strokeStyle = 'rgba(72,62,88,0.52)';
    bctx.lineWidth = Math.max(2, 3 * S);
    bctx.beginPath();
    bctx.moveTo(pilW, 48 * S);
    bctx.quadraticCurveTo(w * 0.28, 8 * S, w * 0.5, 0);
    bctx.moveTo(w - pilW, 48 * S);
    bctx.quadraticCurveTo(w * 0.72, 8 * S, w * 0.5, 0);
    bctx.stroke();

    const fg = bctx.createLinearGradient(0, fy, 0, h);
    fg.addColorStop(0, rgba(P.flr, 0.84));
    fg.addColorStop(1, rgba(P.gr, 0.97));
    bctx.fillStyle = fg;
    bctx.fillRect(0, fy, w, fh);

    const cx = w * 0.5;
    bctx.strokeStyle = rgba(P.flrL, 0.48);
    bctx.lineWidth = 1;
    for (let i = -4; i <= 4; i++) {
      bctx.beginPath();
      bctx.moveTo(cx + i * (w * 0.08), fy);
      bctx.lineTo(cx + i * (w * 0.23), h);
      bctx.stroke();
    }
    for (let r = 0; r <= 5; r++) {
      const ry = fy + Math.pow(r / 5, 1.45) * fh;
      bctx.beginPath();
      bctx.moveTo(0, ry);
      bctx.lineTo(w, ry);
      bctx.stroke();
    }

    const topV = bctx.createLinearGradient(0, 0, 0, 60 * S);
    topV.addColorStop(0, 'rgba(10,8,15,0.72)');
    topV.addColorStop(1, 'rgba(10,8,15,0)');
    bctx.fillStyle = topV;
    bctx.fillRect(0, 0, w, 60 * S);

    bctx.restore();
  } finally {
    bctx = prev;
  }
}

function drawArenaFloor(box, enr) {
  const { x, y, w, h } = box;
  const P = PAL;
  const S = L.S || 1;
  const fy = y + h * 0.56;
  const fh = y + h - fy;

  const key = Math.round(w) + 'x' + Math.round(h) + '@' + dpr + '_z' + curZone + (palT < 1 ? '_t' + Math.round(palT * 12) : '');
  if (arenaCacheKey !== key) {
    arenaCacheKey = key;
    buildArenaCache(box);
  }
  bctx.drawImage(arenaCache, x, y, w, h);

  bctx.save();
  rr(x, y, w, h, 10);
  bctx.clip();

  // Animated bonfire shrine ember + wall braziers
  bctx.fillStyle = 'rgba(255,148,48,' + (0.65 + 0.25 * Math.sin(tt * 8)) + ')';
  bctx.beginPath();
  bctx.arc(x + w * 0.5, fy - 9, 4, 0, 7);
  bctx.fill();

  const pilW = Math.max(12, Math.round(w * 0.055));
  drawWallBrazier(x + pilW + 14 * S, fy - 48 * S, 0.85 * S, curZone === 1);
  drawWallBrazier(x + w - pilW - 14 * S, fy - 48 * S, 0.85 * S, curZone === 1);

  // Ornate octagonal medieval duel circle etched on stone floor
  const cx = x + w * 0.5;
  const circY = fy + fh * 0.42;
  bctx.save();
  bctx.translate(cx, circY);
  bctx.scale(1, 0.34);
  bctx.strokeStyle = state === 'strike' ? 'rgba(255,216,74,0.38)' : rgba(P.a2, 0.18);
  bctx.lineWidth = 2;
  bctx.beginPath(); bctx.arc(0, 0, w * 0.28, 0, 7); bctx.stroke();
  bctx.beginPath(); bctx.arc(0, 0, w * 0.21, 0, 7); bctx.stroke();
  bctx.restore();

  // Volumetric floor spotlights under Hero & Foe
  const heroLight = bctx.createRadialGradient(L.playerX, circY, 4, L.playerX, circY, w * 0.25);
  heroLight.addColorStop(0, ward > 0 ? 'rgba(58,200,255,0.28)' : 'rgba(255,152,56,0.22)');
  heroLight.addColorStop(1, 'rgba(0,0,0,0)');
  bctx.fillStyle = heroLight;
  bctx.fillRect(x, fy - 20, w, fh + 20);

  const foeLight = bctx.createRadialGradient(L.foeX, circY, 4, L.foeX, circY, w * 0.23);
  foeLight.addColorStop(0, enr ? 'rgba(255,68,48,0.24)' : 'rgba(155,82,215,0.14)');
  foeLight.addColorStop(1, 'rgba(0,0,0,0)');
  bctx.fillStyle = foeLight;
  bctx.fillRect(x, fy - 20, w, fh + 20);

  if (enr) {
    bctx.fillStyle = 'rgba(255,40,30,' + (0.08 + 0.05 * Math.sin(tt * 8)) + ')';
    bctx.fillRect(x, y, w, h);
  }
  bctx.restore();

  bctx.strokeStyle = state === 'strike' ? 'rgba(255,216,74,0.88)' : 'rgba(152,136,168,0.52)';
  bctx.lineWidth = state === 'strike' ? 2 : 1.3;
  rr(x, y, w, h, 10);
  bctx.stroke();
}

function frame(x, y, w, h, cs) {
  const pad = 24;
  const fw = w + pad * 2, fh = h + pad * 2;
  const key = Math.round(w) + 'x' + Math.round(cs) + '@' + dpr + '_' + GFX.shadows;
  if (frameCacheKey !== key) {
    frameCacheKey = key;
    if (!frameCache || frameCache.width !== Math.round(fw * dpr) || frameCache.height !== Math.round(fh * dpr)) {
      frameCache = makeOffscreen(fw * dpr, fh * dpr);
    }
    const fc = frameCache.getContext('2d');
    fc.setTransform(dpr, 0, 0, dpr, 0, 0);
    const prev = bctx;
    bctx = fc;
    try {
      const fx0 = pad, fy0 = pad;
      bctx.save();
      if (GFX.shadows === 'full') {
        bctx.shadowColor = 'rgba(0,0,0,0.65)';
        bctx.shadowBlur = 18;
        bctx.shadowOffsetY = 6;
      } else {
        bctx.fillStyle = 'rgba(0,0,0,0.42)';
        rr(fx0 - 7, fy0 - 3, w + 14, h + 14, 10);
        bctx.fill();
      }
      const g = bctx.createLinearGradient(fx0, fy0, fx0 + w, fy0 + h);
      g.addColorStop(0, '#8A8096');
      g.addColorStop(0.5, '#2E2838');
      g.addColorStop(1, '#8A8096');
      bctx.lineWidth = Math.max(4, Math.round(cs * 0.15));
      bctx.strokeStyle = g;
      rr(fx0 - 4, fy0 - 4, w + 8, h + 8, 8);
      bctx.stroke();
      bctx.restore();

      bctx.lineWidth = 1.2;
      bctx.strokeStyle = 'rgba(255,216,74,0.62)';
      rr(fx0 - 1, fy0 - 1, w + 2, h + 2, 6);
      bctx.stroke();

      bctx.fillStyle = '#C8C0CE';
      for (let i = 1; i < 8; i++) {
        bctx.beginPath();
        bctx.arc(fx0 + i * cs, fy0 - 4, 1.5, 0, 7);
        bctx.arc(fx0 + i * cs, fy0 + h + 4, 1.5, 0, 7);
        bctx.fill();
      }
      [[fx0 - 5, fy0 - 5], [fx0 + w + 5, fy0 - 5], [fx0 - 5, fy0 + h + 5], [fx0 + w + 5, fy0 + h + 5]].forEach(([cx, cy]) => {
        bctx.fillStyle = K.gold;
        bctx.beginPath();
        bctx.moveTo(cx, cy - 6);
        bctx.lineTo(cx + 6, cy);
        bctx.lineTo(cx, cy + 6);
        bctx.lineTo(cx - 6, cy);
        bctx.closePath();
        bctx.fill();
        bctx.fillStyle = '#120F14';
        bctx.beginPath();
        bctx.arc(cx, cy, 2, 0, 7);
        bctx.fill();
      });
    } finally {
      bctx = prev;
    }
  }
  bctx.drawImage(frameCache, x - pad, y - pad, fw, fh);
}

function rune(v, cx, cy, q) {
  bctx.save();
  bctx.strokeStyle = 'rgba(255,255,255,0.88)';
  bctx.fillStyle = 'rgba(255,255,255,0.84)';
  bctx.lineWidth = Math.max(1.3, q * 0.32);
  bctx.lineCap = 'round';
  bctx.lineJoin = 'round';
  bctx.beginPath();
  if (v === 1) {
    bctx.moveTo(cx - q, cy - q); bctx.lineTo(cx + q, cy + q);
    bctx.moveTo(cx + q, cy - q); bctx.lineTo(cx - q, cy + q);
    bctx.stroke();
  } else if (v === 2) {
    bctx.moveTo(cx, cy - q * 1.35);
    bctx.bezierCurveTo(cx + q * 1.25, cy - q * 0.2, cx + q, cy + q, cx, cy + q);
    bctx.bezierCurveTo(cx - q, cy + q, cx - q * 1.25, cy - q * 0.2, cx, cy - q * 1.35);
    bctx.fill();
  } else {
    bctx.moveTo(cx, cy - q * 1.35);
    bctx.bezierCurveTo(cx + q * 0.45, cy - q * 0.5, cx + q, cy, cx + q * 0.72, cy + q * 0.62);
    bctx.bezierCurveTo(cx + q * 0.42, cy + q * 1.1, cx - q * 0.42, cy + q * 1.1, cx - q * 0.72, cy + q * 0.62);
    bctx.bezierCurveTo(cx - q, cy, cx - q * 0.45, cy - q * 0.5, cx, cy - q * 1.35);
    bctx.fill();
  }
  bctx.restore();
}

const E_EXT = { 1: '#8C5800', 2: '#6E0A04', 3: '#052A75' };
const E_GLOW = {
  1: { aura: 'rgba(255,212,82,', rim: 'rgba(255,244,185,0.78)', core: '#FFF7D6' },
  2: { aura: 'rgba(255,102,48,', rim: 'rgba(255,206,162,0.78)', core: '#FFE8D2' },
  3: { aura: 'rgba(58,200,255,', rim: 'rgba(188,245,255,0.82)', core: '#E6FBFF' }
};

function getCellSprite(v, s, chained) {
  const rs = Math.max(8, Math.round(s));
  const pad = v === 9 ? 0 : Math.max(4, Math.round(rs * 0.22));
  const key = v + '_' + rs + '_' + (v === 9 && chained ? 1 : 0) + '@' + dpr + '_c3d';
  let entry = cellSprites.get(key);
  if (entry) return entry;

  if (cellSprites.size > 96) cellSprites.clear();
  const tw = rs + pad * 2;
  const sp = makeOffscreen(tw * dpr, tw * dpr);
  const sc = sp.getContext('2d');
  sc.setTransform(dpr, 0, 0, dpr, 0, 0);
  const prev = bctx;
  bctx = sc;
  try {
    const p = Math.max(1, rs * 0.06);
    const w = Math.max(4, rs - p * 2);
    const depth = Math.max(1.8, Math.min(4.5, rs * 0.11));
    const faceH = Math.max(4, w - depth * 0.45);
    const rad = Math.max(2.5, w * 0.18);

    if (v === 9) {
      bctx.fillStyle = '#09070C';
      rr(p, p + depth * 0.4, w, w - depth * 0.2, rad);
      bctx.fill();

      const gg = bctx.createLinearGradient(0, 0, 0, faceH);
      gg.addColorStop(0, chained ? '#3A3344' : '#1E1626');
      gg.addColorStop(1, chained ? '#1E1924' : '#0B090E');
      bctx.fillStyle = gg;
      rr(p, p, w, faceH, rad);
      bctx.fill();
      bctx.strokeStyle = chained ? '#9A92A6' : '#58324E';
      bctx.lineWidth = 1.1;
      bctx.stroke();

      if (chained) {
        bctx.strokeStyle = '#CFC6D8';
        bctx.lineWidth = Math.max(1.5, rs * 0.10);
        bctx.lineCap = 'round';
        bctx.beginPath();
        bctx.moveTo(p + 3, p + 3);
        bctx.lineTo(rs - p - 3, p + faceH - 3);
        bctx.moveTo(rs - p - 3, p + 3);
        bctx.lineTo(p + 3, p + faceH - 3);
        bctx.stroke();
        bctx.fillStyle = '#FFD84A';
        bctx.beginPath();
        bctx.arc(rs / 2, p + faceH / 2, Math.max(2, rs * 0.08), 0, 7);
        bctx.fill();
      }
    } else {
      const gl = E_GLOW[v] || E_GLOW[1];
      const cx = pad + rs * 0.5, cy = pad + rs * 0.5;

      // 1. Pre-rendered crystalline outer radial aura
      const aura = bctx.createRadialGradient(cx, cy, w * 0.18, cx, cy, rs * 0.72);
      aura.addColorStop(0, gl.aura + '0.38)');
      aura.addColorStop(0.55, gl.aura + '0.14)');
      aura.addColorStop(1, gl.aura + '0)');
      bctx.fillStyle = aura;
      bctx.fillRect(0, 0, tw, tw);

      // 2. Contact shadow & 3D lower bevel extrusion
      bctx.fillStyle = 'rgba(0,0,0,0.36)';
      rr(pad + p + 0.5, pad + p + depth * 0.55 + 1, w, faceH, rad);
      bctx.fill();

      bctx.fillStyle = E_EXT[v] || '#2A2230';
      rr(pad + p, pad + p + depth * 0.45, w, faceH, rad);
      bctx.fill();

      // 3. Vibrant 3D crystal top face gradient + inner bloom
      const g = bctx.createLinearGradient(pad + p, pad + p, pad + p + w * 0.45, pad + p + faceH);
      g.addColorStop(0, EG[v][0]);
      g.addColorStop(1, EG[v][1]);
      bctx.fillStyle = g;
      rr(pad + p, pad + p, w, faceH, rad);
      bctx.fill();

      const inner = bctx.createRadialGradient(cx, pad + p + faceH * 0.44, 1, cx, pad + p + faceH * 0.48, w * 0.55);
      inner.addColorStop(0, 'rgba(255,255,255,0.34)');
      inner.addColorStop(1, 'rgba(255,255,255,0)');
      bctx.fillStyle = inner;
      rr(pad + p, pad + p, w, faceH, rad);
      bctx.fill();

      // 4. Dual crystalline specular facets (top bevel + upper-left prism sheen)
      bctx.fillStyle = 'rgba(255,255,255,0.42)';
      rr(pad + p + 1.5, pad + p + 1.5, w - 3, Math.max(2.5, faceH * 0.28), Math.max(1.5, rad * 0.6));
      bctx.fill();

      bctx.fillStyle = 'rgba(255,255,255,0.18)';
      bctx.beginPath();
      bctx.moveTo(pad + p + 2, pad + p + faceH * 0.14);
      bctx.lineTo(pad + p + w * 0.62, pad + p + 2);
      bctx.lineTo(pad + p + w * 0.34, pad + p + faceH * 0.62);
      bctx.lineTo(pad + p + 2, pad + p + faceH * 0.44);
      bctx.closePath();
      bctx.fill();

      // 5. Luminous crystalline rim outline
      bctx.strokeStyle = gl.rim;
      bctx.lineWidth = 1.1;
      rr(pad + p + 0.5, pad + p + 0.5, w - 1, faceH - 1, rad);
      bctx.stroke();

      // 6. Glowing elemental rune (soft halo pass + crisp bright core)
      bctx.save();
      bctx.globalAlpha = 0.42;
      rune(v, cx, pad + p + faceH * 0.52, rs * 0.19);
      bctx.globalAlpha = 0.96;
      rune(v, cx, pad + p + faceH * 0.52, rs * 0.155);
      bctx.restore();
    }
  } finally {
    bctx = prev;
  }
  entry = { canvas: sp, pad, rs };
  cellSprites.set(key, entry);
  return entry;
}

function cellDraw(x, y, s, v, a, ghp) {
  const chained = v === 9 && (ghp || 1) >= 2;
  const entry = getCellSprite(v, s, chained);
  const scale = s / entry.rs;
  const pad = entry.pad * scale;
  bctx.globalAlpha = a == null ? 1 : a;
  bctx.drawImage(entry.canvas, x - pad, y - pad, s + pad * 2, s + pad * 2);
  if (v === 9 && !chained) {
    const p = Math.max(1, s * 0.06);
    const faceH = Math.max(4, s - p * 2 - Math.max(1.8, Math.min(4.5, s * 0.11)) * 0.45);
    bctx.fillStyle = K.bad;
    bctx.globalAlpha = (a == null ? 1 : a) * (0.55 + 0.35 * Math.sin(tt * 3 + x));
    bctx.beginPath();
    bctx.arc(x + s * 0.35, y + p + faceH * 0.48, Math.max(1.2, s * 0.065), 0, 7);
    bctx.arc(x + s * 0.65, y + p + faceH * 0.48, Math.max(1.2, s * 0.065), 0, 7);
    bctx.fill();
  }
  bctx.globalAlpha = 1;
}

function linkGlow() {
  const cs = L.cs;
  bctx.save();
  bctx.globalCompositeOperation = 'lighter';
  bctx.lineCap = 'round';
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const v = G[y][x];
      if (v < 1 || v > 3) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const a = x + dx, b = y + dy;
        if (a > 7 || b > 7 || G[b][a] !== v) continue;
        const pulse = 0.5 + 0.5 * Math.sin(tt * 3.8 + x * 0.8 + y * 0.8);
        const x1 = L.gx + (x + 0.5) * cs, y1 = L.gy + (y + 0.5) * cs;
        const x2 = L.gx + (a + 0.5) * cs, y2 = L.gy + (b + 0.5) * cs;
        const gl = E_GLOW[v] || E_GLOW[1];

        // Outer wide colored energy aura
        bctx.globalAlpha = 0.24 + 0.14 * pulse;
        bctx.strokeStyle = EG[v][0];
        bctx.lineWidth = Math.max(4, cs * 0.22);
        bctx.beginPath();
        bctx.moveTo(x1, y1);
        bctx.lineTo(x2, y2);
        bctx.stroke();

        // Bright inner crystal filament + junction spark
        bctx.globalAlpha = 0.52 + 0.26 * pulse;
        bctx.strokeStyle = gl.core;
        bctx.lineWidth = Math.max(1.5, cs * 0.065);
        bctx.beginPath();
        bctx.moveTo(x1, y1);
        bctx.lineTo(x2, y2);
        bctx.stroke();

        bctx.fillStyle = gl.core;
        bctx.beginPath();
        bctx.arc((x1 + x2) * 0.5, (y1 + y2) * 0.5, Math.max(1.8, cs * (0.075 + 0.025 * pulse)), 0, 7);
        bctx.fill();
      }
    }
  }
  bctx.restore();
}

function boardSweep() {
  if (sweep <= 0) return;
  const cs = L.cs, p = 1 - sweep, yy = L.gy + p * (8 * cs + 50) - 25;
  bctx.save();
  bctx.beginPath();
  bctx.rect(L.gx - 4, L.gy - 4, 8 * cs + 8, 8 * cs + 8);
  bctx.clip();
  const g = bctx.createLinearGradient(0, yy - 32, 0, yy + 32);
  g.addColorStop(0, 'rgba(255,216,74,0)');
  g.addColorStop(0.5, 'rgba(255,240,170,' + (0.28 + 0.45 * sweep) + ')');
  g.addColorStop(1, 'rgba(255,216,74,0)');
  bctx.fillStyle = g;
  bctx.fillRect(L.gx - 4, yy - 32, 8 * cs + 8, 64);
  bctx.restore();
}

function flaskIcon(x, y, s, lvl) {
  bctx.save();
  bctx.translate(x, y);
  bctx.scale(s, s);
  bctx.lineWidth = 1.5;
  bctx.strokeStyle = '#C8C0CC';
  bctx.fillStyle = '#2A2430';
  bctx.beginPath();
  bctx.moveTo(-3, -9); bctx.lineTo(3, -9); bctx.lineTo(3, -4);
  bctx.quadraticCurveTo(9, 0, 7, 6);
  bctx.quadraticCurveTo(0, 11, -7, 6);
  bctx.quadraticCurveTo(-9, 0, -3, -4);
  bctx.closePath();
  bctx.fill();
  bctx.stroke();
  if (lvl > 0) {
    bctx.save();
    bctx.clip();
    const fg = bctx.createLinearGradient(0, -4, 0, 11);
    fg.addColorStop(0, '#FFD060');
    fg.addColorStop(1, '#FF6A1A');
    bctx.fillStyle = fg;
    bctx.fillRect(-9, 10 - 15 * lvl, 18, 18);
    bctx.restore();
  }
  bctx.fillStyle = '#8A5A2B';
  bctx.fillRect(-3, -11, 6, 2.5);
  bctx.restore();
}

function pieceDraw(h, cx, cy, s, a, opts) {
  const o = opts || {};
  const boost = o.glowBoost || 0;
  const x0 = cx - (h.s.w * s) / 2, y0 = cy - (h.s.h * s) / 2;

  if (boost > 0 && a > 0.4) {
    const gl = E_GLOW[h.p] || E_GLOW[1];
    const rad = Math.max(h.s.w, h.s.h) * s * 0.82;
    bctx.save();
    bctx.globalCompositeOperation = 'lighter';
    const rg = bctx.createRadialGradient(cx, cy, s * 0.15, cx, cy, rad);
    rg.addColorStop(0, gl.aura + (0.28 * boost).toFixed(2) + ')');
    rg.addColorStop(1, gl.aura + '0)');
    bctx.fillStyle = rg;
    bctx.beginPath();
    bctx.arc(cx, cy, rad, 0, 7);
    bctx.fill();
    bctx.restore();
  }

  for (let idx = 0; idx < h.s.c.length; idx++) {
    const [x, y] = h.s.c[idx];
    cellDraw(x0 + x * s, y0 + y * s, s, h.p, a);
  }

  // Animated diagonal crystalline glint sweep on tray & dragged pieces
  if (o.glint && a > 0.4) {
    const cycle = (tt * 0.72 + (o.phase || 0)) % 2.6;
    if (cycle < 1.0) {
      bctx.save();
      bctx.globalCompositeOperation = 'lighter';
      bctx.fillStyle = 'rgba(255,255,255,' + (0.20 + 0.16 * boost) + ')';
      const p = Math.max(1, s * 0.08);
      const w = Math.max(3, s - p * 2);
      for (let idx = 0; idx < h.s.c.length; idx++) {
        const [gx, gy] = h.s.c[idx];
        const bx = x0 + gx * s + p, by = y0 + gy * s + p;
        bctx.save();
        rr(bx, by, w, w * 0.90, Math.max(2, w * 0.16));
        bctx.clip();
        const sweepX = bx - w * 0.5 + cycle * w * 2.1;
        bctx.beginPath();
        bctx.moveTo(sweepX, by);
        bctx.lineTo(sweepX + w * 0.36, by);
        bctx.lineTo(sweepX - w * 0.18, by + w);
        bctx.lineTo(sweepX - w * 0.54, by + w);
        bctx.closePath();
        bctx.fill();
        bctx.restore();
      }
      bctx.restore();
    }
  }
}

// ---------- Stylized 2.5D/3D Cel-Shaded Hero, 4 Skins & 2-Phase Bosses + Hybrid PNG Support ----------
function drawKnight(x, y, s, anim, t, wardCount, skinId) {
  const armor = IT[SV.eq[1]], wp = IT[SV.eq[0]], ta = IT[SV.eq[2]];
  const ac2 = armor.set ? SETCOL[armor.set] : '#655E6B';
  const bc = RAR[wp.r][1];
  const sk = skinId || SV.skin || 'ashen_knight';
  const guardPose = anim === 'idle' && typeof state !== 'undefined' && state === 'strike';
  const rimFlashAmt = (!skinId && typeof knightRimFlash === 'number') ? knightRimFlash : 0;

  // Hybrid PNG support for player.png when present in public/sprites/
  if (sk === 'ashen_knight' && SPRITES.player && SPRITES.player.loaded) {
    const atkLunge = anim === 'atk' ? Math.sin(Math.min(1, t) * Math.PI) * 14 * s : 0;
    const hurtOff = anim === 'hurt' ? -8 * (1 - t) * s : 0;
    const rot = anim === 'hurt' ? -0.10 * (1 - t) : (anim === 'atk' ? 0.12 * Math.sin(Math.min(1, t) * Math.PI) : 0);
    drawSpriteHybrid(SPRITES.player, x, y + 4 * s, 64 * s, {
      offX: atkLunge + hurtOff,
      rot,
      hurtFlash: anim === 'hurt' ? Math.max(0, 1 - t * 1.4) : 0,
      rimGlow: rimFlashAmt,
      rimCol: '#8CE6FF',
      footGlowCol: wardCount > 0 ? 'rgba(58,200,255,0.34)' : 'rgba(255,172,72,0.28)'
    });
    if (wardCount > 0) {
      bctx.save();
      bctx.translate(x, y);
      bctx.scale(s, s);
      for (let w = 0; w < wardCount; w++) {
        const r = 25 + w * 4.5 + Math.sin(tt * 3 + w) * 1.3;
        bctx.strokeStyle = 'rgba(110,224,255,' + (0.62 - w * 0.10) + ')';
        bctx.lineWidth = 1.6;
        bctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const ang = (i * Math.PI) / 3 + tt * 0.45 * (w % 2 ? -1 : 1);
          const px = Math.cos(ang) * r * 0.90;
          const py = -4 + Math.sin(ang) * r * 1.15;
          if (i === 0) bctx.moveTo(px, py);
          else bctx.lineTo(px, py);
        }
        bctx.closePath();
        bctx.stroke();
      }
      bctx.restore();
    }
    return;
  }

  const skinCfg = {
    ashen_knight: {
      plateTop: '#B8B0C4', plateMid: ac2, plateDark: '#201A28',
      cloakA: '#7A2030', cloakB: '#1E0B14', trim: '#C8A054',
      visor: '#FFB830', blade: bc, hilt: '#9C8862', petal: '#FF9A3A',
      rim: 'rgba(255,214,140,0.45)', mask: false, coat: false, cinder: false
    },
    phantom_duelist: {
      plateTop: '#3B3646', plateMid: '#1C1924', plateDark: '#0C0A10',
      cloakA: '#8E1728', cloakB: '#15080D', trim: '#FF3D55',
      visor: '#FF3D55', blade: '#FFE8EC', hilt: '#D9233C', petal: '#FF3D55',
      rim: 'rgba(255,61,85,0.55)', mask: true, coat: true, cinder: false
    },
    expedition_lumiere: {
      plateTop: '#4A6898', plateMid: '#243658', plateDark: '#10182B',
      cloakA: '#283D64', cloakB: '#0E1728', trim: '#F2C96B',
      visor: '#7FE8FF', blade: '#FFF2B8', hilt: '#E5BC62', petal: '#7FE8FF',
      rim: 'rgba(127,232,255,0.52)', mask: false, coat: true, cinder: false
    },
    lord_of_cinder: {
      plateTop: '#564348', plateMid: '#261B1F', plateDark: '#0D080A',
      cloakA: '#B8341A', cloakB: '#1A0806', trim: '#FF922E',
      visor: '#FF6A1A', blade: '#FFD27A', hilt: '#D4762C', petal: '#FF7A28',
      rim: 'rgba(255,140,48,0.65)', mask: false, coat: false, cinder: true
    }
  }[sk] || {
    plateTop: '#B8B0C4', plateMid: ac2, plateDark: '#201A28',
    cloakA: '#7A2030', cloakB: '#1E0B14', trim: '#C8A054',
    visor: '#FFB830', blade: bc, hilt: '#9C8862', petal: '#FF9A3A',
    rim: 'rgba(255,214,140,0.45)', mask: false, coat: false, cinder: false
  };

  const breath = Math.sin(tt * 2.4);
  const atkShift = anim === 'atk' ? Math.sin(Math.min(1, t) * Math.PI) * 8 : 0;
  bctx.save();
  bctx.translate(x + atkShift + (anim === 'hurt' ? -7 * (1 - t) : (guardPose ? -1.5 : 0)), y + breath * 1.3);
  bctx.rotate(anim === 'hurt' ? -0.11 * (1 - t) : (guardPose ? 0.05 : 0));
  bctx.scale(s, s);

  // Dynamic foot light pool + elliptical ground contact shadow
  const footPool = bctx.createRadialGradient(0, 27, 2, 0, 27, 28);
  footPool.addColorStop(0, rimFlashAmt > 0.05 ? 'rgba(127,232,255,' + (0.45 * rimFlashAmt) + ')' : (wardCount > 0 ? 'rgba(58,200,255,0.22)' : 'rgba(255,162,72,0.18)'));
  footPool.addColorStop(1, 'rgba(0,0,0,0)');
  bctx.fillStyle = footPool;
  bctx.beginPath();
  bctx.ellipse(0, 27, 28, 8, 0, 0, 7);
  bctx.fill();

  bctx.fillStyle = 'rgba(0,0,0,0.54)';
  bctx.beginPath();
  bctx.ellipse(0, 28, 20, 5.2, 0, 0, 7);
  bctx.fill();

  // Soul Consumption Rim-Light Pulse around Knight's chest & silhouette
  if (rimFlashAmt > 0.02) {
    bctx.save();
    bctx.globalCompositeOperation = 'lighter';
    const sg = bctx.createRadialGradient(0, -4, 2, 0, -4, 34);
    sg.addColorStop(0, 'rgba(127,232,255,' + (0.65 * rimFlashAmt) + ')');
    sg.addColorStop(0.5, 'rgba(255,216,74,' + (0.35 * rimFlashAmt) + ')');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    bctx.fillStyle = sg;
    bctx.beginPath();
    bctx.arc(0, -4, 34, 0, 7);
    bctx.fill();
    bctx.restore();
  }

  // Translucent cyan hexagonal Ward shield barrier
  if (wardCount > 0) {
    for (let w = 0; w < wardCount; w++) {
      const r = 25 + w * 4.5 + Math.sin(tt * 3 + w) * 1.3;
      bctx.save();
      bctx.strokeStyle = 'rgba(110,224,255,' + (0.62 - w * 0.10) + ')';
      bctx.fillStyle = w === 0 ? 'rgba(58,200,255,0.11)' : 'transparent';
      bctx.lineWidth = 1.6;
      bctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + tt * 0.45 * (w % 2 ? -1 : 1);
        const px = Math.cos(ang) * r * 0.90;
        const py = -4 + Math.sin(ang) * r * 1.15;
        if (i === 0) bctx.moveTo(px, py);
        else bctx.lineTo(px, py);
      }
      bctx.closePath();
      if (w === 0) bctx.fill();
      bctx.stroke();
      bctx.restore();
    }
  }

  // Stylized drifting ash/ink petals around cloak hem
  for (let p = 0; p < 4; p++) {
    const ph = (tt * 1.3 + p * 1.55) % 2.4;
    const pAlpha = Math.sin((ph / 2.4) * Math.PI) * 0.65;
    const px = -14 - ph * 8 + Math.sin(tt * 4 + p) * 2;
    const py = 18 - ph * 12;
    bctx.fillStyle = skinCfg.petal;
    bctx.globalAlpha = pAlpha;
    bctx.beginPath();
    bctx.ellipse(px, py, 2.2, 1.1, tt * 3 + p, 0, 7);
    bctx.fill();
  }
  bctx.globalAlpha = 1;

  // Tattered multi-ribbon cloak / coat tails (wind-swept)
  const wv1 = Math.sin(tt * 4.2) * 2.5;
  const wv2 = Math.cos(tt * 3.6) * 2.2;
  const cg = bctx.createLinearGradient(-24, -14, -2, 26);
  cg.addColorStop(0, skinCfg.cloakA);
  cg.addColorStop(1, skinCfg.cloakB);
  bctx.fillStyle = cg;
  bctx.beginPath();
  bctx.moveTo(-6, -14);
  bctx.quadraticCurveTo(-19, 2, -25, 22 + wv1);
  bctx.lineTo(-17, 19 + wv2 * 0.5);
  bctx.lineTo(-14, 25 + wv2);
  bctx.lineTo(-3, 21);
  bctx.closePath();
  bctx.fill();
  bctx.strokeStyle = skinCfg.rim;
  bctx.lineWidth = 0.85;
  bctx.stroke();

  // Cinder flames wreathing Lord of Cinder cloak
  if (skinCfg.cinder) {
    bctx.fillStyle = 'rgba(255,120,30,' + (0.42 + 0.25 * Math.sin(tt * 8)) + ')';
    bctx.beginPath();
    bctx.moveTo(-18, 12);
    bctx.quadraticCurveTo(-24, 0, -14, -10);
    bctx.quadraticCurveTo(-16, 4, -11, 16);
    bctx.closePath();
    bctx.fill();
  }

  // Greaves with cel-shaded highlight
  bctx.fillStyle = skinCfg.plateDark;
  rr(-8.5, 11, 6.2, 15.5, 2); bctx.fill();
  rr(2.3, 11, 6.2, 15.5, 2); bctx.fill();
  bctx.fillStyle = 'rgba(255,255,255,0.16)';
  bctx.fillRect(-7.5, 12, 2, 12);
  bctx.fillRect(3.3, 12, 2, 12);

  // Sculpted 2.5D torso armor / expedition coat
  const tg = bctx.createLinearGradient(-11, -15, 11, 13);
  tg.addColorStop(0, skinCfg.plateTop);
  tg.addColorStop(0.42, skinCfg.plateMid);
  tg.addColorStop(1, skinCfg.plateDark);
  bctx.fillStyle = tg;
  bctx.beginPath();
  bctx.moveTo(-11, -14);
  bctx.lineTo(11, -14);
  bctx.lineTo(9, 12);
  bctx.lineTo(-9, 12);
  bctx.closePath();
  bctx.fill();

  // Sharp cel-shaded chest shadow & metallic trim
  bctx.fillStyle = 'rgba(0,0,0,0.28)';
  bctx.beginPath();
  bctx.moveTo(1, -14);
  bctx.lineTo(11, -14);
  bctx.lineTo(9, 12);
  bctx.lineTo(-2, 12);
  bctx.closePath();
  bctx.fill();

  if (skinCfg.coat) {
    bctx.strokeStyle = skinCfg.trim;
    bctx.lineWidth = 1.4;
    bctx.beginPath();
    bctx.moveTo(-5, -14); bctx.lineTo(0, 2); bctx.lineTo(5, -14);
    bctx.stroke();
  } else {
    // Pauldron armor plates + diagonal chest strap
    bctx.fillStyle = skinCfg.plateTop;
    rr(-13, -15, 6, 8, 2.5); bctx.fill();
    rr(7, -15, 6, 8, 2.5); bctx.fill();
    bctx.strokeStyle = skinCfg.trim;
    bctx.lineWidth = 1.1;
    bctx.beginPath();
    bctx.moveTo(-9, -12); bctx.lineTo(8, 5);
    bctx.stroke();
  }

  bctx.strokeStyle = '#0B090E';
  bctx.lineWidth = 1.25;
  bctx.strokeRect(-9.5, -14, 19, 26);

  // Belt & talisman gem
  bctx.fillStyle = '#14101A';
  bctx.fillRect(-10, 6, 20, 3.6);
  bctx.fillStyle = RAR[ta.r][1];
  bctx.beginPath();
  bctx.arc(0, 7.8, 2.9, 0, 7);
  bctx.fill();

  // Head / Helm / Mask
  const hg = bctx.createRadialGradient(-3, -24, 2, 0, -22, 11.5);
  hg.addColorStop(0, skinCfg.plateTop);
  hg.addColorStop(0.55, skinCfg.plateMid);
  hg.addColorStop(1, skinCfg.plateDark);
  bctx.fillStyle = hg;
  bctx.beginPath();
  bctx.arc(0, -22, 9.6, 0, 7);
  bctx.fill();
  bctx.strokeStyle = skinCfg.rim;
  bctx.lineWidth = 1.1;
  bctx.stroke();

  if (skinCfg.cinder) {
    // Jagged Cinder Crown spikes
    bctx.fillStyle = '#FF7A28';
    for (let sp = -2; sp <= 2; sp++) {
      bctx.beginPath();
      bctx.moveTo(sp * 3.5 - 1.8, -29);
      bctx.lineTo(sp * 3.8, -36 - (sp % 2 === 0 ? 3 : 0));
      bctx.lineTo(sp * 3.5 + 1.8, -29);
      bctx.closePath();
      bctx.fill();
    }
  } else {
    // Tattered crest / plume
    bctx.fillStyle = skinCfg.cloakA;
    bctx.beginPath();
    bctx.moveTo(-2, -31);
    bctx.quadraticCurveTo(11, -38 + wv1 * 0.6, 14, -26);
    bctx.lineTo(3, -29);
    bctx.closePath();
    bctx.fill();
  }

  if (skinCfg.mask) {
    // Persona-style angular white domino mask
    bctx.fillStyle = '#F6EFEA';
    bctx.beginPath();
    bctx.moveTo(-7.5, -24.5);
    bctx.lineTo(0, -22.5);
    bctx.lineTo(7.5, -24.5);
    bctx.lineTo(6, -19.5);
    bctx.lineTo(0, -20.5);
    bctx.lineTo(-6, -19.5);
    bctx.closePath();
    bctx.fill();
  } else {
    bctx.fillStyle = '#0A080E';
    rr(-6.8, -24.2, 13.6, 3.6, 1.5);
    bctx.fill();
  }

  // Glowing eyes / visor embers
  bctx.fillStyle = skinCfg.visor;
  bctx.beginPath();
  bctx.arc(-3, -22.3, 1.35, 0, 7);
  bctx.arc(3, -22.3, 1.35, 0, 7);
  bctx.fill();

  // Expressive Weapon Arm & Runic Blade
  let ang = guardPose ? -1.85 + 0.04 * Math.sin(tt * 7) : (-1.05 + 0.05 * Math.sin(tt * 3));
  if (anim === 'atk') {
    const e = Math.min(1, t);
    ang = -2.5 + 3.25 * (1 - (1 - e) * (1 - e));
  }
  if (anim === 'par') ang = -1.65 + 0.1 * Math.sin(t * 36);

  bctx.save();
  bctx.translate(guardPose ? 6 : 8, guardPose ? -6 : -8);
  bctx.rotate(ang);
  bctx.fillStyle = skinCfg.plateMid;
  rr(0, -2.6, 12, 5.2, 2); bctx.fill();
  if (sk === 'phantom_duelist') {
    bctx.fillStyle = '#D9233C';
    rr(6, -2.7, 5, 5.4, 1.5); bctx.fill();
  }
  bctx.fillStyle = skinCfg.hilt;
  rr(10, -5.8, 3.2, 11.6, 1.2); bctx.fill();

  if (sk === 'expedition_lumiere') {
    // Lumiere lantern pommel glow
    bctx.fillStyle = '#7FE8FF';
    bctx.beginPath();
    bctx.arc(11.5, 7, 2.4, 0, 7);
    bctx.fill();
  }

  const blG = bctx.createLinearGradient(13, -2.5, 48, 2.5);
  blG.addColorStop(0, '#FFFFFF');
  blG.addColorStop(0.45, skinCfg.blade);
  blG.addColorStop(1, '#7A8698');
  bctx.fillStyle = blG;
  bctx.beginPath();
  bctx.moveTo(13, -2.4);
  if (sk === 'phantom_duelist') {
    bctx.quadraticCurveTo(32, -4.5, 48, -0.5);
    bctx.quadraticCurveTo(32, 0.5, 13, 2.0);
  } else {
    bctx.lineTo(43, -1.1);
    bctx.lineTo(49, 0);
    bctx.lineTo(43, 1.1);
    bctx.lineTo(13, 2.4);
  }
  bctx.closePath();
  bctx.fill();

  // Glowing runic blade core
  bctx.strokeStyle = skinCfg.visor;
  bctx.lineWidth = 1.1;
  bctx.beginPath();
  bctx.moveTo(16, 0);
  bctx.lineTo(39, 0);
  bctx.stroke();
  bctx.restore();

  if (anim === 'atk') {
    bctx.strokeStyle = 'rgba(255,226,160,' + (1 - t) * 0.90 + ')';
    bctx.lineWidth = 5;
    bctx.lineCap = 'round';
    bctx.beginPath();
    bctx.arc(8, -8, 40, -2.5, ang);
    bctx.stroke();
    bctx.strokeStyle = skinCfg.trim;
    bctx.lineWidth = 2.2;
    bctx.beginPath();
    bctx.arc(8, -8, 44, -2.35, ang);
    bctx.stroke();
  }
  if (anim === 'par') {
    const px = 8 + Math.cos(ang) * 44, py = -8 + Math.sin(ang) * 44;
    bctx.fillStyle = 'rgba(255,255,255,' + (1 - t) + ')';
    bctx.beginPath();
    bctx.arc(px, py, 3 + 6 * (1 - t), 0, 7);
    bctx.fill();
    bctx.strokeStyle = 'rgba(255,216,74,' + (1 - t) + ')';
    bctx.lineWidth = 2;
    bctx.beginPath();
    bctx.arc(px, py, 7 + 16 * t, 0, 7);
    bctx.stroke();
  }
  if (anim === 'hurt') {
    bctx.fillStyle = 'rgba(213,54,75,' + 0.45 * (1 - t) + ')';
    rr(-12, -32, 24, 60, 8);
    bctx.fill();
  }
  bctx.restore();
}

function drawSorceress(x, y, s) {
  bctx.save();
  bctx.translate(x, y + Math.sin(tt * 2) * 1.4);
  bctx.scale(s, s);

  const aura = bctx.createRadialGradient(0, -6, 3, 0, -6, 34);
  aura.addColorStop(0, 'rgba(130,68,210,0.34)');
  aura.addColorStop(1, 'rgba(30,14,48,0)');
  bctx.fillStyle = aura;
  bctx.beginPath();
  bctx.arc(0, -6, 34, 0, 7);
  bctx.fill();

  bctx.fillStyle = 'rgba(0,0,0,0.48)';
  bctx.beginPath();
  bctx.ellipse(0, 28, 17, 4.5, 0, 0, 7);
  bctx.fill();

  const vg = bctx.createLinearGradient(-22, -16, 12, 26);
  vg.addColorStop(0, '#5E3888');
  vg.addColorStop(0.55, '#2E1B46');
  vg.addColorStop(1, '#140C1E');
  bctx.fillStyle = vg;
  bctx.beginPath();
  bctx.moveTo(-5, -20);
  bctx.quadraticCurveTo(-24, 0, -25, 25 + Math.sin(tt * 3.5) * 2.2);
  bctx.lineTo(12, 26);
  bctx.quadraticCurveTo(10, 4, 6, -16);
  bctx.closePath();
  bctx.fill();
  bctx.strokeStyle = 'rgba(181,140,255,0.28)';
  bctx.lineWidth = 1;
  bctx.stroke();

  const bg = bctx.createLinearGradient(-8, -14, 9, 18);
  bg.addColorStop(0, '#4E306E');
  bg.addColorStop(1, '#1D132B');
  bctx.fillStyle = bg;
  bctx.beginPath();
  bctx.moveTo(-7, -14);
  bctx.lineTo(7, -14);
  bctx.lineTo(10, 24);
  bctx.lineTo(-10, 24);
  bctx.closePath();
  bctx.fill();

  bctx.fillStyle = '#7E56B0';
  bctx.fillRect(-7, 2, 14, 3);

  bctx.fillStyle = '#181122';
  bctx.beginPath();
  bctx.arc(0, -20, 8.5, 0, 7);
  bctx.fill();

  const hg = bctx.createLinearGradient(-12, -39, 12, -16);
  hg.addColorStop(0, '#784BA8');
  hg.addColorStop(1, '#26173A');
  bctx.fillStyle = hg;
  bctx.beginPath();
  bctx.moveTo(-13, -18);
  bctx.quadraticCurveTo(-6, -34, 4, -40);
  bctx.quadraticCurveTo(8, -28, 13, -18);
  bctx.quadraticCurveTo(0, -14, -13, -18);
  bctx.closePath();
  bctx.fill();

  bctx.fillStyle = 'rgba(160,120,255,0.65)';
  bctx.beginPath();
  bctx.arc(-2.6, -19.5, 1.1, 0, 7);
  bctx.arc(2.6, -19.5, 1.1, 0, 7);
  bctx.fill();

  bctx.save();
  bctx.translate(12, -2);
  bctx.rotate(0.14);
  bctx.fillStyle = '#3B2B4E';
  rr(-1.8, -24, 3.6, 52, 1.5);
  bctx.fill();
  bctx.strokeStyle = '#7A5E9E';
  bctx.lineWidth = 1.2;
  bctx.beginPath();
  bctx.arc(0, -29, 6.5, 0, 7);
  bctx.stroke();
  const cg = bctx.createRadialGradient(-1.5, -30.5, 1, 0, -29, 5.2);
  cg.addColorStop(0, '#5E467A');
  cg.addColorStop(1, '#171022');
  bctx.fillStyle = cg;
  bctx.beginPath();
  bctx.arc(0, -29, 5.2, 0, 7);
  bctx.fill();
  bctx.restore();

  bctx.restore();
}

function drawExecutioner(x, y, s) {
  bctx.save();
  bctx.translate(x, y + Math.sin(tt * 1.6) * 1.1);
  bctx.scale(s, s);

  bctx.fillStyle = 'rgba(0,0,0,0.54)';
  bctx.beginPath();
  bctx.ellipse(0, 28, 22, 5.5, 0, 0, 7);
  bctx.fill();

  bctx.fillStyle = '#1D1416';
  bctx.beginPath();
  bctx.moveTo(-12, -16);
  bctx.lineTo(-22, 24);
  bctx.lineTo(14, 24);
  bctx.lineTo(12, -16);
  bctx.closePath();
  bctx.fill();

  bctx.fillStyle = '#2B2224';
  rr(-11, 11, 8, 16, 2); bctx.fill();
  rr(3, 11, 8, 16, 2); bctx.fill();

  const tg = bctx.createLinearGradient(-15, -16, 15, 13);
  tg.addColorStop(0, '#6B544E');
  tg.addColorStop(0.5, '#3E2D2D');
  tg.addColorStop(1, '#1E1517');
  bctx.fillStyle = tg;
  rr(-14, -15, 28, 28, 4);
  bctx.fill();
  bctx.strokeStyle = 'rgba(210,130,90,0.28)';
  bctx.lineWidth = 1;
  bctx.stroke();

  bctx.fillStyle = '#4E3936';
  rr(-19, -17, 9, 11, 3); bctx.fill();
  rr(10, -17, 9, 11, 3); bctx.fill();

  const hg = bctx.createLinearGradient(-9, -35, 9, -15);
  hg.addColorStop(0, '#6E5B58');
  hg.addColorStop(1, '#261D1E');
  bctx.fillStyle = hg;
  rr(-9, -34, 18, 19, 2);
  bctx.fill();
  bctx.strokeStyle = '#8C6252';
  bctx.lineWidth = 1;
  bctx.stroke();

  bctx.fillStyle = '#0D090B';
  rr(-6, -27, 12, 3, 1);
  bctx.fill();
  bctx.fillStyle = 'rgba(255,150,70,0.72)';
  bctx.fillRect(-4, -26.2, 2.5, 1.6);
  bctx.fillRect(1.5, -26.2, 2.5, 1.6);

  bctx.save();
  bctx.translate(17, 2);
  bctx.rotate(-0.10);
  bctx.fillStyle = '#382520';
  rr(-2, -32, 4, 58, 1.5);
  bctx.fill();

  const axG = bctx.createLinearGradient(-16, -32, 10, -10);
  axG.addColorStop(0, '#7C6864');
  axG.addColorStop(0.5, '#4A3634');
  axG.addColorStop(1, '#291D1D');
  bctx.fillStyle = axG;
  bctx.beginPath();
  bctx.moveTo(-2, -30);
  bctx.lineTo(-16, -35);
  bctx.quadraticCurveTo(-20, -21, -15, -8);
  bctx.lineTo(-2, -14);
  bctx.closePath();
  bctx.fill();
  bctx.strokeStyle = '#9C5C42';
  bctx.lineWidth = 1.2;
  bctx.stroke();
  bctx.restore();

  bctx.restore();
}

function drawPadlock(cx, cy, s) {
  bctx.save();
  bctx.translate(cx, cy);
  bctx.scale(s, s);

  const bg = bctx.createRadialGradient(0, 0, 2, 0, 0, 22);
  bg.addColorStop(0, 'rgba(10,8,14,0.85)');
  bg.addColorStop(1, 'rgba(10,8,14,0)');
  bctx.fillStyle = bg;
  bctx.beginPath();
  bctx.arc(0, 0, 22, 0, 7);
  bctx.fill();

  bctx.strokeStyle = '#E7BF62';
  bctx.lineWidth = 3.2;
  bctx.beginPath();
  bctx.arc(0, -6, 6.5, Math.PI, 0);
  bctx.lineTo(6.5, -1);
  bctx.moveTo(-6.5, -6);
  bctx.lineTo(-6.5, -1);
  bctx.stroke();

  const lg = bctx.createLinearGradient(-10, -2, 10, 12);
  lg.addColorStop(0, '#FFE49E');
  lg.addColorStop(0.5, '#D49E3A');
  lg.addColorStop(1, '#785216');
  bctx.fillStyle = lg;
  rr(-10, -2, 20, 15, 3.5);
  bctx.fill();
  bctx.strokeStyle = '#FFF0BE';
  bctx.lineWidth = 1;
  bctx.stroke();

  bctx.fillStyle = '#18121A';
  bctx.beginPath();
  bctx.arc(0, 3.8, 2.3, 0, 7);
  bctx.fill();
  bctx.fillRect(-1.1, 4.8, 2.2, 4.6);

  bctx.restore();
}

function drawFoe(e, x, y, s, telegraph, swing, bladeFlash) {
  const k = e.k, enr = e.phase2 || e.hp < e.max * 0.5, z = s * (e.sz || 1);
  const spriteKey = e.id === 'hollow_warden' ? 'boss1' : (e.id === 'pale_painter' ? 'boss2' : (e.id === 'oni_warlord' ? 'boss3' : null));
  const hitFlash = typeof bossHit === 'number' && bossHit > 0.25 ? (bossHit - 0.25) / 0.75 : 0;

  if (spriteKey && SPRITES[spriteKey] && SPRITES[spriteKey].loaded) {
    const lungeX = swing > 0 ? -14 * z * swing : (telegraph > 0 ? 7 * z * telegraph : 0);
    const rot = swing > 0 ? -0.12 * swing : (telegraph > 0 ? 0.08 * telegraph : 0);
    drawSpriteHybrid(SPRITES[spriteKey], x, y + 4 * s, 68 * z, {
      offX: lungeX,
      rot,
      hurtFlash: hitFlash,
      rimGlow: enr ? 0.7 : 0,
      rimCol: '#FF4A3A',
      footGlowCol: enr ? 'rgba(255,64,40,0.34)' : 'rgba(165,98,225,0.24)'
    });
    if (bladeFlash > 0) {
      const bf = Math.min(1, bladeFlash);
      const fx = x - 26 * z, fy = y - 10 * z;
      const flR = (14 + bf * 24) * z;
      bctx.save();
      bctx.globalCompositeOperation = 'lighter';
      const sg = bctx.createRadialGradient(fx, fy, 1, fx, fy, flR);
      sg.addColorStop(0, '#FFFFFF');
      sg.addColorStop(0.35, '#FFE87A');
      sg.addColorStop(1, 'rgba(255,140,40,0)');
      bctx.fillStyle = sg;
      bctx.beginPath(); bctx.arc(fx, fy, flR, 0, 7); bctx.fill();
      bctx.restore();
    }
    return;
  }

  const lunge = swing > 0 ? -9 * swing : (telegraph > 0 ? 5 * telegraph : 0);
  bctx.save();
  bctx.translate(x + lunge, y + Math.sin(tt * 1.8) * 1.6);
  bctx.scale(z, z * (1 + Math.sin(tt * 2.2) * 0.02));

  // Dynamic foot glow pool + ground contact shadow
  const fPool = bctx.createRadialGradient(0, 30, 3, 0, 30, 30);
  fPool.addColorStop(0, enr ? 'rgba(255,68,48,0.26)' : 'rgba(155,82,215,0.20)');
  fPool.addColorStop(1, 'rgba(0,0,0,0)');
  bctx.fillStyle = fPool;
  bctx.beginPath();
  bctx.ellipse(0, 30, 30, 8, 0, 0, 7);
  bctx.fill();

  bctx.fillStyle = 'rgba(0,0,0,0.48)';
  bctx.beginPath();
  bctx.ellipse(0, 31, 22, 5.5, 0, 0, 7);
  bctx.fill();

  const ar = 44 + (enr ? 12 : 0), a2 = enr ? '#FF2A2A' : e.au;
  const g = bctx.createRadialGradient(0, 0, 4, 0, 0, ar);
  g.addColorStop(0, a2 + (enr ? '88' : '44'));
  g.addColorStop(1, a2 + '00');
  bctx.fillStyle = g;
  bctx.beginPath();
  bctx.arc(0, 0, ar, 0, 7);
  bctx.fill();

  if (e.wing) {
    bctx.fillStyle = e.c;
    for (const sg of [-1, 1]) {
      bctx.beginPath();
      bctx.moveTo(sg * 8, -4);
      bctx.quadraticCurveTo(sg * 42, -32 + Math.sin(tt * 2) * 4, sg * 36, 12);
      bctx.lineTo(sg * 12, 16);
      bctx.closePath();
      bctx.fill();
    }
  }

  const bx = k === 'b' ? -18 : 0, by = k === 'b' ? 8 : -8, hr = k === 'a' ? 14 : 12;
  const bodyG = bctx.createLinearGradient(-20, 0, 20, 30);
  bodyG.addColorStop(0, e.c);
  bodyG.addColorStop(1, '#100C14');
  bctx.fillStyle = bodyG;

  if (k === 'h') {
    bctx.beginPath();
    bctx.moveTo(-11, 0); bctx.lineTo(11, 0); bctx.lineTo(19, 30); bctx.lineTo(-19, 30);
    bctx.closePath();
    bctx.fill();
    if (e.d) { bctx.fillStyle = e.d; rr(-11, 10, 22, 4, 2); bctx.fill(); }
  } else if (k === 'a') {
    rr(-21, 2, 42, 27, 7); bctx.fill();
    bctx.strokeStyle = enr ? 'rgba(255,140,80,0.35)' : 'rgba(255,255,255,0.16)';
    bctx.lineWidth = 1.1;
    bctx.stroke();
    bctx.fillStyle = e.d || e.hd;
    bctx.beginPath();
    bctx.arc(-21, 6, 7.5, 0, 7);
    bctx.arc(21, 6, 7.5, 0, 7);
    bctx.fill();
  } else if (k === 'b') {
    bctx.beginPath();
    bctx.ellipse(4, 17, 21, 10, 0, 0, 7);
    bctx.fill();
    for (const lx of [-12, -2, 10, 18]) {
      rr(lx, 23, 4.5, 9, 2); bctx.fill();
    }
  } else {
    bctx.beginPath();
    bctx.moveTo(-15, 0); bctx.lineTo(15, 0);
    for (let i = 4; i >= 0; i--) bctx.lineTo(-16 + i * 8, 30 + (i % 2 ? 5 : -2));
    bctx.closePath();
    bctx.fill();
  }

  // Boss-Specific Signature Body Silhouettes (2-Phase Act I Bosses)
  if (e.id === 'hollow_warden') {
    // Swinging Soul-Lantern hanging from Warden's right chain
    const sw = Math.sin(tt * 3.1) * 4;
    bctx.strokeStyle = '#9A92A8';
    bctx.lineWidth = 1.4;
    bctx.beginPath();
    bctx.moveTo(20, 4);
    bctx.lineTo(25 + sw * 0.5, 16);
    bctx.stroke();
    bctx.fillStyle = '#201B26';
    rr(20 + sw * 0.5, 15, 10, 13, 2);
    bctx.fill();
    bctx.strokeStyle = enr ? '#FF5A3A' : '#3AC8FF';
    bctx.stroke();
    bctx.fillStyle = enr ? '#FF7A48' : '#7FE8FF';
    bctx.beginPath();
    bctx.arc(25 + sw * 0.5, 21.5, 3, 0, 7);
    bctx.fill();
  } else if (e.id === 'oni_warlord') {
    // Twin katana across back (drawn & blazing on Phase II)
    bctx.save();
    bctx.translate(21, 10);
    bctx.rotate(enr ? -0.45 + 0.08 * Math.sin(tt * 6) : 0.42);
    bctx.fillStyle = enr ? '#FFB84A' : '#CBD5E1';
    rr(-1.5, -36, 3, 34, 1);
    bctx.fill();
    bctx.fillStyle = '#B82C3C';
    rr(-5, -4, 10, 2.5, 1);
    bctx.fill();
    bctx.restore();
  }

  const hG = bctx.createRadialGradient(bx - 3, by - 4, 2, bx, by, hr);
  hG.addColorStop(0, e.hd);
  hG.addColorStop(1, '#1A1420');
  bctx.fillStyle = hG;
  bctx.beginPath();
  bctx.arc(bx, by, hr, 0, 7);
  bctx.fill();

  if (e.id === 'pale_painter') {
    // Split chiaroscuro porcelain mask (ivory left, obsidian void right, golden fracture)
    bctx.fillStyle = '#120E18';
    bctx.beginPath();
    bctx.arc(bx, by, hr, -Math.PI / 2, Math.PI / 2);
    bctx.closePath();
    bctx.fill();
    bctx.strokeStyle = '#FFD84A';
    bctx.lineWidth = 1.2;
    bctx.beginPath();
    bctx.moveTo(bx, by - hr);
    bctx.lineTo(bx - 2, by - 2);
    bctx.lineTo(bx + 2, by + 4);
    bctx.lineTo(bx, by + hr);
    bctx.stroke();
  } else if (e.id === 'hollow_warden') {
    // Barred iron jailer cage helm
    bctx.strokeStyle = '#6A6174';
    bctx.lineWidth = 1.3;
    for (let bar = -8; bar <= 8; bar += 4) {
      bctx.beginPath();
      bctx.moveTo(bx + bar, by - hr + 2);
      bctx.lineTo(bx + bar, by + hr - 2);
      bctx.stroke();
    }
  }

  if (e.hood) {
    bctx.fillStyle = e.c;
    bctx.beginPath();
    bctx.moveTo(bx - hr - 3, by + hr);
    bctx.quadraticCurveTo(bx, by - hr - 12, bx + hr + 3, by + hr);
    bctx.closePath();
    bctx.fill();
  }
  bctx.fillStyle = '#0C0910';
  rr(bx - hr * 0.65, by - 2.5, hr * 1.3, 5, 2);
  bctx.fill();

  bctx.save();
  bctx.shadowColor = e.ey;
  bctx.shadowBlur = 6;
  bctx.fillStyle = e.ey;
  bctx.beginPath();
  bctx.arc(bx - 4, by, 1.8, 0, 7);
  bctx.arc(bx + 4, by, 1.8, 0, 7);
  bctx.fill();
  bctx.restore();

  if (e.hn) {
    bctx.fillStyle = '#ECE0B6';
    for (const sg of [-1, 1]) {
      bctx.beginPath();
      bctx.moveTo(bx + sg * hr * 0.55, by - hr * 0.6);
      bctx.quadraticCurveTo(bx + sg * (hr + 10), by - hr - 8, bx + sg * (hr + 5), by - hr - 22);
      bctx.lineTo(bx + sg * hr * 0.25, by - hr * 0.9);
      bctx.closePath();
      bctx.fill();
    }
  }
  if (e.cr) {
    bctx.fillStyle = e.d || '#FFB020';
    for (let i = 0; i < e.cr; i++) {
      const cx = bx + (i - (e.cr - 1) / 2) * 5.5;
      bctx.beginPath();
      bctx.moveTo(cx - 2.8, by - hr + 2);
      bctx.lineTo(cx, by - hr - 8 - (i % 2 ? 0 : 4));
      bctx.lineTo(cx + 2.8, by - hr + 2);
      bctx.closePath();
      bctx.fill();
    }
  }

  // Weapon with raised tension pullback & Clair Obscur 0.22s runic blade flash
  bctx.save();
  bctx.translate(k === 'b' ? -8 : -21, 14);
  const baseRot = telegraph > 0 ? 0.62 * telegraph : (swing > 0 ? -1.45 * swing : Math.sin(tt * 2) * 0.07);
  bctx.rotate(baseRot);
  const w = e.wp;
  let tipX = 0, tipY = -36;
  if (e.id === 'pale_painter') {
    // Giant ink-dripping chiaroscuro brush
    bctx.fillStyle = '#4A3628';
    rr(-1.6, -34, 3.2, 42, 1); bctx.fill();
    bctx.fillStyle = '#E8DCC8';
    rr(-3, -36, 6, 4, 1); bctx.fill();
    bctx.fillStyle = '#140F1C';
    bctx.beginPath();
    bctx.moveTo(-4, -36);
    bctx.quadraticCurveTo(0, -52, 4, -36);
    bctx.closePath();
    bctx.fill();
    bctx.fillStyle = '#B58CFF';
    bctx.beginPath();
    bctx.arc(0, -47, 2.2, 0, 7);
    bctx.fill();
    tipY = -45;
  } else if (w === 'sword') {
    bctx.fillStyle = '#DCE8F4';
    rr(-1.8, -38, 3.6, 36, 1.5); bctx.fill();
    bctx.fillStyle = '#8A7A5A';
    rr(-6, -4, 12, 3, 1); bctx.fill();
    tipY = -36;
  } else if (w === 'spear') {
    bctx.fillStyle = '#8A5A2B';
    rr(-1.2, -40, 2.4, 48, 1); bctx.fill();
    bctx.fillStyle = '#DCE8F4';
    bctx.beginPath();
    bctx.moveTo(0, -48); bctx.lineTo(-3.5, -38); bctx.lineTo(3.5, -38);
    bctx.closePath(); bctx.fill();
    tipY = -44;
  } else if (w === 'staff') {
    bctx.fillStyle = '#8A5A2B';
    rr(-1.5, -36, 3, 44, 1); bctx.fill();
    bctx.save();
    bctx.shadowColor = e.au;
    bctx.shadowBlur = 10;
    bctx.fillStyle = e.au;
    bctx.beginPath();
    bctx.arc(0, -39, 4.8, 0, 7);
    bctx.fill();
    bctx.restore();
    tipY = -39;
  } else if (w === 'axe') {
    bctx.fillStyle = '#6A4A2B';
    rr(-1.5, -34, 3, 40, 1); bctx.fill();
    bctx.fillStyle = '#C8C8D4';
    bctx.beginPath();
    bctx.moveTo(-1, -36);
    bctx.quadraticCurveTo(-18, -32, -14, -16);
    bctx.lineTo(-1, -24);
    bctx.closePath();
    bctx.fill();
    tipX = -8; tipY = -28;
  } else if (w === 'claws') {
    bctx.fillStyle = '#E8E0D0';
    for (let i = -1; i <= 1; i++) {
      bctx.beginPath();
      bctx.moveTo(i * 4 - 1, 0); bctx.lineTo(i * 4.5, -16); bctx.lineTo(i * 4 + 1.2, 0);
      bctx.fill();
    }
    tipY = -15;
  }

  if (bladeFlash > 0) {
    const bf = Math.min(1, bladeFlash);
    const flR = 12 + bf * 22;
    bctx.save();
    bctx.globalCompositeOperation = 'lighter';
    const sg = bctx.createRadialGradient(tipX, tipY, 1, tipX, tipY, flR);
    sg.addColorStop(0, '#FFFFFF');
    sg.addColorStop(0.35, '#FFE87A');
    sg.addColorStop(0.7, 'rgba(255,140,40,0.45)');
    sg.addColorStop(1, 'rgba(255,140,40,0)');
    bctx.fillStyle = sg;
    bctx.beginPath();
    bctx.arc(tipX, tipY, flR, 0, 7);
    bctx.fill();
    bctx.strokeStyle = 'rgba(255,250,210,' + bf + ')';
    bctx.lineWidth = 2.2;
    bctx.beginPath();
    bctx.moveTo(tipX - flR * 1.1, tipY); bctx.lineTo(tipX + flR * 1.1, tipY);
    bctx.moveTo(tipX, tipY - flR * 1.1); bctx.lineTo(tipX, tipY + flR * 1.1);
    bctx.stroke();
    bctx.restore();
  } else if (telegraph > 0.25) {
    const spR = 5 + telegraph * 10;
    const sg = bctx.createRadialGradient(tipX, tipY, 1, tipX, tipY, spR);
    sg.addColorStop(0, '#FFF8D6');
    sg.addColorStop(0.45, '#FFB84A');
    sg.addColorStop(1, 'rgba(255,140,40,0)');
    bctx.fillStyle = sg;
    bctx.beginPath();
    bctx.arc(tipX, tipY, spR, 0, 7);
    bctx.fill();
  }
  bctx.restore();
  if (hitFlash > 0.05) {
    bctx.fillStyle = 'rgba(255,255,255,' + (0.45 * hitFlash) + ')';
    bctx.beginPath();
    bctx.arc(0, 4, 24, 0, 7);
    bctx.fill();
  }
  bctx.restore();
}

// ---------- Unique Emblems for Every Relic & Equipment Item ----------
function drawRelicIcon(id, cx, cy, s) {
  bctx.save();
  bctx.translate(cx, cy);
  bctx.scale(s, s);
  bctx.fillStyle = 'rgba(18,14,24,0.92)';
  bctx.beginPath(); bctx.arc(0, 0, 14, 0, 7); bctx.fill();
  bctx.strokeStyle = 'rgba(218,184,110,0.55)';
  bctx.lineWidth = 1.2;
  bctx.stroke();

  if (id === 'thorns_of_ash') {
    bctx.fillStyle = '#4A3E4C';
    bctx.beginPath(); bctx.moveTo(0, -9); bctx.lineTo(7, -3); bctx.lineTo(5, 7); bctx.lineTo(0, 10); bctx.lineTo(-5, 7); bctx.lineTo(-7, -3); bctx.closePath(); bctx.fill();
    bctx.strokeStyle = '#FF7A28'; bctx.lineWidth = 1.6;
    bctx.beginPath();
    bctx.moveTo(-9, -6); bctx.lineTo(-4, -2);
    bctx.moveTo(9, -6); bctx.lineTo(4, -2);
    bctx.moveTo(-8, 5); bctx.lineTo(-3, 2);
    bctx.moveTo(8, 5); bctx.lineTo(3, 2);
    bctx.stroke();
  } else if (id === 'iron_bastion') {
    bctx.fillStyle = '#5C6D82';
    bctx.beginPath(); bctx.moveTo(-8, -8); bctx.lineTo(8, -8); bctx.lineTo(7, 3); bctx.lineTo(0, 10); bctx.lineTo(-7, 3); bctx.closePath(); bctx.fill();
    bctx.strokeStyle = '#E7BF62'; bctx.lineWidth = 1.8;
    bctx.beginPath(); bctx.moveTo(0, -7); bctx.lineTo(0, 8); bctx.moveTo(-6, -2); bctx.lineTo(6, -2); bctx.stroke();
  } else if (id === 'executioners_edge') {
    bctx.save();
    bctx.rotate(-0.6);
    bctx.fillStyle = '#D8DDE6';
    bctx.beginPath(); bctx.moveTo(-2, 8); bctx.lineTo(-2, -10); bctx.lineTo(3.5, -8); bctx.lineTo(2, 8); bctx.closePath(); bctx.fill();
    bctx.fillStyle = '#D9233C';
    bctx.fillRect(-1.5, -7, 3, 7);
    bctx.fillStyle = '#E7BF62';
    bctx.fillRect(-4.5, 6, 9, 2);
    bctx.restore();
  } else if (id === 'mirror_shard') {
    const mg = bctx.createLinearGradient(-7, -9, 7, 9);
    mg.addColorStop(0, '#E8FBFF'); mg.addColorStop(0.5, '#5AB0FF'); mg.addColorStop(1, '#1F4B88');
    bctx.fillStyle = mg;
    bctx.beginPath(); bctx.moveTo(-2, -10); bctx.lineTo(7, -3); bctx.lineTo(3, 9); bctx.lineTo(-6, 4); bctx.closePath(); bctx.fill();
    bctx.strokeStyle = '#FFFFFF'; bctx.lineWidth = 1; bctx.stroke();
  } else if (id === 'prism_lens') {
    const pg = bctx.createLinearGradient(-8, -8, 8, 8);
    pg.addColorStop(0, '#7FE8FF'); pg.addColorStop(0.5, '#FFF4DE'); pg.addColorStop(1, '#C78AFF');
    bctx.fillStyle = pg;
    bctx.beginPath();
    bctx.moveTo(0, -10); bctx.lineTo(8, -2); bctx.lineTo(4, 9); bctx.lineTo(-6, 7); bctx.lineTo(-8, -3);
    bctx.closePath(); bctx.fill();
  } else if (id === 'volatile_core') {
    const vg = bctx.createRadialGradient(0, 0, 1, 0, 0, 9);
    vg.addColorStop(0, '#FFF4DE'); vg.addColorStop(0.45, '#FF5A2A'); vg.addColorStop(1, '#8C1B28');
    bctx.fillStyle = vg;
    bctx.beginPath(); bctx.arc(0, 0, 7.5, 0, 7); bctx.fill();
    bctx.strokeStyle = '#FFD84A'; bctx.lineWidth = 1.2;
    bctx.beginPath(); bctx.ellipse(0, 0, 10, 4.2, 0.55, 0, 7); bctx.stroke();
  } else {
    // soul_siphon
    bctx.strokeStyle = '#7FE8FF'; bctx.lineWidth = 2;
    bctx.beginPath(); bctx.arc(0, 0, 7.5, 0.4, 5.2); bctx.stroke();
    bctx.fillStyle = '#FFD84A';
    bctx.beginPath(); bctx.arc(0, 0, 3.2, 0, 7); bctx.fill();
    bctx.fillStyle = '#3AC8FF';
    bctx.beginPath(); bctx.arc(6.5, -3.5, 2, 0, 7); bctx.fill();
  }
  bctx.restore();
}

function drawItemIcon(it, cx, cy, s) {
  bctx.save();
  bctx.translate(cx, cy);
  bctx.scale(s, s);
  const rc = RAR[it.r] ? RAR[it.r][1] : '#B5A9A0';
  bctx.fillStyle = 'rgba(16,12,22,0.94)';
  rr(-14, -14, 28, 28, 6); bctx.fill();
  bctx.strokeStyle = rc; bctx.lineWidth = 1.2; bctx.stroke();

  if (it.s === 0) {
    // Weapon blades
    bctx.rotate(-0.65);
    bctx.fillStyle = it.id === 'w0' ? '#9C7E70' : rc;
    bctx.beginPath();
    if (it.id === 'w3') {
      bctx.moveTo(-2, 7); bctx.lineTo(-2, -10); bctx.lineTo(6, -8); bctx.lineTo(4, 2); bctx.lineTo(1, 7);
    } else {
      bctx.moveTo(-1.5, 7); bctx.lineTo(-1.2, -10); bctx.lineTo(0, -12); bctx.lineTo(1.5, -9); bctx.lineTo(1.5, 7);
    }
    bctx.closePath(); bctx.fill();
    bctx.fillStyle = '#C8A054'; bctx.fillRect(-4, 5, 8, 2);
  } else if (it.s === 1) {
    // Armor chestplate silhouettes
    bctx.fillStyle = it.id === 'a0' ? '#584E5C' : rc;
    bctx.beginPath();
    bctx.moveTo(-8, -7); bctx.lineTo(-3, -9); bctx.lineTo(0, -6); bctx.lineTo(3, -9); bctx.lineTo(8, -7);
    bctx.lineTo(7, 8); bctx.lineTo(0, 10); bctx.lineTo(-7, 8);
    bctx.closePath(); bctx.fill();
    bctx.strokeStyle = 'rgba(255,255,255,0.28)'; bctx.lineWidth = 1; bctx.stroke();
  } else {
    // 4 Build Starter Talismans
    if (it.id === 't0') {
      // Aegis Crest (Ward Shield)
      bctx.fillStyle = '#3AC8FF';
      bctx.beginPath(); bctx.moveTo(-7, -7); bctx.lineTo(7, -7); bctx.lineTo(6, 3); bctx.lineTo(0, 9); bctx.lineTo(-6, 3); bctx.closePath(); bctx.fill();
      bctx.strokeStyle = '#FFE57F'; bctx.lineWidth = 1.4; bctx.stroke();
      bctx.fillStyle = '#FFF4DE'; bctx.beginPath(); bctx.arc(0, -1, 2.2, 0, 7); bctx.fill();
    } else if (it.id === 't1') {
      // Blood Chalice
      bctx.fillStyle = '#D4A84E';
      bctx.beginPath();
      bctx.moveTo(-7, -7); bctx.lineTo(7, -7); bctx.quadraticCurveTo(6, 2, 0, 3); bctx.quadraticCurveTo(-6, 2, -7, -7);
      bctx.fill();
      bctx.fillRect(-1.5, 2, 3, 6);
      bctx.fillRect(-5, 7, 10, 2);
      bctx.fillStyle = '#D9233C';
      bctx.fillRect(-5, -5.5, 10, 3);
    } else if (it.id === 't2') {
      // Cinder Ring
      bctx.strokeStyle = '#FFD84A'; bctx.lineWidth = 2.6;
      bctx.beginPath(); bctx.arc(0, 2, 6.2, 0, 7); bctx.stroke();
      bctx.fillStyle = '#FF5A2A';
      bctx.beginPath(); bctx.moveTo(0, -9); bctx.lineTo(4, -5); bctx.lineTo(0, -1); bctx.lineTo(-4, -5); bctx.closePath(); bctx.fill();
    } else {
      // Ashen Crown
      bctx.fillStyle = '#E7BF62';
      bctx.beginPath();
      bctx.moveTo(-8, 6); bctx.lineTo(-8, -4); bctx.lineTo(-3.5, 0); bctx.lineTo(0, -8); bctx.lineTo(3.5, 0); bctx.lineTo(8, -4); bctx.lineTo(8, 6);
      bctx.closePath(); bctx.fill();
      bctx.fillStyle = '#FF3D55';
      bctx.beginPath(); bctx.arc(0, 2, 2.2, 0, 7); bctx.fill();
    }
  }
  bctx.restore();
}

// ---------- Screens (Bilingual EN default / PT-PT) ----------
function splashScreen() {
  const S = L.S || 1;
  if (splashT < 1.8) {
    bctx.fillStyle = '#070609';
    bctx.fillRect(0, 0, W, H);
    for (const m of ash) {
      bctx.globalAlpha = 0.28 + 0.32 * Math.sin(tt * 2 + m.ph);
      bctx.fillStyle = m.o ? '#FF8A2A' : '#788094';
      bctx.beginPath();
      bctx.arc(m.x * W, m.y * H, m.s, 0, 7);
      bctx.fill();
    }
    bctx.globalAlpha = 1;
    const fade = Math.min(1, splashT / 0.9);
    drawEmblemEE(W / 2, H * 0.41, Math.min(54, H * 0.12), fade);
    bctx.globalAlpha = fade;
    T('EE', W / 2, H * 0.61, Math.min(44, H * 0.088), '#FFF4DE', 800, 'center', true, 7);
    T('EIGHTH EMBER', W / 2, H * 0.69, Math.min(15, H * 0.032), '#A9A0AE', 600, 'center', true, 3.5);
    bctx.globalAlpha = 1;
  } else {
    const p = Math.min(1, (splashT - 1.8) / 1.3);
    const e = 1 - Math.pow(1 - p, 3);
    const zoom = 3.1 - 2.1 * e;
    drawMenuPanorama(zoom, W * 0.74, H * 0.30);
    if (p > 0.35) {
      bctx.globalAlpha = Math.min(1, (p - 0.35) / 0.65);
      drawMenuOverlay();
      bctx.globalAlpha = 1;
    }
  }
  T(t('click_advance'), W - 18, H - 14, Math.round(10 * S), 'rgba(169,160,174,0.6)', 400, 'right', false);
}

function drawMenuOverlay() {
  const S = L.S || 1;
  const lx = Math.round(Math.max(24, W * 0.065));
  const compactH = H < 590;
  const ty = Math.round(compactH ? Math.max(42, H * 0.11) : Math.max(54, H * 0.16));
  const titleSz = Math.max(24, Math.min(compactH ? 40 : 52, H * (compactH ? 0.072 : 0.080)));

  T('EIGHTH', lx, ty, titleSz, K.ink, 800, 'left', true, 3.5);
  T('EMBER', lx, ty + titleSz * 0.94, titleSz, K.gold, 800, 'left', true, 3.5);

  const rx = lx + titleSz * 5.0, ry = ty + titleSz * 0.35;
  const rg = bctx.createRadialGradient(rx, ry, 2, rx, ry, 28 * S);
  rg.addColorStop(0, 'rgba(58,200,255,0.48)');
  rg.addColorStop(1, 'rgba(58,200,255,0)');
  bctx.fillStyle = rg;
  bctx.beginPath();
  bctx.arc(rx, ry, 28 * S, 0, 7);
  bctx.fill();
  T('I', rx, ry + titleSz * 0.28, titleSz * 0.84, '#7FE8FF', 800, 'center', true, 1);

  T(t('act_subtitle'), lx, ty + titleSz * 1.44, Math.max(9.5, 10.5 * S), K.muted, 600, 'left', false, 1.4);

  const endlessUnlocked = !!SV.endlessUnlocked;
  const items = [];
  items.push({ label: t('menu_new_run'), fn: () => startLoreFlow(false) });
  if (hasSavedRun()) items.push({ label: t('menu_continue'), fn: continueSavedRun, highlight: true });
  items.push({
    label: t('menu_endless'),
    fn: () => { if (endlessUnlocked) startLoreFlow(true); },
    disabled: !endlessUnlocked,
    lockedSub: !endlessUnlocked ? t('endless_locked') : null,
    endlessGlow: endlessUnlocked
  });
  items.push({ label: t('menu_sanctuary'), fn: () => { state = 'sanctuary'; } });
  items.push({ label: t('menu_hall'), fn: () => { prevState = 'menu'; state = 'leaderboard'; } });
  items.push({ label: t('menu_tutorial'), fn: () => { beginNewRun('ashen_knight', true, false); } });
  items.push({ label: t('menu_grimoire'), fn: () => { state = 'grimoire'; } });
  items.push({ label: t('menu_settings'), fn: () => { prevState = 'menu'; state = 'settings'; } });

  const bH = Math.round(28 * S);
  const bY = H - bH - Math.round(12 * S);
  const recordY = bY - Math.round(10 * S);
  const listY = Math.round(ty + titleSz * 1.85);
  const extraLockedH = Math.round(12 * S);
  const maxListH = Math.max(150, recordY - Math.round(18 * S) - listY - extraLockedH);
  const rowH = Math.max(22, Math.min(36, Math.floor(maxListH / items.length)));
  const bw = Math.min(W - lx - 16, Math.round(320 * S));
  menuHover = -1;

  let curY = listY;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const itemH = rowH + (it.lockedSub ? extraLockedH : 0);
    const bx = lx - 6, by = curY, bh = itemH - 3;
    const box = { x: bx, y: by, w: bw, h: bh, fn: it.fn, disabled: !!it.disabled };
    btns.push(box);
    const hov = !it.disabled && inBox(hoverXY[0], hoverXY[1], box);
    if (hov) {
      menuHover = i;
      bctx.fillStyle = it.endlessGlow ? 'rgba(127,232,255,0.16)' : 'rgba(255,138,40,0.16)';
      rr(bx, by + 1, bw, bh - 2, 4);
      bctx.fill();
      bctx.fillStyle = it.endlessGlow ? '#7FE8FF' : K.gold;
      bctx.fillRect(bx, by + 4, 3, bh - 8);
    }

    const col = it.disabled
      ? '#7A7284'
      : (hov ? '#FFF8DF' : (it.endlessGlow ? '#7FE8FF' : (it.highlight ? K.gold : '#DDD4C4')));
    const lblSz = Math.max(12.5, Math.min(18.5, rowH * 0.54));

    if (it.disabled) {
      drawPadlock(lx + Math.round(7 * S), by + Math.round(rowH * 0.44), 0.44 * S);
      T(it.label, lx + Math.round(19 * S), by + Math.round(rowH * 0.56), lblSz, col, 700, 'left', true, 0.8);
      if (it.lockedSub) {
        const subSz = Math.max(8.5, Math.round(9.2 * S));
        T(it.lockedSub, lx + Math.round(19 * S), by + Math.round(rowH * 0.56) + Math.round(12.5 * S), subSz, '#A882A8', 600, 'left', false);
      }
    } else {
      T((hov ? '› ' : '') + it.label, lx + (hov ? 8 : 0), by + bh * 0.66, lblSz, col, 700, 'left', true, 0.8);
    }
    curY += itemH;
  }

  const soundLbl = muted ? t('sound_off') : t('sound_on');
  const soundW = Math.round(104 * S);
  btn(soundLbl, lx, bY, soundW, bH, () => { toggleMute(); }, Math.round(10.5 * S), { radius: 5 });
  drawLangToggle(lx + soundW + Math.round(10 * S), bY, Math.round(88 * S), bH);
  if (typeof RIVAL !== 'undefined' && RIVAL) {
    const rTxt = t('rival_target', { name: RIVAL.name, score: RIVAL.score.toLocaleString(), depth: RIVAL.depth });
    if (W >= 680) {
      T(rTxt, W - 20, bY + Math.round(18 * S), Math.round(10.5 * S), '#7FE8FF', 700, 'right', false);
    } else {
      T(rTxt, lx, recordY - Math.round(14 * S), Math.round(9.4 * S), '#7FE8FF', 700, 'left', false);
    }
  }
  T(t('best_record', { souls: SV.c, shards: SV.shards || 0, best: SV.best }), lx, recordY, Math.round(10.8 * S), K.muted, 400, 'left', false);
}

function menuScreen() {
  drawMenuPanorama(1, W / 2, H / 2);
  drawMenuOverlay();
}

function loreScreen() {
  const S = L.S || 1;
  bg(false);
  bctx.fillStyle = 'rgba(8,6,12,0.72)';
  bctx.fillRect(0, 0, W, H);
  drawEmblemEE(W / 2, H * 0.24, Math.round(28 * S), 0.92);
  T(LORE_INTRO.title, W / 2, H * 0.40, Math.round(22 * S), K.gold, 700, 'center', true, 2);

  let yy = H * 0.48;
  const maxW = Math.min(W - 48, Math.round(540 * S));
  for (let i = 0; i < LORE_INTRO.lines.length; i++) {
    yy = para(LORE_INTRO.lines[i], W / 2, yy, maxW, Math.round(19 * S), Math.round(12.5 * S), K.ink, 'center') + 4;
  }

  const bw = Math.round(190 * S), bh = Math.round(34 * S);
  btn(t('lore_btn'), W / 2 - bw / 2, H * 0.78, bw, bh, () => { state = 'chars'; }, Math.round(12 * S), { serif: true });
}

function charsScreen() {
  const S = L.S || 1;
  bg(false);
  bctx.fillStyle = 'rgba(8,6,12,0.78)';
  bctx.fillRect(0, 0, W, H);
  T(t('chars_title'), W / 2, Math.round(36 * S), Math.round(20 * S), K.gold, 700, 'center', true, 2);
  const subTxt = (typeof pendingEndless !== 'undefined' && pendingEndless) ? t('menu_endless') + ' · ' + t('chars_sub') : t('chars_sub');
  T(subTxt, W / 2, Math.round(56 * S), Math.round(11.5 * S), (typeof pendingEndless !== 'undefined' && pendingEndless) ? '#7FE8FF' : K.muted, 400, 'center', false);

  const cw = Math.min(Math.round(240 * S), Math.floor((W - 48) / 3));
  const ch = Math.min(Math.round(270 * S), H - Math.round(128 * S));
  const gap = Math.round(14 * S);
  const startX = Math.round((W - (cw * 3 + gap * 2)) / 2);
  const cy = Math.round((H - ch) / 2 + 12 * S);

  CHARACTERS.forEach((chObj, i) => {
    const x = startX + i * (cw + gap), y = cy;
    const locked = !chObj.unlocked;
    const bhCard = Math.round(28 * S);
    const box = { x, y, w: cw, h: locked ? ch : (ch - bhCard - 12), fn: () => { if (!locked) beginNewRun(chObj.id); } };
    if (!locked) btns.push(box);
    const hov = !locked && inBox(hoverXY[0], hoverXY[1], box);

    bctx.fillStyle = locked ? 'rgba(18,16,24,0.85)' : (hov ? 'rgba(54,44,64,0.92)' : 'rgba(30,25,38,0.90)');
    rr(x, y, cw, ch, 8);
    bctx.fill();
    bctx.strokeStyle = locked ? '#322C3C' : (hov ? '#FFE57F' : K.gold);
    bctx.lineWidth = hov ? 1.8 : 1.1;
    bctx.stroke();

    if (chObj.id === 'veil_sorceress') {
      bctx.save();
      if ('filter' in bctx) bctx.filter = 'brightness(0.45) contrast(1.08)';
      drawSorceress(x + cw / 2, y + Math.round(68 * S), 0.96 * S);
      bctx.restore();
    } else if (chObj.id === 'iron_executioner') {
      bctx.save();
      if ('filter' in bctx) bctx.filter = 'brightness(0.45) contrast(1.08)';
      drawExecutioner(x + cw / 2, y + Math.round(68 * S), 0.96 * S);
      bctx.restore();
    } else {
      drawKnight(x + cw / 2, y + Math.round(68 * S), (locked ? 0.85 : 1.05) * S, 'idle', 0, locked ? 0 : 1);
    }
    if (locked) {
      bctx.fillStyle = 'rgba(8,7,12,0.52)';
      rr(x + 2, y + 2, cw - 4, ch - 4, 7);
      bctx.fill();
      drawPadlock(x + cw / 2, y + Math.round(64 * S), 0.95 * S);
    }

    const nameSz = Math.min(Math.round(12.5 * S), Math.max(9, cw * 0.068));
    T(charName(chObj), x + cw / 2, y + Math.round(122 * S), nameSz, locked ? K.muted : K.gold, 700, 'center', true);
    T(charTitle(chObj), x + cw / 2, y + Math.round(139 * S), Math.round(9.5 * S), K.muted, 400, 'center', false);
    para(charDesc(chObj), x + cw / 2, y + Math.round(158 * S), cw - 16, Math.round(14 * S), Math.round(10 * S), locked ? '#7E7686' : K.ink);

    if (locked) {
      T(t('chars_locked'), x + cw / 2, y + ch - Math.round(18 * S), Math.round(10.5 * S), '#C080FF', 700, 'center', false);
    } else {
      const bh = Math.round(28 * S);
      btn(t('chars_enter'), x + 14, y + ch - bh - 10, cw - 28, bh, () => beginNewRun(chObj.id), Math.round(11 * S), { serif: true });
    }
  });

  const vw = Math.round(126 * S), vh = Math.round(30 * S);
  btn(t('back'), W / 2 - vw / 2, H - vh - Math.round(14 * S), vw, vh, () => { pendingEndless = false; state = 'menu'; }, Math.round(11 * S));
}

function grimoireScreen() {
  const S = L.S || 1;
  bg(false);
  bctx.fillStyle = 'rgba(8,6,12,0.84)';
  bctx.fillRect(0, 0, W, H);
  T(t('grimoire_title'), W / 2, Math.round(32 * S), Math.round(18.5 * S), K.gold, 700, 'center', true, 2);

  const cols = W >= 600 ? 2 : 1;
  const rows = Math.ceil(RELICS.length / cols);
  const gapY = 6;
  const topY = Math.round(46 * S);
  const botReserve = Math.round(50 * S);
  const rh = Math.max(42, Math.min(Math.round(64 * S), Math.floor((H - topY - botReserve - (rows - 1) * gapY) / rows)));
  const cw = Math.min(Math.round(370 * S), Math.floor((W - 36 - (cols - 1) * 14) / cols));
  const sx = Math.round((W - (cw * cols + (cols - 1) * 14)) / 2);

  RELICS.forEach((rel, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = sx + col * (cw + 14), y = topY + row * (rh + gapY);
    bctx.fillStyle = 'rgba(26,22,34,0.90)';
    rr(x, y, cw, rh, 6);
    bctx.fill();
    bctx.strokeStyle = RAR[rel.rarity][1];
    bctx.lineWidth = 1.1;
    bctx.stroke();

    const icSz = Math.min(1.0, rh / (50 * S)) * S;
    drawRelicIcon(rel.id, x + Math.round(22 * S), y + rh / 2, icSz);

    const tx = x + Math.round(44 * S);
    T(relicName(rel), tx, y + Math.round(16 * S), Math.round(10.8 * S), RAR[rel.rarity][1], 700, 'left', true);
    para(relicDesc(rel), tx, y + Math.round(31 * S), cw - Math.round(52 * S), Math.round(11 * S), Math.round(8.8 * S), K.ink, 'left');
  });

  const vw = Math.round(126 * S), vh = Math.round(30 * S);
  btn(t('back'), W / 2 - vw / 2, H - vh - Math.round(12 * S), vw, vh, () => { state = 'menu'; }, Math.round(11 * S));
}

function sanctuaryScreen() {
  const S = L.S || 1;
  bg(false);
  bctx.fillStyle = 'rgba(8,6,12,0.88)';
  bctx.fillRect(0, 0, W, H);

  const mw = Math.min(Math.round(640 * S), W - 20);
  const mh = Math.min(Math.round(460 * S), H - 20);
  const mx = Math.round((W - mw) / 2);
  const my = Math.round((H - mh) / 2);

  bctx.fillStyle = '#18141E';
  rr(mx, my, mw, mh, 10);
  bctx.fill();
  bctx.strokeStyle = '#C8A054';
  bctx.lineWidth = 1.5;
  bctx.stroke();

  T(t('sanc_title'), mx + 20, my + Math.round(28 * S), Math.round(17 * S), K.gold, 700, 'left', true, 1.8);
  T(t('sanc_shards', { n: SV.shards || 0 }), mx + mw - 20, my + Math.round(28 * S), Math.round(12 * S), '#FF9A3A', 700, 'right', false);
  T(t('sanc_sub'), mx + 20, my + Math.round(46 * S), Math.round(10 * S), K.muted, 400, 'left', false);

  const tabY = my + Math.round(56 * S);
  const tabH = Math.round(26 * S);
  const tabW = Math.floor((mw - 48) / 2);
  btn(t('sanc_tab_upgrades'), mx + 20, tabY, tabW, tabH, () => { sanctuaryTab = 'upgrades'; }, Math.round(11 * S), {
    radius: 5,
    accent: sanctuaryTab === 'upgrades' ? K.gold : '#3E3648',
    textCol: sanctuaryTab === 'upgrades' ? K.gold : K.muted
  });
  btn(t('sanc_tab_skins'), mx + 28 + tabW, tabY, tabW, tabH, () => { sanctuaryTab = 'skins'; }, Math.round(11 * S), {
    radius: 5,
    accent: sanctuaryTab === 'skins' ? '#FF9A3A' : '#3E3648',
    textCol: sanctuaryTab === 'skins' ? '#FFE49E' : K.muted
  });

  const bodyY = tabY + tabH + Math.round(12 * S);
  const closeH = Math.round(30 * S);
  const bodyH = (my + mh - closeH - Math.round(18 * S)) - bodyY;

  if (sanctuaryTab === 'upgrades') {
    const gap = Math.round(8 * S);
    const rh = Math.floor((bodyH - gap * 3) / 4);
    SANCTUARY_UPGRADES.forEach((u, i) => {
      const rx = mx + 20, ry = bodyY + i * (rh + gap), rw = mw - 40;
      const rank = getSanctuaryRank(u.id);
      const active = isSanctuaryActive(u.id);
      const cost = getSanctuaryCost(u.id);
      const canBuy = cost != null && (SV.shards || 0) >= cost;

      bctx.fillStyle = 'rgba(26,22,34,0.92)';
      rr(rx, ry, rw, rh, 7); bctx.fill();
      bctx.strokeStyle = rank > 0 && active ? u.col : '#3A3244';
      bctx.lineWidth = 1.2; bctx.stroke();

      const uName = CURRENT_LANG === 'pt' ? u.namePt : u.nameEn;
      const uDesc = CURRENT_LANG === 'pt' ? u.descPt : u.descEn;
      T(uName + ' · ' + t('sanc_rank', { cur: rank, max: u.maxRank }), rx + 12, ry + Math.round(rh * 0.38), Math.round(11.5 * S), u.col, 700, 'left', true);
      T(uDesc, rx + 12, ry + Math.round(rh * 0.72), Math.round(9.5 * S), K.ink, 400, 'left', false);

      const buyW = Math.round(96 * S), togW = Math.round(86 * S), bh = Math.round(25 * S);
      const by = ry + Math.round((rh - bh) / 2);
      if (rank > 0) {
        btn(active ? t('sanc_active_on') : t('sanc_active_off'), rx + rw - buyW - togW - 14, by, togW, bh, () => { toggleSanctuaryUpgrade(u.id); }, Math.round(9.2 * S), {
          radius: 4,
          accent: active ? '#96F2A6' : '#584E68',
          textCol: active ? '#D8FFE0' : K.muted
        });
      }
      btn(cost != null ? t('sanc_forge', { cost }) : t('sanc_maxed'), rx + rw - buyW - 8, by, buyW, bh, () => { buySanctuaryUpgrade(u.id); }, Math.round(9.6 * S), {
        radius: 4,
        disabled: !canBuy,
        accent: canBuy ? K.gold : '#3E3648'
      });
    });
  } else {
    const cols = W >= 620 ? 4 : 2;
    const rows = Math.ceil(KNIGHT_SKINS.length / cols);
    const gap = Math.round(10 * S);
    const cw = Math.floor((mw - 40 - gap * (cols - 1)) / cols);
    const ch = Math.floor((bodyH - gap * (rows - 1)) / rows);

    KNIGHT_SKINS.forEach((sk, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      const x = mx + 20 + c * (cw + gap), y = bodyY + r * (ch + gap);
      const unlocked = isSkinUnlocked(sk.id);
      const equipped = SV.skin === sk.id;

      bctx.fillStyle = equipped ? 'rgba(48,38,24,0.92)' : 'rgba(24,20,32,0.92)';
      rr(x, y, cw, ch, 8); bctx.fill();
      bctx.strokeStyle = equipped ? K.gold : (unlocked ? sk.col : '#3A3244');
      bctx.lineWidth = equipped ? 1.8 : 1.1; bctx.stroke();

      const previewScale = Math.min(1.0, ch / (190 * S)) * 0.92 * S;
      drawKnight(x + cw / 2, y + Math.round(ch * 0.30), previewScale, 'idle', 0, equipped ? 1 : 0, sk.id);

      const sName = CURRENT_LANG === 'pt' ? sk.namePt : sk.nameEn;
      const sDesc = CURRENT_LANG === 'pt' ? sk.descPt : sk.descEn;
      T(sName, x + cw / 2, y + Math.round(ch * 0.56), Math.round(10.5 * S), unlocked ? sk.col : K.muted, 700, 'center', true);
      if (ch >= 145) {
        para(sDesc, x + cw / 2, y + Math.round(ch * 0.66), cw - 12, Math.round(12 * S), Math.round(8.5 * S), unlocked ? K.ink : K.muted, 'center');
      }

      const bh = Math.round(24 * S);
      let lbl = t('sanc_equip'), dis = false;
      if (equipped) { lbl = t('sanc_equipped'); dis = true; }
      else if (!unlocked) {
        if (sk.unlockOnVictory) { lbl = t('sanc_victory_req'); dis = true; }
        else { lbl = t('sanc_unlock', { cost: sk.cost }); dis = (SV.shards || 0) < sk.cost; }
      }
      btn(lbl, x + 8, y + ch - bh - 8, cw - 16, bh, () => { buyOrEquipSkin(sk.id); }, Math.round(9.2 * S), {
        radius: 4,
        disabled: dis,
        accent: equipped ? K.gold : (!dis ? sk.col : '#3E3648')
      });
    });
  }

  const vw = Math.round(136 * S);
  btn(t('back'), W / 2 - vw / 2, my + mh - closeH - Math.round(10 * S), vw, closeH, () => { state = 'menu'; }, Math.round(11 * S));
}

function drawInitialsPicker(x, y, S) {
  const cur = (SV.initials && SV.initials.length === 3) ? SV.initials : 'ASH';
  const tileW = Math.round(22 * S), tileH = Math.round(22 * S), gap = Math.round(4 * S);
  for (let i = 0; i < 3; i++) {
    const tx = x + i * (tileW + gap);
    btn(cur[i], tx, y, tileW, tileH, () => { cycleInitialChar(i, 1); }, Math.round(10.5 * S), {
      radius: 4,
      accent: K.gold,
      textCol: '#FFF4DE'
    });
  }
  return 3 * tileW + 2 * gap;
}

function actChoiceScreen() {
  const S = L.S || 1;
  bg(false);
  bctx.fillStyle = 'rgba(8,6,12,0.88)';
  bctx.fillRect(0, 0, W, H);

  const stackCards = W < 580;
  const mw = Math.min(Math.round(640 * S), W - 20);
  const mh = Math.min(H - 16, Math.round((stackCards ? 496 : 422) * S));
  const mx = Math.round((W - mw) / 2);
  const my = Math.round((H - mh) / 2);

  bctx.fillStyle = '#18141E';
  rr(mx, my, mw, mh, 10);
  bctx.fill();
  bctx.strokeStyle = '#7FE8FF';
  bctx.lineWidth = 1.6;
  bctx.stroke();

  drawEmblemEE(W / 2, my + Math.round(32 * S), Math.round(17 * S), 1);
  T(t('act_choice_title'), W / 2, my + Math.round(64 * S), Math.round((stackCards ? 13.5 : 17.5) * S), K.gold, 800, 'center', true, 1.8);
  para(t('act_choice_sub'), W / 2, my + Math.round(83 * S), mw - 32, Math.round(13.5 * S), Math.round(10.2 * S), K.ink, 'center');

  const curScore = RUN ? (RUN.score || 0) : 0;
  const curCyc = RUN ? (RUN.cycle || 1) : 1;
  T(t('hud_score', { n: curScore.toLocaleString() }) + ' · ' + t('hud_lv', { lv: SV.lv }) + ' · ' + t('hud_souls', { n: SV.c }), W / 2, my + Math.round(113 * S), Math.round(11 * S), '#FFE57F', 700, 'center', false);

  const lvCost = typeof getLevelUpCost === 'function' ? getLevelUpCost(SV.lv) : 150;
  const lvReady = typeof canLevelUp === 'function' ? canLevelUp() : false;
  const lvBw = Math.min(mw - 32, Math.round(290 * S)), lvBh = Math.round(30 * S);
  const lvBy = my + mh - lvBh - Math.round(14 * S);
  T(t('bonfire_only_lvl'), W / 2, lvBy - Math.round(8 * S), Math.round(8.8 * S), K.muted, 500, 'center', false);
  btn(t('act_lvl_btn', { cost: lvCost }), W / 2 - lvBw / 2, lvBy, lvBw, lvBh, openLevelUp, Math.round(10.8 * S), {
    serif: true,
    disabled: !lvReady,
    accent: lvReady ? K.gold : '#3E3648'
  });

  const bonusShards = 25 + curCyc * 15;
  const nextCyc = curCyc + 1;
  const nextMult = (1 + (nextCyc - 1) * 0.5).toFixed(1);
  const cardsTop = my + Math.round(126 * S);
  const cardsBot = lvBy - Math.round(24 * S);

  if (stackCards) {
    const gap = Math.round(9 * S);
    const ch = Math.floor((cardsBot - cardsTop - gap) / 2);
    const cw = mw - 28;
    const cx = mx + 14;
    const opts = [
      { title: t('act_claim_btn'), sub: t('act_claim_sub', { shards: bonusShards }), col: K.gold, fn: claimVictoryAndExtract },
      { title: t('act_descend_btn'), sub: t('act_descend_sub', { next: nextCyc, mult: nextMult }), col: '#7FE8FF', fn: descendIntoAbyss }
    ];
    opts.forEach((o, i) => {
      const cy = cardsTop + i * (ch + gap);
      bctx.fillStyle = i === 1 ? 'rgba(18,24,42,0.94)' : 'rgba(32,24,18,0.94)';
      rr(cx, cy, cw, ch, 8); bctx.fill();
      bctx.strokeStyle = o.col; bctx.lineWidth = 1.4; bctx.stroke();
      T(o.title, cx + cw / 2, cy + Math.round(24 * S), Math.round(12 * S), o.col, 700, 'center', true);
      T(o.sub, cx + cw / 2, cy + Math.round(42 * S), Math.round(9.4 * S), K.ink, 500, 'center', false);
      const bh = Math.round(26 * S);
      btn(o.title, cx + 18, cy + ch - bh - 9, cw - 36, bh, o.fn, Math.round(10.2 * S), { serif: true, accent: o.col });
    });
  } else {
    const gap = Math.round(14 * S);
    const cw = Math.floor((mw - 40 - gap) / 2);
    const ch = cardsBot - cardsTop;
    const opts = [
      { title: t('act_claim_btn'), sub: t('act_claim_sub', { shards: bonusShards }), col: K.gold, fn: claimVictoryAndExtract },
      { title: t('act_descend_btn'), sub: t('act_descend_sub', { next: nextCyc, mult: nextMult }), col: '#7FE8FF', fn: descendIntoAbyss }
    ];
    opts.forEach((o, i) => {
      const cx = mx + 20 + i * (cw + gap);
      bctx.fillStyle = i === 1 ? 'rgba(18,24,42,0.94)' : 'rgba(32,24,18,0.94)';
      rr(cx, cardsTop, cw, ch, 8); bctx.fill();
      bctx.strokeStyle = o.col; bctx.lineWidth = 1.4; bctx.stroke();
      para(o.title, cx + cw / 2, cardsTop + Math.round(30 * S), cw - 20, Math.round(16 * S), Math.round(13 * S), o.col, 'center');
      para(o.sub, cx + cw / 2, cardsTop + Math.round(76 * S), cw - 24, Math.round(14.5 * S), Math.round(10.2 * S), K.ink, 'center');
      const bh = Math.round(30 * S);
      btn(o.title, cx + 16, cardsTop + ch - bh - 12, cw - 32, bh, o.fn, Math.round(10 * S), { serif: true, accent: o.col });
    });
  }
}

function leaderboardScreen() {
  const S = L.S || 1;
  bg(false);
  bctx.fillStyle = 'rgba(8,6,12,0.88)';
  bctx.fillRect(0, 0, W, H);

  const mw = Math.min(Math.round(640 * S), W - 20);
  const mh = Math.min(Math.round(470 * S), H - 18);
  const mx = Math.round((W - mw) / 2);
  const my = Math.round((H - mh) / 2);

  bctx.fillStyle = '#18141E';
  rr(mx, my, mw, mh, 10);
  bctx.fill();
  bctx.strokeStyle = K.gold;
  bctx.lineWidth = 1.5;
  bctx.stroke();

  T(t('hall_title'), mx + 18, my + Math.round(28 * S), Math.round(17 * S), K.gold, 700, 'left', true, 1.8);
  T(t('hall_sub'), mx + 18, my + Math.round(45 * S), Math.round(9.8 * S), K.muted, 400, 'left', false);

  // 3-char Initials editor top-right
  const pickW = Math.round(74 * S);
  const pickX = mx + mw - 18 - pickW;
  T(t('hall_initials'), pickX - 8, my + Math.round(26 * S), Math.round(10 * S), K.muted, 600, 'right', false);
  drawInitialsPicker(pickX, my + Math.round(11 * S), S);

  const headY = my + Math.round(64 * S);
  const botH = Math.round(30 * S);
  const botY = my + mh - botH - Math.round(12 * S);
  const tableTop = headY + Math.round(18 * S);
  const tableBot = botY - Math.round(10 * S);
  const rowH = Math.max(20, Math.floor((tableBot - tableTop) / 10));
  const compactTbl = mw < 430;

  const cRank = mx + 22;
  const cName = mx + Math.round(52 * S);
  const cScore = mx + Math.round(mw * (compactTbl ? 0.42 : 0.36));
  const cDepth = mx + Math.round(mw * (compactTbl ? 0.72 : 0.56));
  const cSkin = mx + Math.round(mw * 0.76);
  const cDate = mx + mw - 18;

  bctx.fillStyle = 'rgba(34,28,44,0.88)';
  rr(mx + 14, headY - Math.round(12 * S), mw - 28, Math.round(20 * S), 4);
  bctx.fill();

  const hSz = Math.round(9.5 * S);
  T(t('hall_col_rank'), cRank, headY + 1, hSz, K.gold, 700, 'left', false);
  T(t('hall_col_name'), cName, headY + 1, hSz, K.gold, 700, 'left', false);
  T(t('hall_col_score'), cScore, headY + 1, hSz, K.gold, 700, 'right', false);
  T(t('hall_col_floor'), cDepth, headY + 1, hSz, K.gold, 700, 'left', false);
  if (!compactTbl) {
    T(t('hall_col_skin'), cSkin, headY + 1, hSz, K.gold, 700, 'left', false);
    T(t('hall_col_date'), cDate, headY + 1, hSz, K.gold, 700, 'right', false);
  }

  const list = Array.isArray(SV.leaderboard) ? SV.leaderboard : [];
  if (!list.length) {
    para(t('hall_empty'), W / 2, (tableTop + tableBot) * 0.48, mw - 40, Math.round(15 * S), Math.round(11 * S), K.muted, 'center');
  } else {
    const rSz = Math.round(10 * S);
    for (let i = 0; i < Math.min(10, list.length); i++) {
      const e = list[i];
      const ry = tableTop + i * rowH;
      const isCur = RUN && RUN.lastEntry === e;
      bctx.fillStyle = isCur ? 'rgba(255,216,74,0.16)' : (i % 2 === 0 ? 'rgba(24,20,32,0.68)' : 'rgba(16,13,22,0.52)');
      rr(mx + 14, ry, mw - 28, rowH - 2, 3);
      bctx.fill();

      const rankCol = i === 0 ? '#FFD84A' : (i === 1 ? '#D8E2EE' : (i === 2 ? '#DF9252' : K.muted));
      const txtY = ry + Math.round(rowH * 0.65);
      T((i + 1) + '.', cRank, txtY, rSz, rankCol, 700, 'left', false);
      T(e.name || 'ASH', cName, txtY, rSz, isCur ? '#FFF8DF' : K.ink, 700, 'left', false);
      bctx.save();
      if ('fontVariantNumeric' in bctx) bctx.fontVariantNumeric = 'tabular-nums';
      T((e.score || 0).toLocaleString(), cScore, txtY, rSz, '#FFE57F', 700, 'right', false);
      bctx.restore();
      T(e.depth || ('C' + (e.cycle || 1)), cDepth, txtY, rSz, e.cleared ? '#7FE8FF' : K.ink, 600, 'left', false);

      if (!compactTbl) {
        const skObj = typeof KNIGHT_SKINS !== 'undefined' ? KNIGHT_SKINS.find(s => s.id === e.skin) : null;
        const skLbl = skObj ? (CURRENT_LANG === 'pt' ? skObj.namePt : skObj.nameEn) : (e.skin || 'Ashen');
        T(skLbl.slice(0, 14), cSkin, txtY, Math.round(9 * S), skObj ? skObj.col : K.muted, 600, 'left', false);
        T(e.date || '', cDate, txtY, Math.round(9 * S), K.muted, 400, 'right', false);
      }
    }
  }

  const copyLbl = (typeof copiedChallengeT === 'number' && copiedChallengeT > 0) ? t('copied_ok') : t('copy_challenge');
  const bw = Math.min(Math.round(160 * S), Math.floor((mw - 42) / 2));
  btn(copyLbl, mx + 16, botY, bw, botH, copyChallengeText, Math.round(10.5 * S), {
    accent: (typeof copiedChallengeT === 'number' && copiedChallengeT > 0) ? '#96F2A6' : '#7FE8FF'
  });
  btn(t('back'), mx + mw - bw - 16, botY, bw, botH, () => { state = prevState || 'menu'; }, Math.round(11 * S), { serif: true });
}

function settingsScreen() {
  const S = L.S || 1;
  bg(false);
  bctx.fillStyle = 'rgba(8,6,12,0.86)';
  bctx.fillRect(0, 0, W, H);

  const mw = Math.min(Math.round(490 * S), W - 20);
  const mh = Math.min(Math.round(410 * S), H - 20);
  const mx = Math.round((W - mw) / 2);
  const my = Math.round((H - mh) / 2);

  bctx.fillStyle = '#18141E';
  rr(mx, my, mw, mh, 10);
  bctx.fill();
  bctx.strokeStyle = K.gold;
  bctx.lineWidth = 1.4;
  bctx.stroke();

  T(t('settings_title'), mx + 22, my + Math.round(29 * S), Math.round(16.5 * S), K.gold, 700, 'left', true, 1.5);
  drawLangToggle(mx + mw - 22 - Math.round(86 * S), my + Math.round(12 * S), Math.round(86 * S), Math.round(24 * S));

  const tabY = my + Math.round(44 * S);
  const tabH = Math.round(26 * S);
  const tabW = Math.floor((mw - 52) / 2);
  btn(t('tab_audio'), mx + 22, tabY, tabW, tabH, () => { settingsTab = 'audio'; }, Math.round(11 * S), {
    radius: 5,
    accent: settingsTab === 'audio' ? K.gold : '#3E3648',
    textCol: settingsTab === 'audio' ? K.gold : K.muted
  });
  btn(t('tab_video'), mx + 30 + tabW, tabY, tabW, tabH, () => { settingsTab = 'video'; }, Math.round(11 * S), {
    radius: 5,
    accent: settingsTab === 'video' ? '#3AC8FF' : '#3E3648',
    textCol: settingsTab === 'video' ? '#9EE8FF' : K.muted
  });

  const bodyY = tabY + tabH + Math.round(16 * S);
  const bh = Math.round(28 * S);
  sliders = [];

  if (settingsTab === 'audio') {
    const sets = AudioCtrl.getSettings();
    const rows = [
      { key: 'master', label: t('vol_master'), val: sets.masterVolume, set: AudioCtrl.setMasterVolume },
      { key: 'music',  label: t('vol_music'),  val: sets.musicVolume,  set: AudioCtrl.setMusicVolume },
      { key: 'sfx',    label: t('vol_sfx'),    val: sets.sfxVolume,    set: AudioCtrl.setSfxVolume }
    ];

    rows.forEach((r, idx) => {
      const ry = bodyY + Math.round(idx * 52 * S);
      T(r.label, mx + 22, ry + Math.round(12 * S), Math.round(11.5 * S), K.ink, 600, 'left', false);
      T(Math.round(r.val * 100) + '%', mx + mw - 22, ry + Math.round(12 * S), Math.round(11.5 * S), K.gold, 700, 'right', false);

      const bSz = Math.round(23 * S);
      btn('-', mx + 22, ry + Math.round(18 * S), bSz + 4, bSz, () => r.set(Math.max(0, r.val - 0.1)), Math.round(12 * S), { radius: 4 });
      const sx = mx + 22 + bSz + 12, sw = mw - (22 + bSz + 12) * 2, sy = ry + Math.round(20 * S), sh = Math.round(16 * S);
      sliders.push({ x: sx, y: sy - 4, w: sw, h: sh + 8, set: r.set });

      bctx.fillStyle = '#2B2434';
      rr(sx, sy + sh * 0.25, sw, sh * 0.5, 4);
      bctx.fill();
      bctx.fillStyle = r.key === 'master' ? K.gold : (r.key === 'music' ? '#FF9A2A' : '#3AC8FF');
      rr(sx, sy + sh * 0.25, Math.max(6, sw * r.val), sh * 0.5, 4);
      bctx.fill();
      bctx.fillStyle = '#FFF4DE';
      bctx.beginPath();
      bctx.arc(sx + sw * r.val, sy + sh * 0.5, Math.round(6 * S), 0, 7);
      bctx.fill();

      btn('+', mx + mw - 22 - (bSz + 4), ry + Math.round(18 * S), bSz + 4, bSz, () => r.set(Math.min(1, r.val + 0.1)), Math.round(12 * S), { radius: 4 });
    });

    btn(muted ? t('sound_btn_off') : t('sound_btn_on'), mx + 22, my + mh - bh * 2 - Math.round(24 * S), mw - 44, bh, () => {
      toggleMute();
    }, Math.round(11 * S), { accent: muted ? K.bad : '#3AC8FF' });
  } else {
    const innerW = mw - 44;
    const gap = Math.round(6 * S);
    const segH = Math.round(25 * S);

    const resMap = [
      { id: 'low', label: t('res_low'), hint: '0.65x' },
      { id: 'med', label: t('res_med'), hint: '0.85x' },
      { id: 'high', label: t('res_high'), hint: '1.0x' },
      { id: 'native', label: t('res_native'), hint: 'HiDPI' }
    ];
    const curRes = resMap.find(r => r.id === GFX.resScale) || resMap[2];
    T(t('res_label'), mx + 22, bodyY + Math.round(10 * S), Math.round(11.5 * S), K.ink, 600, 'left', false);
    T(cv.width + '×' + cv.height + ' (' + curRes.hint + ')', mx + mw - 22, bodyY + Math.round(10 * S), Math.round(10.5 * S), K.muted, 500, 'right', false);

    const w4 = Math.floor((innerW - gap * 3) / 4);
    resMap.forEach((opt, i) => {
      const active = GFX.resScale === opt.id;
      btn(opt.label, mx + 22 + i * (w4 + gap), bodyY + Math.round(17 * S), w4, segH, () => {
        GFX.resScale = opt.id;
        saveGfx();
        resize();
      }, Math.round(10.2 * S), { radius: 4, accent: active ? K.gold : '#3E3648', textCol: active ? K.gold : K.muted });
    });

    const y2 = bodyY + Math.round(60 * S);
    const fpsOpts = [
      { v: 30, label: '30 FPS' },
      { v: 60, label: '60 FPS' },
      { v: 120, label: '120 FPS' },
      { v: 0, label: t('fps_free') }
    ];
    T(t('fps_label'), mx + 22, y2 + Math.round(10 * S), Math.round(11.5 * S), K.ink, 600, 'left', false);
    T(GFX.fpsCap === 0 ? t('fps_max_screen') : t('fps_target', { fps: GFX.fpsCap }), mx + mw - 22, y2 + Math.round(10 * S), Math.round(10.5 * S), '#96F2A6', 600, 'right', false);

    fpsOpts.forEach((opt, i) => {
      const active = GFX.fpsCap === opt.v;
      btn(opt.label, mx + 22 + i * (w4 + gap), y2 + Math.round(17 * S), w4, segH, () => {
        GFX.fpsCap = opt.v;
        saveGfx();
      }, Math.round(10 * S), { radius: 4, accent: active ? '#3AC8FF' : '#3E3648', textCol: active ? '#D5F6FF' : K.muted });
    });

    const y3 = bodyY + Math.round(120 * S);
    T(t('shadows_label'), mx + 22, y3 + Math.round(10 * S), Math.round(11.5 * S), K.ink, 600, 'left', false);
    T(GFX.shadows === 'fast' ? t('shadows_fast_hint') : t('shadows_full_hint'), mx + mw - 22, y3 + Math.round(10 * S), Math.round(10.5 * S), K.muted, 500, 'right', false);

    const w2 = Math.floor((innerW - gap) / 2);
    [
      { id: 'fast', label: t('shadows_fast') },
      { id: 'full', label: t('shadows_full') }
    ].forEach((opt, i) => {
      const active = GFX.shadows === opt.id;
      btn(opt.label, mx + 22 + i * (w2 + gap), y3 + Math.round(17 * S), w2, segH, () => {
        GFX.shadows = opt.id;
        saveGfx();
        invalidateCaches();
      }, Math.round(9.8 * S), { radius: 4, accent: active ? K.gold : '#3E3648', textCol: active ? K.gold : K.muted });
    });

    btn(GFX.showFps ? t('fps_counter_on') : t('fps_counter_off'), mx + 22, my + mh - bh * 2 - Math.round(24 * S), innerW, bh, () => {
      GFX.showFps = !GFX.showFps;
      saveGfx();
    }, Math.round(10.8 * S), { radius: 5, accent: GFX.showFps ? '#96F2A6' : '#3E3648', textCol: GFX.showFps ? '#D8FFE0' : K.ink });
  }

  btn(t('close'), mx + 22, my + mh - bh - Math.round(14 * S), mw - 44, bh, () => { state = prevState || 'menu'; }, Math.round(11.5 * S), { serif: true });
}

function bonfireScreen() {
  const S = L.S || 1;
  bg(false);
  bctx.fillStyle = 'rgba(10,7,12,0.82)';
  bctx.fillRect(0, 0, W, H);

  drawEmblemEE(W / 2, Math.round(68 * S), Math.round(22 * S), 1);
  T(t('bonfire_title'), W / 2, Math.round(30 * S), Math.round(19 * S), K.gold, 700, 'center', true, 2);

  if (RUN && RUN.bonfireStep === 'choice') {
    T(t('bonfire_done', { stage: RUN.stageIdx + 1 }), W / 2, Math.round(106 * S), Math.round(11.5 * S), '#FFB060', 600, 'center', false);
    const cw = Math.min(Math.round(290 * S), (W - 44) / 2), ch = Math.round(170 * S);
    const sx = Math.round((W - (cw * 2 + 16)) / 2), cy = Math.round(128 * S);
    BONFIRE_OPTIONS.forEach((opt, i) => {
      const x = sx + i * (cw + 16);
      bctx.fillStyle = opt.risky ? 'rgba(54,18,24,0.92)' : 'rgba(26,24,34,0.92)';
      rr(x, cy, cw, ch, 8);
      bctx.fill();
      bctx.strokeStyle = opt.risky ? K.bad : K.gold;
      bctx.lineWidth = 1.4;
      bctx.stroke();

      T(bonfireOptName(opt), x + cw / 2, cy + Math.round(28 * S), Math.round(13.5 * S), opt.risky ? '#FF8090' : K.gold, 700, 'center', true);
      para(bonfireOptDesc(opt), x + cw / 2, cy + Math.round(54 * S), cw - 22, Math.round(15 * S), Math.round(10.5 * S), K.ink);
      const bh = Math.round(29 * S);
      btn(opt.risky ? t('bonfire_defile') : t('bonfire_rest'), x + 24, cy + ch - bh - 14, cw - 48, bh, () => chooseBonfireOption(opt), Math.round(11.5 * S), { danger: opt.risky, serif: true });
    });
  } else if (RUN) {
    T(t('bonfire_pick_relic', { left: RUN.bonfirePicksLeft }), W / 2, Math.round(106 * S), Math.round(12 * S), K.gold, 600, 'center', false);
    const cw = Math.min(Math.round(220 * S), (W - 52) / 3), ch = Math.round(176 * S);
    const sx = Math.round((W - (cw * 3 + 20)) / 2), cy = Math.round(124 * S);
    (RUN.bonfireRelics || []).forEach((rel, i) => {
      const x = sx + i * (cw + 10);
      bctx.fillStyle = 'rgba(26,22,34,0.94)';
      rr(x, cy, cw, ch, 8);
      bctx.fill();
      bctx.strokeStyle = RAR[rel.rarity][1];
      bctx.lineWidth = 1.4;
      bctx.stroke();
      drawRelicIcon(rel.id, x + cw / 2, cy + Math.round(24 * S), 1.0 * S);
      T(relicName(rel), x + cw / 2, cy + Math.round(48 * S), Math.round(11.5 * S), RAR[rel.rarity][1], 700, 'center', true);
      T(rarName(rel.rarity), x + cw / 2, cy + Math.round(63 * S), Math.round(9.5 * S), K.muted, 400, 'center', false);
      para(relicDesc(rel), x + cw / 2, cy + Math.round(82 * S), cw - 18, Math.round(13.5 * S), Math.round(9.6 * S), K.ink);
      const bh = Math.round(28 * S);
      btn(t('bonfire_choose'), x + 18, cy + ch - bh - 12, cw - 36, bh, () => pickBonfireRelic(rel), Math.round(11 * S));
    });
  }

  // Bonfire Soul Level Up action (exclusive to Bonfires)
  const lvCost = typeof getLevelUpCost === 'function' ? getLevelUpCost(SV.lv) : 150;
  const lvReady = typeof canLevelUp === 'function' ? canLevelUp() : false;
  const lvBw = Math.min(Math.round(280 * S), W - 36), lvBh = Math.round(32 * S);
  const lvBy = H - lvBh - Math.round(16 * S);
  T(t('hud_lv', { lv: SV.lv }) + ' · ' + t('hud_souls', { n: SV.c }), W / 2, lvBy - Math.round(22 * S), Math.round(11.5 * S), K.gold, 700, 'center', false);
  T(t('bonfire_only_lvl'), W / 2, lvBy - Math.round(8 * S), Math.round(8.8 * S), K.muted, 500, 'center', false);
  btn(t('lvl_bonfire_btn', { cost: lvCost }), W / 2 - lvBw / 2, lvBy, lvBw, lvBh, openLevelUp, Math.round(11.5 * S), {
    serif: true,
    disabled: !lvReady,
    accent: lvReady ? K.gold : '#3E3648'
  });
}

function levelUpScreen() {
  const S = L.S || 1;
  bg(false);
  bctx.fillStyle = 'rgba(8,6,12,0.88)';
  bctx.fillRect(0, 0, W, H);

  const stackRows = W < 520;
  const mw = Math.min(Math.round(580 * S), W - 20);
  const mh = stackRows
    ? Math.min(Math.round(396 * S), H - 24)
    : Math.min(Math.round(340 * S), H - 24);
  const mx = Math.round((W - mw) / 2);
  const my = Math.round((H - mh) / 2);

  bctx.fillStyle = '#18141E';
  rr(mx, my, mw, mh, 10);
  bctx.fill();
  bctx.strokeStyle = K.gold;
  bctx.lineWidth = 1.5;
  bctx.stroke();

  const cost = typeof getLevelUpCost === 'function' ? getLevelUpCost(SV.lv) : 150;
  const canAfford = SV.c >= cost;
  T(t('lvl_title'), W / 2, my + Math.round(30 * S), Math.round(18 * S), K.gold, 700, 'center', true, 2);
  T(t('lvl_sub', { lv: SV.lv, next: SV.lv + 1, cost, souls: SV.c }), W / 2, my + Math.round(52 * S), Math.round((stackRows ? 10.2 : 11.2) * S), canAfford ? '#FFE57F' : K.muted, 600, 'center', false);

  const ls = SV.lvlStats || { vigor: 0, strength: 0, focus: 0 };
  const opts = [
    { key: 'vigor',    col: '#FF6B6B', rank: ls.vigor || 0 },
    { key: 'strength', col: '#FFD84A', rank: ls.strength || 0 },
    { key: 'focus',    col: '#3AC8FF', rank: ls.focus || 0 }
  ];

  const closeW = Math.round(150 * S), closeH = Math.round(30 * S);
  const cy = my + Math.round(68 * S);

  if (stackRows) {
    const gap = Math.round(8 * S);
    const rw = mw - 28;
    const availH = mh - Math.round(118 * S);
    const rh = Math.floor((availH - gap * 2) / 3);
    const bw = Math.round(88 * S), bh = Math.round(28 * S);

    opts.forEach((o, i) => {
      const rx = mx + 14;
      const ry = cy + i * (rh + gap);
      bctx.fillStyle = 'rgba(26,22,34,0.92)';
      rr(rx, ry, rw, rh, 8);
      bctx.fill();
      bctx.strokeStyle = canAfford ? o.col : '#3A3244';
      bctx.lineWidth = 1.3;
      bctx.stroke();

      T(t('lvl_' + o.key) + ' (' + o.rank + ') · ' + t('lvl_' + o.key + '_stat'), rx + 12, ry + Math.round(21 * S), Math.round(10.5 * S), o.col, 700, 'left', true);
      para(t('lvl_' + o.key + '_desc'), rx + 12, ry + Math.round(38 * S), rw - bw - 28, Math.round(12.5 * S), Math.round(9 * S), K.muted, 'left');

      btn(canAfford ? t('lvl_upgrade') : cost + ' S', rx + rw - bw - 10, ry + Math.round((rh - bh) / 2), bw, bh, () => { upgradeStat(o.key); }, Math.round(10 * S), {
        disabled: !canAfford,
        accent: canAfford ? o.col : '#3E3648',
        serif: canAfford
      });
    });
  } else {
    const gap = Math.round(10 * S);
    const cw = Math.floor((mw - 36 - gap * 2) / 3);
    const ch = mh - Math.round(124 * S);

    opts.forEach((o, i) => {
      const cx = mx + 18 + i * (cw + gap);
      bctx.fillStyle = 'rgba(26,22,34,0.92)';
      rr(cx, cy, cw, ch, 8);
      bctx.fill();
      bctx.strokeStyle = canAfford ? o.col : '#3A3244';
      bctx.lineWidth = 1.3;
      bctx.stroke();

      T(t('lvl_' + o.key) + ' (' + o.rank + ')', cx + cw / 2, cy + Math.round(24 * S), Math.round(12.5 * S), o.col, 700, 'center', true);
      T(t('lvl_' + o.key + '_stat'), cx + cw / 2, cy + Math.round(44 * S), Math.round(10 * S), '#FFF4DE', 700, 'center', false);
      para(t('lvl_' + o.key + '_desc'), cx + cw / 2, cy + Math.round(66 * S), cw - 16, Math.round(14 * S), Math.round(9.5 * S), K.muted, 'center');

      const bh = Math.round(28 * S);
      btn(canAfford ? t('lvl_upgrade') : t('lvl_not_enough', { cost }), cx + 12, cy + ch - bh - 10, cw - 24, bh, () => { upgradeStat(o.key); }, Math.round(10.5 * S), {
        disabled: !canAfford,
        accent: canAfford ? o.col : '#3E3648',
        serif: canAfford
      });
    });
  }

  btn(t('close'), W / 2 - closeW / 2, my + mh - closeH - 12, closeW, closeH, () => { state = prevState || 'play'; }, Math.round(11 * S));
}

function armoryScreen() {
  const S = L.S || 1;
  bg(false);
  bctx.fillStyle = 'rgba(10,8,14,0.88)';
  bctx.fillRect(0, 0, W, H);
  const s2 = stats();
  const names = [t('tab_weapons'), t('tab_armor'), t('tab_talismans')];
  tab = Math.min(tab, names.length - 1);

  T(t('armor_title'), W / 2, Math.round(28 * S), Math.round(17.5 * S), K.gold, 700, 'center', true, 2);
  T('Souls ' + SV.c + (runC ? ' (+' + runC + ')' : ''), W - 18, Math.round(28 * S), Math.round(11.5 * S), K.gold, 700, 'right', false);
  const maxW = typeof getMaxWard === 'function' ? getMaxWard() : CONFIG.maxWard;
  T('HP ' + s2.hp + ' · ' + t('hud_ward') + ' ' + ward + '/' + maxW + ' · ' + elName(1) + ' x' + s2.ph.toFixed(1) + ' · ' + elName(2) + ' x' + s2.fi.toFixed(1) + ' · ' + elName(3) + ' x' + s2.wa.toFixed(1), W / 2, Math.round(48 * S), Math.round(10.2 * S), K.ink, 600, 'center', false);

  const tw = Math.min(Math.round(146 * S), (W - 44) / 3), sx = Math.round((W - (tw * 3 + 16)) / 2);
  names.forEach((nm, i) => {
    btn(nm, sx + i * (tw + 8), Math.round(60 * S), tw, Math.round(26 * S), () => { tab = i; }, Math.round(11 * S), { accent: tab === i ? K.gold : '#4A4056' });
  });

  const list = ITEMS.filter(i => i.s === tab);
  const lw = Math.min(Math.round(490 * S), W - 28), lx = Math.round((W - lw) / 2);
  const rh = Math.round(50 * S);
  list.forEach((it, nn) => {
    const y = Math.round(96 * S) + nn * (rh + 6);
    const own = SV.own.includes(it.id), eq = SV.eq[tab] === it.id, rc = own ? RAR[it.r][1] : K.muted;
    if (own) btns.push({ x: lx, y, w: lw, h: rh, fn: () => { equipItem(tab, it.id); } });
    bctx.fillStyle = eq ? 'rgba(255,216,74,0.14)' : 'rgba(22,18,28,0.88)';
    rr(lx, y, lw, rh, 6);
    bctx.fill();
    bctx.strokeStyle = eq ? K.gold : '#3A3244';
    bctx.lineWidth = 1.1;
    bctx.stroke();
    drawItemIcon(it, lx + Math.round(24 * S), y + rh / 2, 0.92 * S);
    const tx = lx + Math.round(48 * S);
    T(own ? itemName(it) : '???', tx, y + Math.round(20 * S), Math.round(12 * S), rc, 700, 'left', true);
    T(own ? desc(it.m) : t('boss_drop'), tx, y + Math.round(38 * S), Math.round(9.4 * S), K.ink, 400, 'left', false);
    T(eq ? t('equipped') : own ? t('equip') : t('locked'), lx + lw - 14, y + Math.round(22 * S), Math.round(10.5 * S), eq ? K.gold : K.muted, 700, 'right', false);
  });

  const vw = Math.round(186 * S), vh = Math.round(32 * S);
  btn(t('back_combat'), W / 2 - vw / 2, H - vh - Math.round(14 * S), vw, vh, () => { state = 'play'; }, Math.round(11.5 * S), { serif: true });
}

// ---------- Desktop Sidebars (W > 1024px) ----------
function drawSidebarFrame(box) {
  const g = bctx.createLinearGradient(box.x, box.y, box.x, box.y + box.h);
  g.addColorStop(0, 'rgba(18,14,25,0.86)');
  g.addColorStop(1, 'rgba(10,8,15,0.92)');
  bctx.fillStyle = g;
  rr(box.x, box.y, box.w, box.h, 10);
  bctx.fill();
  bctx.strokeStyle = 'rgba(152,136,168,0.34)';
  bctx.lineWidth = 1.1;
  rr(box.x, box.y, box.w, box.h, 10);
  bctx.stroke();
}

function drawLeftSidebar(box) {
  if (!box) return;
  const S = L.S || 1;
  drawSidebarFrame(box);

  const px = box.x + 14;
  const pw = box.w - 28;
  let y = box.y + Math.round(22 * S);

  const mapTitle = (RUN && RUN.cycle > 1) ? (t('hud_cycle', { c: RUN.cycle }).toUpperCase() + ' · ' + t('side_map_title')) : t('side_map_title');
  T(mapTitle, box.x + box.w / 2, y, Math.round((RUN && RUN.cycle > 1 ? 10.5 : 12) * S), (RUN && RUN.cycle > 1) ? '#7FE8FF' : K.gold, 700, 'center', true, 1.2);
  y += Math.round(10 * S);
  bctx.strokeStyle = 'rgba(200,160,84,0.28)';
  bctx.lineWidth = 1;
  bctx.beginPath(); bctx.moveTo(px, y); bctx.lineTo(px + pw, y); bctx.stroke();
  y += Math.round(14 * S);

  // Reserve bottom 36% of left sidebar for Obtained Relics
  const relicsTop = box.y + Math.round(box.h * 0.64);
  const mapAvail = Math.max(220, relicsTop - y - 10);
  const totalRows = 15 + 3 + 2; // 15 fights + 3 stage headers + 2 bonfires
  const stepY = Math.min(Math.round(21 * S), Math.floor(mapAvail / totalRows));
  const spineX = px + Math.round(12 * S);

  // Vertical timeline spine
  bctx.strokeStyle = 'rgba(120,104,140,0.40)';
  bctx.lineWidth = 1.5;
  bctx.beginPath();
  bctx.moveTo(spineX, y + 4);
  bctx.lineTo(spineX, y + stepY * (totalRows - 1));
  bctx.stroke();

  const curStage = RUN ? RUN.stageIdx : 0;
  const curFight = RUN ? RUN.fightIdx : 0;

  STAGES.forEach((stg, si) => {
    const activeStage = si === curStage;
    T(t('hud_stage', { id: stg.id }) + ' · ' + stageName(stg), px, y + Math.round(4 * S), Math.round(10 * S), activeStage ? K.gold : K.muted, 700, 'left', true);
    y += stepY;

    const totalInStage = stg.commons + 1;
    for (let fi = 0; fi < totalInStage; fi++) {
      const isBoss = fi === stg.commons;
      const done = si < curStage || (si === curStage && fi < curFight);
      const current = si === curStage && fi === curFight;

      if (current) {
        bctx.fillStyle = 'rgba(255,216,74,0.14)';
        rr(px - 2, y - stepY * 0.45, pw + 4, stepY * 0.92, 4);
        bctx.fill();
      }

      const r = isBoss ? 5.2 : 3.6;
      bctx.fillStyle = current ? K.gold : (done ? '#8A6F3E' : '#2D2638');
      bctx.beginPath();
      if (isBoss) {
        bctx.moveTo(spineX, y - r); bctx.lineTo(spineX + r, y); bctx.lineTo(spineX, y + r); bctx.lineTo(spineX - r, y);
        bctx.closePath();
      } else {
        bctx.arc(spineX, y, r, 0, 7);
      }
      bctx.fill();
      bctx.strokeStyle = current ? '#FFF6C8' : (done ? K.gold : (isBoss ? '#B58CFF' : '#584E68'));
      bctx.lineWidth = current ? 1.5 : 1;
      bctx.stroke();

      const bossObj = isBoss ? BOSSES[stg.bossIndex] : null;
      const nodeLabel = isBoss ? (bossObj ? bossObj.n : 'Boss') : t('hud_foe', { n: fi + 1, tot: stg.commons });
      const col = current ? '#FFF6D8' : (done ? '#A99C84' : (isBoss ? '#D4A8FF' : K.muted));
      T(nodeLabel, spineX + Math.round(13 * S), y + Math.round(3.5 * S), Math.round(9.5 * S), col, current || isBoss ? 700 : 500, 'left', isBoss);
      y += stepY;
    }

    if (stg.bonfireAfter) {
      bctx.fillStyle = si < curStage ? '#FF9A3A' : '#4E3832';
      bctx.beginPath();
      bctx.arc(spineX, y, 3.6, 0, 7);
      bctx.fill();
      T(t('bonfire_title'), spineX + Math.round(13 * S), y + Math.round(3.5 * S), Math.round(9 * S), si < curStage ? '#FFB060' : '#8A7872', 600, 'left', false);
      y += stepY;
    }
  });

  // Obtained Relics Section
  let ry = Math.max(y + 8, relicsTop);
  bctx.strokeStyle = 'rgba(200,160,84,0.28)';
  bctx.beginPath(); bctx.moveTo(px, ry); bctx.lineTo(px + pw, ry); bctx.stroke();
  ry += Math.round(18 * S);
  T(t('side_relics_title'), box.x + box.w / 2, ry, Math.round(11.5 * S), K.gold, 700, 'center', true, 1.2);
  ry += Math.round(16 * S);

  const owned = (RUN && RUN.relics) ? RUN.relics.map(id => RELICS.find(r => r.id === id)).filter(Boolean) : [];
  if (!owned.length) {
    para(t('side_no_relics'), box.x + box.w / 2, ry + 6, pw - 8, Math.round(13 * S), Math.round(9.5 * S), K.muted, 'center');
  } else {
    owned.forEach(rel => {
      if (ry + 30 > box.y + box.h - 8) return;
      const rc = RAR[rel.rarity][1];
      drawRelicIcon(rel.id, px + Math.round(11 * S), ry + Math.round(4 * S), 0.72 * S);
      T(relicName(rel), px + Math.round(26 * S), ry + 3, Math.round(10 * S), rc, 700, 'left', true);
      ry = para(relicDesc(rel), px + Math.round(26 * S), ry + Math.round(15 * S), pw - Math.round(28 * S), Math.round(12 * S), Math.round(8.8 * S), K.ink, 'left') + 5;
    });
  }
}

function drawRightSidebar(box) {
  if (!box) return;
  const S = L.S || 1;
  drawSidebarFrame(box);

  const px = box.x + 14;
  const pw = box.w - 28;
  let y = box.y + Math.round(22 * S);

  // 1. Elemental Wheel (Physical, Fire, Water + Prism core)
  T(t('side_wheel_title'), box.x + box.w / 2, y, Math.round(12 * S), K.gold, 700, 'center', true, 1.4);
  y += Math.round(10 * S);
  bctx.strokeStyle = 'rgba(200,160,84,0.28)';
  bctx.beginPath(); bctx.moveTo(px, y); bctx.lineTo(px + pw, y); bctx.stroke();

  const wCx = box.x + box.w / 2;
  const wR = Math.min(Math.round(46 * S), pw * 0.28);
  const wCy = y + wR + Math.round(22 * S);

  bctx.strokeStyle = 'rgba(152,136,168,0.28)';
  bctx.lineWidth = 1.4;
  bctx.beginPath();
  bctx.arc(wCx, wCy, wR, 0, 7);
  bctx.stroke();

  const nodes = [
    { id: 1, ang: -Math.PI / 2 },
    { id: 2, ang: Math.PI / 6 },
    { id: 3, ang: (5 * Math.PI) / 6 }
  ];
  nodes.forEach((nd, idx) => {
    const next = nodes[(idx + 1) % 3];
    const x1 = wCx + Math.cos(nd.ang) * wR, y1 = wCy + Math.sin(nd.ang) * wR;
    const x2 = wCx + Math.cos(next.ang) * wR, y2 = wCy + Math.sin(next.ang) * wR;
    bctx.strokeStyle = 'rgba(255,216,74,0.22)';
    bctx.lineWidth = 1;
    bctx.beginPath(); bctx.moveTo(x1, y1); bctx.lineTo(x2, y2); bctx.stroke();
  });

  // Prism core jewel
  bctx.fillStyle = 'rgba(255,255,255,0.16)';
  bctx.beginPath();
  bctx.arc(wCx, wCy, Math.round(11 * S), 0, 7);
  bctx.fill();
  T(t('prism_say'), wCx, wCy + Math.round(3 * S), Math.round(7.8 * S), '#FFF', 700, 'center', false);

  nodes.forEach(nd => {
    const nx = wCx + Math.cos(nd.ang) * wR, ny = wCy + Math.sin(nd.ang) * wR;
    const isWeak = foe && foe.w === nd.id;
    const isRes = foe && foe.r === nd.id;
    const nr = Math.round((isWeak ? 17 : 14) * S);

    if (isWeak) {
      bctx.strokeStyle = '#FFF';
      bctx.lineWidth = 1.8;
      bctx.beginPath();
      bctx.arc(nx, ny, nr + 4, 0, 7);
      bctx.stroke();
    }
    bctx.fillStyle = isRes ? 'rgba(26,22,34,0.9)' : ECOL[nd.id];
    bctx.globalAlpha = isRes ? 0.55 : 0.92;
    bctx.beginPath();
    bctx.arc(nx, ny, nr, 0, 7);
    bctx.fill();
    bctx.globalAlpha = 1;
    bctx.strokeStyle = ECOL[nd.id];
    bctx.lineWidth = 1.4;
    bctx.stroke();
    rune(nd.id, nx, ny, nr * 0.42);
    const lblY = nd.id === 1 ? ny - nr - 6 : ny + nr + Math.round(12 * S);
    const suffix = isWeak ? ' (1.85×)' : (isRes ? ' (0.5×)' : '');
    T(elName(nd.id) + suffix, nx, lblY, Math.round(9.2 * S), isWeak ? '#FFF' : ECOL[nd.id], 700, 'center', false);
  });

  y = wCy + wR + Math.round(34 * S);
  y = para(t('side_wheel_note'), wCx, y, pw, Math.round(12.5 * S), Math.round(8.8 * S), K.muted, 'center') + Math.round(8 * S);

  // 2. Active Rules Section (Boss Mechanic / Stage 2+ Gloom Pressure / Curse)
  bctx.strokeStyle = 'rgba(200,160,84,0.28)';
  bctx.beginPath(); bctx.moveTo(px, y); bctx.lineTo(px + pw, y); bctx.stroke();
  y += Math.round(18 * S);
  T(t('side_rules_title'), wCx, y, Math.round(11.5 * S), K.gold, 700, 'center', true, 1.2);
  y += Math.round(16 * S);

  if (foe && foe.boardRule) {
    T(bossRuleName(foe.boardRule), px, y, Math.round(10.5 * S), '#D49BFF', 700, 'left', true);
    y = para(bossRuleDesc(foe.boardRule), px, y + Math.round(15 * S), pw, Math.round(13 * S), Math.round(9.2 * S), K.ink, 'left') + 4;
  } else {
    const ruleMsg = (RUN && RUN.stageIdx >= 1) ? t('side_common_rule') : t('side_common_s1');
    y = para(ruleMsg, px, y, pw, Math.round(13 * S), Math.round(9.2 * S), (RUN && RUN.stageIdx >= 1) ? '#D49BFF' : K.ink, 'left') + 4;
  }
  if (RUN && RUN.curseAtkMult > 1.01) {
    y = para(t('side_curse_rule', { pct: Math.round((RUN.curseAtkMult - 1) * 100) }), px, y + 2, pw, Math.round(13 * S), Math.round(9.2 * S), K.bad, 'left') + 4;
  }

  // 3. Compact Combat Log Section
  y += Math.round(8 * S);
  bctx.strokeStyle = 'rgba(200,160,84,0.28)';
  bctx.beginPath(); bctx.moveTo(px, y); bctx.lineTo(px + pw, y); bctx.stroke();
  y += Math.round(18 * S);
  T(t('side_log_title'), wCx, y, Math.round(11.5 * S), K.gold, 700, 'center', true, 1.2);
  y += Math.round(16 * S);

  if (!combatLog.length) {
    T(t('side_no_logs'), wCx, y + 6, Math.round(9.2 * S), K.muted, 400, 'center', false);
  } else {
    combatLog.forEach((entry, idx) => {
      if (y + 14 > box.y + box.h - 8) return;
      bctx.save();
      bctx.globalAlpha = Math.max(0.45, 1 - idx * 0.11);
      T('• ' + entry.text, px, y, Math.round(9.2 * S), entry.col || K.ink, 600, 'left', false);
      bctx.restore();
      y += Math.round(15 * S);
    });
  }
}

function gameScreen() {
  const S = L.S || 1;
  const cs = L.cs, gx = L.gx, gy = L.gy;
  const enr = foe.hp < foe.max * 0.5;
  const col = L.col || { x: 8, w: W - 16 };

  bctx.save();
  // Micro-zoom on 100% Full Counter-Attack + Camera Shake
  if (camZoom > 1.001) {
    const zx = L.parryX || W / 2, zy = L.parryY || H / 2;
    bctx.translate(zx, zy);
    bctx.scale(camZoom, camZoom);
    bctx.translate(-zx, -zy);
  }
  if (shake > 0) {
    const sx = (Math.random() - 0.5) * shake + shakeDir[0] * shake * 0.4;
    const sy = (Math.random() - 0.5) * shake + shakeDir[1] * shake * 0.4;
    bctx.translate(sx, sy);
  }
  bg(enr);

  // Subtle gothic stone framing pillars separating central stage
  if (W > col.w + 36) {
    bctx.fillStyle = 'rgba(10,8,15,0.28)';
    bctx.fillRect(col.x - 6, 0, col.w + 12, H);
    bctx.strokeStyle = 'rgba(130,114,148,0.22)';
    bctx.lineWidth = 1;
    bctx.beginPath();
    bctx.moveTo(col.x - 6, 0); bctx.lineTo(col.x - 6, H);
    bctx.moveTo(col.x + col.w + 6, 0); bctx.lineTo(col.x + col.w + 6, H);
    bctx.stroke();
  }

  // Desktop Functional Sidebars (>1024px)
  if (L.showSidebars) {
    drawLeftSidebar(L.leftSide);
    drawRightSidebar(L.rightSide);
  }

  // ---------- 1. TOP BANNER: Enemy HUD (Flush to Top & Board) ----------
  const TH = L.topHud;
  const topG = bctx.createLinearGradient(TH.x, TH.y, TH.x, TH.y + TH.h);
  topG.addColorStop(0, 'rgba(24,19,32,0.95)');
  topG.addColorStop(1, 'rgba(11,9,16,0.96)');
  bctx.fillStyle = topG;
  rr(TH.x, TH.y, TH.w, TH.h, 8);
  bctx.fill();

  bctx.strokeStyle = state === 'strike' ? 'rgba(255,216,74,0.88)' : (enr ? 'rgba(255,90,62,0.58)' : 'rgba(168,142,98,0.48)');
  bctx.lineWidth = state === 'strike' ? 1.8 : 1.25;
  rr(TH.x, TH.y, TH.w, TH.h, 8);
  bctx.stroke();

  const foeGlow = bctx.createRadialGradient(L.foeX, L.foeY, 4, L.foeX, L.foeY, TH.h * 0.56);
  foeGlow.addColorStop(0, enr ? 'rgba(255,68,48,0.28)' : 'rgba(155,82,215,0.18)');
  foeGlow.addColorStop(1, 'rgba(0,0,0,0)');
  bctx.fillStyle = foeGlow;
  bctx.beginPath();
  bctx.arc(L.foeX, L.foeY, TH.h * 0.56, 0, 7);
  bctx.fill();

  let tele = 0, swing = 0, bladeFlash = 0;
  if (state === 'strike' && strike && strike.res === null) {
    const b = strike.b[strike.k];
    if (strike.t < b.d) tele = Math.min(1, strike.t / Math.max(0.01, b.d));
    else {
      const prog = Math.min(1, (strike.t - b.d) / b.T);
      tele = Math.max(0, 1 - prog * 1.4);
      swing = prog > 0.72 ? (prog - 0.72) / 0.28 : 0;
    }
    if (b.flashT > 0) bladeFlash = b.flashT / 0.22;
  }
  drawFoe(foe, L.foeX + (bossHit > 0 ? (Math.random() - 0.5) * 8 * bossHit : 0), L.foeY, L.foeScale, tele, swing, bladeFlash);

  const fInfoX = Math.round(TH.x + TH.h * 0.88);
  const fInfoW = TH.x + TH.w - fInfoX - Math.round(12 * S);
  const stageObj = STAGES[RUN ? RUN.stageIdx : 0];
  const compactTop = TH.w < 430;

  // Enlarged Ornate Menu & Settings in Top-Right (~35% larger)
  const uBtnH = Math.round(Math.max(26, 26 * S));
  const menuW = Math.round((compactTop ? 64 : 74) * S);
  const setW = Math.round((compactTop ? 32 : 90) * S);
  const setX = TH.x + TH.w - setW - Math.round(10 * S);
  const menuX = setX - menuW - Math.round(6 * S);
  const topBtnY = TH.y + Math.round(8 * S);

  L.menuBtn = ornateBtn(t('hud_menu'), menuX, topBtnY, menuW, uBtnH, () => { state = 'confirmMenu'; }, Math.round(11 * S), 'menu');
  L.settingsBtn = ornateBtn(compactTop ? '' : t('hud_settings'), setX, topBtnY, setW, uBtnH, () => { prevState = state; state = 'settings'; }, Math.round(10.5 * S), 'gear');

  // Enemy & Boss Name (Strictly bounded left of Menu/Settings; distinct Spectral Blue vs Crimson-Gold Boss)
  const availTitleW = Math.max(70, menuX - fInfoX - Math.round(14 * S));
  const p2Badge = (foe.boss && foe.phase2) ? (' · ' + t('hud_phase2')) : '';
  let fullTitle = foe.name + p2Badge;
  let titleSz = Math.round(16 * S);
  bctx.font = '700 ' + titleSz + 'px ' + SERIF;
  while (titleSz > Math.round(9.5 * S) && bctx.measureText(fullTitle).width > availTitleW) {
    titleSz -= 0.5;
    bctx.font = '700 ' + titleSz + 'px ' + SERIF;
  }
  let drawFoeName = fullTitle;
  if (bctx.measureText(drawFoeName).width > availTitleW) {
    while (drawFoeName.length > 3 && bctx.measureText(drawFoeName + '…').width > availTitleW) {
      drawFoeName = drawFoeName.slice(0, -1);
    }
    drawFoeName += '…';
  }
  const foeNameCol = foe.boss ? (foe.phase2 ? '#FF8A4A' : '#FF6B5B') : '#8AB4F8';
  T(drawFoeName, fInfoX, TH.y + Math.round(25 * S), titleSz, foeNameCol, 700, 'left', true);

  const fBarY = TH.y + Math.round(Math.max(33 * S, TH.h * 0.34));
  const fBarH = Math.round(Math.max(17, 17 * S));
  drawGothicHpBar(fInfoX, fBarY, fInfoW, fBarH, foe.hp, foe.max, enr, Math.round(11.5 * S));

  // Two cleanly separated lines below Enemy HP Bar: Row 1 (Elemental Weak/Res + Rule/Burn) & Row 2 (Stage/Foe/Souls)
  const fRow1Y = fBarY + fBarH + Math.round(14 * S);
  const fRow2Y = Math.max(fRow1Y + Math.round(14 * S), TH.y + TH.h - Math.round(8 * S));
  const weakTxt = t('hud_weak', { el: elName(foe.w) });
  const resTxt = t('hud_resist', { el: elName(foe.r) });
  const elFont = Math.round(11 * S);
  T(weakTxt, fInfoX, fRow1Y, elFont, ECOL[foe.w], 700, 'left', false);
  bctx.font = '700 ' + elFont + 'px ' + SANS;
  const weakW = bctx.measureText(weakTxt + '  ').width;
  const resX = fInfoX + weakW + 4;
  T(resTxt, resX, fRow1Y, elFont, ECOL[foe.r], 700, 'left', false);
  const resW = bctx.measureText(resTxt + ' ').width;

  if (foe.burn > 0) {
    const burnSz = Math.round(9.5 * S);
    const burnTxt = t('hud_burn', { s: Math.ceil(foe.burn) });
    bctx.font = '700 ' + burnSz + 'px ' + SANS;
    const burnW = bctx.measureText(burnTxt).width;
    const burnY = (resX + resW + 8 <= fInfoX + fInfoW - burnW) ? fRow1Y : fRow2Y;
    T(burnTxt, fInfoX + fInfoW, burnY, burnSz, '#FF8A4A', 700, 'right', false);
  } else if (foe.boardRule && !compactTop) {
    T(bossRuleName(foe.boardRule), fInfoX + fInfoW, fRow1Y, Math.round(9.5 * S), '#D49BFF', 600, 'right', false);
  }

  const fightLabel = foe.boss ? t('hud_boss') : t('hud_foe', { n: (RUN ? RUN.fightIdx : 0) + 1, tot: stageObj.commons });
  const cycPrefix = (RUN && RUN.cycle > 1) ? ('C' + RUN.cycle + ' · ') : '';
  const stageLabel = cycPrefix + (compactTop ? t('hud_stage_short', { id: stageObj.id }) : t('hud_stage', { id: stageObj.id })) + ' · ' + fightLabel + ' · Souls +' + runC;
  const scoreVal = RUN ? (RUN.score || 0) : 0;
  const scoreTxt = t('hud_score', { n: scoreVal.toLocaleString() });
  let r2Sz = Math.round((compactTop ? 9.2 : 10.5) * S);
  bctx.font = '700 ' + r2Sz + 'px ' + SANS;
  while (r2Sz > 7.5 && (bctx.measureText(stageLabel).width + bctx.measureText(scoreTxt).width + 12) > fInfoW) {
    r2Sz -= 0.5;
    bctx.font = '700 ' + r2Sz + 'px ' + SANS;
  }
  T(stageLabel, fInfoX, fRow2Y, r2Sz, K.muted, 600, 'left', false);
  bctx.save();
  if ('fontVariantNumeric' in bctx) bctx.fontVariantNumeric = 'tabular-nums';
  T(scoreTxt, fInfoX + fInfoW, fRow2Y, r2Sz, '#FFE57F', 700, 'right', false);
  bctx.restore();

  // ---------- 2. MIDDLE STAGE: 8x8 Altar Grid ----------
  bctx.fillStyle = 'rgba(10,8,14,0.72)';
  rr(gx - 5, gy - 5, 8 * cs + 10, 8 * cs + 10, 8);
  bctx.fill();
  frame(gx, gy, 8 * cs, 8 * cs, cs);

  const dg = dragging();
  const prev = dg ? dropCell() : null;
  const h = dg ? hand[drag.i] : null;
  const ok = prev && h && fits(h.s, prev[0], prev[1]);
  const hl = new Set();
  if (ok) {
    const g2 = G.map(r => r.slice());
    h.s.c.forEach(([x, y]) => { g2[prev[1] + y][prev[0] + x] = h.p; });
    lineInfo(g2).forEach(ln => {
      for (let k = 0; k < 8; k++) hl.add(ln.r ? k + ',' + ln.i : ln.i + ',' + k);
    });
  }

  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const px = gx + x * cs, py = gy + y * cs, v = G[y][x];
      if (v) cellDraw(px, py, cs, v, 1, gloomHP[y][x]);
      else {
        bctx.strokeStyle = 'rgba(84,72,98,0.42)';
        bctx.lineWidth = 1;
        rr(px + 2, py + 2, cs - 4, cs - 4, Math.max(2, cs * 0.14));
        bctx.stroke();
      }
      if (fireEdges[y] && fireEdges[y][x] > 0) {
        const fp = 0.55 + 0.35 * Math.sin(tt * 9 + x + y);
        bctx.fillStyle = 'rgba(255,78,28,' + (0.28 * fp) + ')';
        rr(px + 2, py + 2, cs - 4, cs - 4, Math.max(2, cs * 0.14));
        bctx.fill();
        bctx.strokeStyle = 'rgba(255,152,48,' + (0.85 * fp) + ')';
        bctx.lineWidth = 1.6;
        bctx.stroke();
      }
      if (hl.has(x + ',' + y)) {
        bctx.fillStyle = 'rgba(255,244,195,' + (0.30 + 0.18 * Math.sin(tt * 10)) + ')';
        rr(px + 2, py + 2, cs - 4, cs - 4, Math.max(2, cs * 0.14));
        bctx.fill();
      }
    }
  }
  if (ok) {
    h.s.c.forEach(([x, y]) => cellDraw(gx + (prev[0] + x) * cs, gy + (prev[1] + y) * cs, cs, h.p, 0.72));
  }
  linkGlow();
  // Chiaroscuro Ink Blindness overlay (hides element colors/runes on occupied blocks; leaves empty cells visibly open)
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      if (inkTurns[y] && inkTurns[y][x] > 0) {
        const px = gx + x * cs, py = gy + y * cs;
        const pad = Math.max(1.5, cs * 0.06);
        const rad = Math.max(2, cs * 0.16);
        if (G[y][x] !== 0) {
          bctx.fillStyle = 'rgba(11,8,16,0.95)';
          rr(px + pad, py + pad, cs - pad * 2, cs - pad * 2, rad);
          bctx.fill();
          bctx.strokeStyle = 'rgba(181,140,255,0.58)';
          bctx.lineWidth = 1.2;
          bctx.stroke();
          bctx.fillStyle = 'rgba(181,140,255,0.28)';
          bctx.beginPath();
          bctx.arc(px + cs * 0.5, py + cs * 0.5, cs * 0.18, 0, 7);
          bctx.fill();
        } else {
          bctx.fillStyle = 'rgba(115,62,188,0.14)';
          rr(px + pad, py + pad, cs - pad * 2, cs - pad * 2, rad);
          bctx.fill();
          bctx.save();
          bctx.setLineDash([Math.max(3, cs * 0.14), Math.max(3, cs * 0.12)]);
          bctx.strokeStyle = 'rgba(181,140,255,0.46)';
          bctx.lineWidth = 1.0;
          bctx.stroke();
          bctx.restore();
          bctx.fillStyle = 'rgba(181,140,255,0.34)';
          bctx.beginPath();
          bctx.arc(px + pad + 4, py + pad + 4, Math.max(1.4, cs * 0.055), 0, 7);
          bctx.arc(px + cs - pad - 4, py + cs - pad - 4, Math.max(1.2, cs * 0.045), 0, 7);
          bctx.fill();
        }
      }
    }
  }
  boardSweep();

  if (strike) {
    bctx.fillStyle = 'rgba(213,54,75,' + (0.18 + 0.12 * Math.sin(tt * 14)) + ')';
    for (let k = 0; k < 8; k++) {
      const x = strike.r ? k : strike.i, y = strike.r ? strike.i : k;
      rr(gx + x * cs + 1, gy + y * cs + 1, cs - 2, cs - 2, 4);
      bctx.fill();
    }
  }

  // ---------- 3. MIDDLE STAGE: 3-Piece Hand Tray ----------
  const slotGap = Math.round(8 * S);
  const slotW = (L.tw - slotGap * 2) / 3;
  for (let i = 0; i < 3; i++) {
    const sx = Math.round(L.tx + i * (slotW + slotGap));
    const sy = Math.round(L.ty);
    const sw = Math.round(slotW);
    const sh = Math.round(L.th);
    const hh = hand && hand[i];
    const isHov = state === 'play' && hh && hoverSlot === i;
    const isSel = state === 'play' && hh && selSlot === i;
    const playable = !!(hh && anyFit(hh.s));
    const fitsNow = playable && anyFit1(hh.s);
    const needsRotate = playable && !fitsNow;

    const sg = bctx.createLinearGradient(sx, sy, sx, sy + sh);
    sg.addColorStop(0, isHov ? 'rgba(46,38,60,0.94)' : 'rgba(22,18,30,0.84)');
    sg.addColorStop(1, 'rgba(12,10,17,0.92)');
    bctx.fillStyle = sg;
    rr(sx, sy, sw, sh, 7);
    bctx.fill();
    bctx.strokeStyle = isHov
      ? 'rgba(255,216,74,0.82)'
      : (needsRotate ? 'rgba(127,232,255,' + (0.55 + 0.25 * Math.sin(tt * 5)) + ')' : (isSel ? 'rgba(255,216,74,0.45)' : 'rgba(84,72,98,0.55)'));
    bctx.lineWidth = (isHov || needsRotate) ? 1.4 : 1.0;
    bctx.stroke();

    if (!hh || (dg && drag.i === i)) continue;
    const slotCell = Math.max(9, Math.min(L.tc, Math.floor((sw - 18) / Math.max(1, hh.s.w)), Math.floor((sh - (needsRotate ? 24 : 16)) / Math.max(1, hh.s.h))));
    pieceDraw(hh, sx + sw / 2, sy + sh / 2 + (needsRotate ? -3 : 2), slotCell, playable ? 1 : 0.30, {
      glowBoost: playable ? (isHov ? 0.95 : (isSel ? 0.55 : 0.30)) : 0,
      glint: playable,
      phase: i * 0.7
    });

    if (needsRotate) {
      let rotSz = Math.round(8.8 * S);
      const rotLbl = t('rotate_fit');
      bctx.font = '700 ' + rotSz + 'px ' + SANS;
      while (rotSz > 7 && bctx.measureText(rotLbl).width > sw - 10) {
        rotSz -= 0.5;
        bctx.font = '700 ' + rotSz + 'px ' + SANS;
      }
      T(rotLbl, sx + sw / 2, sy + sh - Math.round(5 * S), rotSz, '#7FE8FF', 700, 'center', false);
    }

    if (state === 'play') {
      const rbSz = Math.max(20, Math.min(28, Math.floor(sh * 0.30)));
      btn('↻', sx + sw - rbSz - 4, sy + 4, rbSz, rbSz, () => { selSlot = i; rotatePiece(i); }, Math.round(12 * S), {
        radius: 4,
        accent: needsRotate ? '#7FE8FF' : 'rgba(255,216,74,0.58)'
      });
    }
  }
  if (state === 'play' && hand.some(Boolean)) {
    T(t('hud_tray_hint'), L.tx + L.tw / 2, L.ty + L.th + Math.round(13 * S), Math.round(10 * S), K.muted, 400, 'center', false);
  }

  // ---------- 4. BOTTOM DOCK: Expanded Gothic Hero HUD (Flush to Tray & Bottom) ----------
  const BH = L.botHud;
  const botG = bctx.createLinearGradient(BH.x, BH.y, BH.x, BH.y + BH.h);
  botG.addColorStop(0, 'rgba(22,17,30,0.95)');
  botG.addColorStop(1, 'rgba(9,7,13,0.98)');
  bctx.fillStyle = botG;
  rr(BH.x, BH.y, BH.w, BH.h, 8);
  bctx.fill();

  bctx.strokeStyle = ward > 0 ? 'rgba(58,200,255,0.58)' : 'rgba(168,142,98,0.48)';
  bctx.lineWidth = 1.25;
  rr(BH.x, BH.y, BH.w, BH.h, 8);
  bctx.stroke();

  const heroGlow = bctx.createRadialGradient(L.playerX, L.playerY, 4, L.playerX, L.playerY, BH.h * 0.50);
  heroGlow.addColorStop(0, ward > 0 ? 'rgba(58,200,255,0.28)' : 'rgba(255,152,56,0.22)');
  heroGlow.addColorStop(1, 'rgba(0,0,0,0)');
  bctx.fillStyle = heroGlow;
  bctx.beginPath();
  bctx.arc(L.playerX, L.playerY, BH.h * 0.50, 0, 7);
  bctx.fill();
  drawKnight(L.playerX, L.playerY, L.playerScale, pAnim, pT, ward);

  // Armor / Armadura button directly below Knight avatar in Bottom Panel
  const armorW = Math.round(Math.max(72, Math.min(98, 86 * S)));
  const armorH = Math.round(Math.max(24, 25 * S));
  const armorX = Math.max(BH.x + 8, Math.round(L.playerX - armorW / 2));
  const armorY = BH.y + BH.h - armorH - Math.round(8 * S);
  L.armorBtn = ornateBtn(t('hud_armor'), armorX, armorY, armorW, armorH, openGear, Math.round(10.5 * S), 'armor');

  // Enlarged (~35%) Action Buttons Dock on Right of Bottom Panel
  const actColW = Math.round(Math.max(150, Math.min(242, BH.w * 0.40)));
  const actX = BH.x + BH.w - actColW - Math.round(10 * S);
  const actH = Math.round(Math.max(28, Math.min(40, (BH.h - 24 * S) * 0.43)));
  const actY1 = BH.y + Math.round((BH.h - (actH * 2 + 8)) / 2);
  const actY2 = actY1 + actH + 8;
  const halfActW = Math.floor((actColW - 8) / 2);

  const spNeed = RUN ? getSpellCooldown() : 8;
  const spReady = RUN && state === 'play' && RUN.spellCharge >= spNeed;
  const spLbl = spReady ? t('hud_transmute') : t('hud_transm_cd', { cur: RUN ? RUN.spellCharge : 0, need: spNeed });
  const canFlask = state === 'play' && flask > 0 && hp < maxHP;
  const altReady = RUN && state === 'play' && !RUN.altarUsed;

  const flBox = btn('', actX, actY1, halfActW, actH, useFlask, Math.round(11 * S), {
    radius: 5,
    disabled: state !== 'play' || flask <= 0,
    accent: (state === 'play' && flask > 0) ? '#FF9A1A' : '#3E3648'
  });
  flaskIcon(flBox.x + Math.round(15 * S), flBox.y + actH / 2, 0.58 * S, flask > 0 ? 1 : 0);
  T(flask + '/' + flaskMax + (halfActW >= 82 ? ' E' : ''), flBox.x + Math.round(24 * S) + (halfActW - Math.round(26 * S)) / 2, flBox.y + actH * 0.65, Math.round(11 * S), (state === 'play' && flask > 0) ? (canFlask ? '#FFF4DE' : '#FFD8A8') : K.muted, 700, 'center', false);

  if (RUN) {
    btn(spLbl, actX + halfActW + 8, actY1, halfActW, actH, castTransmuteSpell, Math.round(10.5 * S), {
      radius: 5,
      disabled: !spReady,
      accent: spReady ? '#3AC8FF' : '#3E3648'
    });
    btn(RUN.altarUsed ? t('hud_altar_used') : t('hud_altar'), actX, actY2, actColW, actH, useBloodAltar, Math.round(11.5 * S), {
      radius: 5,
      disabled: !altReady,
      danger: altReady
    });
  }

  // Hero Stats, Stylized Gothic Blood/Ember HP Bar & Glowing Ward Diamonds (Bonfire-only Level Up)
  const leftEdge = Math.max(armorX + armorW, L.playerX + Math.round(24 * S)) + Math.round(10 * S);
  const pInfoX = Math.round(leftEdge);
  const pInfoW = Math.max(106, actX - pInfoX - Math.round(10 * S));
  const row1Y = BH.y + Math.round(24 * S);
  const hpBarH = Math.round(Math.max(22, Math.min(30, 24 * S)));
  const hpBarY = BH.y + Math.round(BH.h * 0.48 - hpBarH * 0.5);
  const row3Y = BH.y + BH.h - Math.round(18 * S);

  const lvSz = Math.round((pInfoW < 155 ? 11.5 : 13.5) * S);
  const lvTxt = t('hud_lv', { lv: SV.lv }) + ' · ' + t('hud_souls', { n: SV.c });
  T(lvTxt, pInfoX, row1Y, lvSz, K.gold, 700, 'left', false);
  bctx.font = '700 ' + lvSz + 'px ' + SANS;
  const lvTxtW = bctx.measureText(lvTxt).width;
  L.soulsHudX = pInfoX + lvTxtW * 0.72;
  L.soulsHudY = row1Y - Math.round(4 * S);

  drawGothicHpBar(pInfoX, hpBarY, pInfoW, hpBarH, hp, maxHP, hp < maxHP * 0.35, Math.round(13.5 * S));

  // Glowing Sapphire Ward Diamonds below Gothic HP Bar
  T(t('hud_ward'), pInfoX, row3Y + Math.round(4 * S), Math.round(12 * S), '#9AD8FF', 700, 'left', false);
  const maxW = typeof getMaxWard === 'function' ? getMaxWard() : CONFIG.maxWard;
  const dStartX = pInfoX + Math.round(44 * S);
  const availWardW = Math.max(48, pInfoW - Math.round(46 * S));
  const dStep = Math.min(Math.round(19 * S), Math.max(Math.round(10 * S), Math.floor(availWardW / Math.max(3, maxW))));
  const dSz = Math.min(Math.round((maxW > 4 ? 12 : 14) * S), Math.max(8, dStep - 2));
  for (let i = 0; i < maxW; i++) {
    diamondIcon(dStartX + i * dStep, row3Y - 1, dSz, i < ward);
  }
  L.wardZone = { x: pInfoX, y: row3Y - 13, w: Math.min(pInfoW, Math.round(44 * S + maxW * dStep)), h: Math.round(26 * S) };
  btns.push({ x: L.wardZone.x, y: L.wardZone.y, w: L.wardZone.w, h: L.wardZone.h, fn: () => { wardTipT = 2.6; } });

  // ---------- 5. CLAIR OBSCUR-INSPIRED PRECISION PARRY OVERLAY ----------
  if (state === 'strike' && strike && strike.res === null) {
    const pz = L.parryZone || { x: col.x, y: TH.h, w: col.w, h: H - TH.h };
    btns.push({ x: pz.x, y: pz.y, w: pz.w, h: pz.h, fn: tapStrike });

    bctx.fillStyle = 'rgba(8,6,12,0.54)';
    rr(gx - 5, gy - 5, 8 * cs + 10, 8 * cs + 10, 8);
    bctx.fill();

    const px = L.parryX, py = L.parryY;
    const rt = L.ringTarget || 30;
    const b = strike.b[strike.k];
    const live = strike.t >= b.d;
    const impactT = b.d + b.T;
    const diff = Math.abs(strike.t - impactT);
    const inWin = diff <= strike.halfWin;
    const inBlock = !inWin && diff <= strike.blockHalfWin;
    const r = ringR();
    const ringCol = b.col || K.gold;

    // Subtle dark backing disc inside target so crisp ring edges pop cleanly
    const pAura = bctx.createRadialGradient(px, py, rt * 0.25, px, py, rt * 1.45);
    pAura.addColorStop(0, inWin ? 'rgba(255,248,200,0.42)' : (inBlock ? 'rgba(184,196,212,0.22)' : 'rgba(10,8,14,0.34)'));
    pAura.addColorStop(1, 'rgba(0,0,0,0)');
    bctx.fillStyle = pAura;
    bctx.beginPath();
    bctx.arc(px, py, rt * 1.45, 0, 6.2832);
    bctx.fill();

    // Precision target circle: crisp & unlit until inside the exact Parry / Block window
    if (inWin || inBlock) {
      bctx.strokeStyle = inWin ? 'rgba(255,250,210,0.48)' : 'rgba(184,196,212,0.30)';
      bctx.lineWidth = inWin ? 7.5 : 5.0;
      bctx.beginPath();
      bctx.arc(px, py, rt, 0, 6.2832);
      bctx.stroke();
    }

    bctx.lineWidth = inWin ? 3.4 : (inBlock ? 2.6 : 2.0);
    bctx.strokeStyle = inWin ? '#FFFFFF' : (inBlock ? '#CBD5E1' : 'rgba(196,170,126,0.68)');
    bctx.beginPath();
    bctx.arc(px, py, rt, 0, 6.2832);
    bctx.stroke();

    // Always-visible approaching outer ring (visible during wind-up AND smooth shrink)
    if (!live) {
      const windProg = Math.min(1, strike.t / Math.max(0.01, b.d));
      bctx.save();
      bctx.globalAlpha = 0.45 + 0.45 * windProg;
      bctx.strokeStyle = ringCol;
      bctx.lineWidth = b.kind === 'slow' ? 3.0 : 2.5;
      bctx.beginPath();
      bctx.arc(px, py, r, 0, 6.2832);
      bctx.stroke();

      if (b.kind === 'feint') {
        const wob = r + 5 + Math.sin(tt * 28) * 2.5;
        bctx.setLineDash([6, 6]);
        bctx.strokeStyle = 'rgba(199,138,255,0.78)';
        bctx.lineWidth = 2.0;
        bctx.beginPath();
        bctx.arc(px, py, wob, 0, 6.2832);
        bctx.stroke();
      }
      bctx.restore();
    } else {
      bctx.strokeStyle = inWin ? '#FFFFFF' : (inBlock ? '#CBD5E1' : ringCol);
      bctx.lineWidth = inWin ? 4.2 : (b.kind === 'slow' ? 3.4 : 2.8);
      bctx.beginPath();
      bctx.arc(px, py, r, 0, 6.2832);
      bctx.stroke();
    }

    const badge = parryCD > 0 ? t('parry_recovering') : (tempoLabel(b.kind) || 'PARRY!');
    T(badge, px, py - rt - 18 * S, Math.round(13.5 * S), parryCD > 0 ? K.bad : (inWin ? '#FFFFFF' : ringCol), 800, 'center', true, 1.4);

    // Tempo-colored sequence pips underneath ring (supports up to 10 pips cleanly)
    const pipStep = Math.min(15 * S, Math.max(8 * S, ((col.w || 320) - 48) / Math.max(1, strike.b.length)));
    for (let j = 0; j < strike.b.length; j++) {
      const bj = strike.b[j];
      const dotX = px + (j - (strike.b.length - 1) / 2) * pipStep;
      const dotY = py + rt + 18 * S;
      let dotCol = 'rgba(72,62,88,0.85)';
      if (j < strike.k) {
        dotCol = bj.res === 'miss' ? K.bad : (bj.res === 'block' ? '#B8C4D4' : K.gold);
      } else if (j === strike.k) {
        dotCol = bj.col || '#FFF';
      }
      bctx.fillStyle = dotCol;
      bctx.beginPath();
      bctx.arc(dotX, dotY, (j === strike.k ? 4.8 : 3.5) * S, 0, 7);
      bctx.fill();
      if (j > strike.k && bj.col) {
        bctx.strokeStyle = bj.col;
        bctx.lineWidth = 1.3;
        bctx.stroke();
      }
    }

    T(t('parry_prompt'), px, py + rt + 38 * S, Math.round(10.5 * S), K.ink, 700, 'center', false);
  }

  if (dg) pieceDraw(hand[drag.i], drag.x, drag.y - (drag.lift || 0), cs, 0.96, { glowBoost: 1.0, glint: true, phase: 0.2 });

  // ---------- 6. Particles, Waves & Floating Texts ----------
  for (const p of parts) {
    bctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.8));
    if (p.ln) {
      bctx.strokeStyle = p.col;
      bctx.lineWidth = 2;
      bctx.lineCap = 'round';
      bctx.beginPath();
      bctx.moveTo(p.x, p.y);
      bctx.lineTo(p.x - p.vx * 0.038, p.y - p.vy * 0.038);
      bctx.stroke();
    } else {
      bctx.fillStyle = p.col;
      bctx.beginPath();
      bctx.arc(p.x, p.y, p.size, 0, 7);
      bctx.fill();
    }
  }
  for (const w of fx) {
    bctx.globalAlpha = Math.max(0, w.life / w.max);
    bctx.strokeStyle = w.col;
    bctx.lineWidth = 2.5;
    bctx.beginPath();
    bctx.arc(w.x, w.y, w.r, 0, 6.2832);
    bctx.stroke();
  }
  bctx.globalAlpha = 1;
  for (const fl of floats) {
    bctx.globalAlpha = Math.max(0, Math.min(1, (fl.life / fl.max) * 1.6));
    T(fl.txt, fl.x, fl.y, fl.size, fl.col, 700, 'center', true, 0.8);
  }
  bctx.globalAlpha = 1;

  // Soul Consumption Bezier VFX (Spectral Blue & Golden Ember Trails)
  if (typeof soulVfx !== 'undefined' && soulVfx.length) {
    bctx.save();
    bctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < soulVfx.length; i++) {
      const sp = soulVfx[i];
      if (sp.trail && sp.trail.length > 1) {
        for (let j = 1; j < sp.trail.length; j++) {
          const frac = j / sp.trail.length;
          bctx.strokeStyle = sp.col;
          bctx.globalAlpha = frac * 0.72;
          bctx.lineWidth = Math.max(1.2, sp.size * 1.3 * frac);
          bctx.lineCap = 'round';
          bctx.beginPath();
          bctx.moveTo(sp.trail[j - 1].x, sp.trail[j - 1].y);
          bctx.lineTo(sp.trail[j].x, sp.trail[j].y);
          bctx.stroke();
        }
      }
      bctx.globalAlpha = 0.85;
      const rg = bctx.createRadialGradient(sp.x, sp.y, 0.5, sp.x, sp.y, sp.size * 3.4);
      rg.addColorStop(0, '#FFFFFF');
      rg.addColorStop(0.35, sp.col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      bctx.fillStyle = rg;
      bctx.beginPath();
      bctx.arc(sp.x, sp.y, sp.size * 3.4, 0, 7);
      bctx.fill();
    }
    bctx.restore();
  }

  // Ward Tooltip anchored safely ABOVE Bottom HUD
  if (inBox(hoverXY[0], hoverXY[1], L.wardZone) || wardTipT > 0) {
    const tw = Math.min(Math.round(300 * S), W - 24);
    const th = Math.round(44 * S);
    const tx = Math.max(10, Math.min(W - tw - 10, L.wardZone.x));
    const ty = Math.max(10, L.wardZone.y - th - 8);
    bctx.fillStyle = 'rgba(14,12,20,0.96)';
    rr(tx, ty, tw, th, 6);
    bctx.fill();
    bctx.strokeStyle = '#3AC8FF';
    bctx.lineWidth = 1.2;
    bctx.stroke();
    para(t('ward_tip'), tx + tw / 2, ty + Math.round(15 * S), tw - 16, Math.round(13 * S), Math.round(9.8 * S), '#D8F6FF', 'center');
  }

  bctx.restore();

  if (flash > 0) {
    bctx.fillStyle = flashCol || '#FFE9B0';
    bctx.globalAlpha = Math.min(0.48, flash * 0.48);
    bctx.fillRect(0, 0, W, H);
    bctx.globalAlpha = 1;
  }

  if (cutIn) drawCutIn();
  if (typeof tut !== 'undefined' && tut.active && tut.step > 0) drawTutorialOverlay();

  if (state === 'confirmMenu') { btns.length = 0; drawConfirmMenuModal(); }
  else if (state === 'dead') { btns.length = 0; drawDeadModal(); }
  else if (state === 'victory') { btns.length = 0; drawVictoryModal(); }
}

function drawCutIn() {
  if (!cutIn) return;
  const S = L.S || 1;
  const p = Math.max(0, Math.min(1, cutIn.t / cutIn.dur));
  const slideIn = Math.min(1, p / 0.16);
  const slideOut = p > 0.80 ? Math.max(0, (1 - p) / 0.20) : 1;
  const vis = (1 - Math.pow(1 - slideIn, 3)) * slideOut;
  const col = L.col || { x: 0, w: W };
  const cx = col.x + col.w / 2;
  const cy = Math.round(H * 0.36);
  const bandH = Math.round(74 * S * Math.max(0.2, vis));
  const bandW = col.w + 40;
  const xOff = (1 - slideIn) * -120 + (1 - slideOut) * 140;

  bctx.save();
  bctx.translate(cx + xOff, cy);
  bctx.rotate(-0.08);
  bctx.globalAlpha = Math.min(1, vis * 1.15);

  // Diagonal Persona / Clair Obscur black-ink band
  bctx.fillStyle = 'rgba(9,7,13,0.94)';
  bctx.fillRect(-bandW / 2, -bandH / 2, bandW, bandH);
  bctx.fillStyle = cutIn.col || K.gold;
  bctx.fillRect(-bandW / 2, -bandH / 2, bandW, 3);
  bctx.fillStyle = '#FFD84A';
  bctx.fillRect(-bandW / 2, bandH / 2 - 2.5, bandW, 2.5);

  bctx.save();
  bctx.beginPath();
  bctx.rect(-bandW / 2, -bandH / 2, bandW, bandH);
  bctx.clip();
  if (cutIn.kind === 'phase' && foe) {
    drawFoe(foe, -col.w * 0.28, 8, 1.25 * S, 0, 0, 0);
  } else {
    drawKnight(-col.w * 0.28, 14, 1.35 * S, 'atk', 0.45, 0);
  }
  bctx.restore();

  T(cutIn.title, -col.w * 0.14, -4 * S, Math.round(18 * S), '#FFF6DE', 800, 'left', true, 1.6);
  T(cutIn.sub, -col.w * 0.14, 17 * S, Math.round(11 * S), cutIn.col || K.gold, 700, 'left', false, 0.5);
  bctx.restore();
}

function drawTutorialOverlay() {
  const S = L.S || 1;
  const step = tut.step;
  const col = L.col || { x: 8, w: W - 16 };
  let sx = col.x, sy = L.gy, sw = col.w, sh = L.cs * 8;
  let cardY = L.topHud.y + L.topHud.h + 12;

  if (step === 1) {
    sx = Math.min(L.gx, L.tx) - 8;
    sy = L.gy - 8;
    sw = Math.max(L.cs * 8, L.tw) + 16;
    sh = (L.ty + L.th) - L.gy + 16;
    cardY = Math.max(10, L.topHud.y + Math.round(10 * S));
  } else if (step === 2) {
    sx = L.gx - 8;
    sy = L.topHud.y + 4;
    sw = L.cs * 8 + 16;
    sh = (L.gy + L.cs * 8) - L.topHud.y + 4;
    cardY = Math.min(H - Math.round(138 * S), L.ty + 4);
  } else if (step === 3) {
    sx = L.botHud.x + 2;
    sy = L.botHud.y + 2;
    sw = L.botHud.w - 4;
    sh = L.botHud.h - 4;
    cardY = Math.max(16, L.botHud.y - Math.round(138 * S));
  } else {
    const rt = L.ringTarget || 30;
    sx = (L.parryX || W / 2) - rt * 2.4;
    sy = (L.parryY || H / 2) - rt * 2.4;
    sw = rt * 4.8;
    sh = rt * 4.8;
    cardY = Math.min(H - Math.round(138 * S), L.ty + 6);
  }

  // Spotlight cutout mask
  bctx.save();
  bctx.fillStyle = 'rgba(5,4,9,0.74)';
  bctx.beginPath();
  bctx.rect(0, 0, W, H);
  rr(sx, sy, sw, sh, 10);
  bctx.fill('evenodd');
  bctx.strokeStyle = 'rgba(255,216,74,' + (0.65 + 0.30 * Math.sin(tt * 5)) + ')';
  bctx.lineWidth = 2.2;
  rr(sx, sy, sw, sh, 10);
  bctx.stroke();
  bctx.restore();

  // Tutorial instruction card
  const cw = Math.min(Math.round(420 * S), col.w - 12);
  const ch = Math.round(124 * S);
  const cx = Math.round(col.x + (col.w - cw) / 2);
  bctx.fillStyle = 'rgba(20,16,28,0.97)';
  rr(cx, cardY, cw, ch, 9);
  bctx.fill();
  bctx.strokeStyle = K.gold;
  bctx.lineWidth = 1.5;
  bctx.stroke();

  T(t('tut_step_lbl', { n: step }), cx + 14, cardY + Math.round(20 * S), Math.round(9.5 * S), '#3AC8FF', 700, 'left', false, 0.8);
  T(t('tut_' + step + '_title'), cx + 14, cardY + Math.round(39 * S), Math.round(13.5 * S), K.gold, 700, 'left', true);
  para(t('tut_' + step + '_desc'), cx + 14, cardY + Math.round(57 * S), cw - 28, Math.round(13.5 * S), Math.round(10 * S), K.ink, 'left');

  const bh = Math.round(25 * S), skipW = Math.round(76 * S), nextW = Math.round(132 * S);
  const by = cardY + ch - bh - 10;
  btn(t('tut_skip'), cx + 14, by, skipW, bh, skipTutorial, Math.round(9.8 * S), { radius: 4, accent: '#584E68', textCol: K.muted });
  btn(step === 4 ? t('tut_4_btn') : t('tut_next'), cx + cw - nextW - 14, by, nextW, bh, advanceTutorialStep, Math.round(10.2 * S), { radius: 4, serif: true, accent: '#FFE57F' });
}

function drawConfirmMenuModal() {
  const S = L.S || 1;
  bctx.fillStyle = 'rgba(0,0,0,0.72)';
  bctx.fillRect(0, 0, W, H);
  const mw = Math.min(Math.round(360 * S), W - 28), mh = Math.round(146 * S);
  const mx = Math.round((W - mw) / 2), my = Math.round((H - mh) / 2);
  bctx.fillStyle = '#18141E';
  rr(mx, my, mw, mh, 10);
  bctx.fill();
  bctx.strokeStyle = K.gold;
  bctx.lineWidth = 1.4;
  bctx.stroke();

  T(t('confirm_menu_title'), W / 2, my + Math.round(28 * S), Math.round(15 * S), K.gold, 700, 'center', true, 1);
  para(t('confirm_menu_msg'), W / 2, my + Math.round(54 * S), mw - 28, Math.round(16 * S), Math.round(11.5 * S), K.ink, 'center');
  const bh = Math.round(30 * S), hw = (mw - 40) / 2;
  btn(t('save_exit'), mx + 16, my + mh - bh - 14, hw, bh, saveAndExitToMenu, Math.round(11 * S), { serif: true });
  btn(t('cancel'), mx + 24 + hw, my + mh - bh - 14, hw, bh, () => { state = 'play'; }, Math.round(11 * S));
}

function drawCompactHallPreview(mx, y, mw, h, S) {
  bctx.fillStyle = 'rgba(14,11,20,0.88)';
  rr(mx, y, mw, h, 7);
  bctx.fill();
  bctx.strokeStyle = 'rgba(200,160,84,0.45)';
  bctx.lineWidth = 1;
  bctx.stroke();

  const list = Array.isArray(SV.leaderboard) ? SV.leaderboard.slice(0, 5) : [];
  T(t('hall_title') + ' (Top 5)', mx + 12, y + Math.round(16 * S), Math.round(10 * S), K.gold, 700, 'left', true);

  // Initials editor inside modal header
  const pickW = Math.round(74 * S);
  const pickX = mx + mw - 10 - pickW;
  T(t('hall_initials'), pickX - 6, y + Math.round(16 * S), Math.round(9.2 * S), K.muted, 600, 'right', false);
  drawInitialsPicker(pickX, y + Math.round(4 * S), S * 0.88);

  const startY = y + Math.round(28 * S);
  const rh = Math.max(16, Math.floor((h - Math.round(34 * S)) / 5));
  if (!list.length) {
    T(t('hall_empty'), mx + mw / 2, startY + rh * 2, Math.round(9.5 * S), K.muted, 400, 'center', false);
    return;
  }
  const fz = Math.round(9.4 * S);
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    const ry = startY + i * rh;
    const isCur = RUN && RUN.lastEntry === e;
    if (isCur) {
      bctx.fillStyle = 'rgba(255,216,74,0.16)';
      rr(mx + 6, ry, mw - 12, rh - 2, 3);
      bctx.fill();
    }
    const ty = ry + Math.round(rh * 0.66);
    const rankCol = i === 0 ? '#FFD84A' : (i === 1 ? '#D8E2EE' : (i === 2 ? '#DF9252' : K.muted));
    T((i + 1) + '. ' + (e.name || 'ASH'), mx + 12, ty, fz, isCur ? '#FFF8DF' : rankCol, 700, 'left', false);
    bctx.save();
    if ('fontVariantNumeric' in bctx) bctx.fontVariantNumeric = 'tabular-nums';
    T((e.score || 0).toLocaleString(), mx + mw * 0.56, ty, fz, '#FFE57F', 700, 'right', false);
    bctx.restore();
    T(e.depth || ('C' + (e.cycle || 1)), mx + mw - 12, ty, fz, e.cleared ? '#7FE8FF' : K.muted, 600, 'right', false);
  }
}

function drawRunScoreCard(mx, y, mw, h, isVictory, S) {
  const cg = bctx.createLinearGradient(mx, y, mx + mw, y + h);
  cg.addColorStop(0, isVictory ? 'rgba(54,40,22,0.92)' : 'rgba(38,20,28,0.92)');
  cg.addColorStop(1, 'rgba(14,11,20,0.94)');
  bctx.fillStyle = cg;
  rr(mx, y, mw, h, 8);
  bctx.fill();
  bctx.strokeStyle = isVictory ? 'rgba(255,216,74,0.72)' : 'rgba(213,54,75,0.65)';
  bctx.lineWidth = 1.2;
  bctx.stroke();

  const scoreVal = RUN ? (RUN.score || 0) : (SV.bestScore || 0);
  const depthStr = RUN ? getDepthLabel(RUN) : 'S1-1';
  const skObj = typeof KNIGHT_SKINS !== 'undefined' ? KNIGHT_SKINS.find(s => s.id === (SV.skin || 'ashen_knight')) : null;
  const skinLabel = skObj ? (CURRENT_LANG === 'pt' ? skObj.namePt : skObj.nameEn) : 'Ashen Knight';
  const initials = SV.initials || 'ASH';

  T(t('scorecard_lbl') + ' · ' + initials, mx + 12, y + Math.round(16 * S), Math.round(9.4 * S), isVictory ? K.gold : '#FF8A8A', 700, 'left', true);
  T(depthStr, mx + mw - 12, y + Math.round(16 * S), Math.round(9.8 * S), '#7FE8FF', 700, 'right', false);

  bctx.save();
  if ('fontVariantNumeric' in bctx) bctx.fontVariantNumeric = 'tabular-nums';
  T(scoreVal.toLocaleString() + ' pts', mx + 12, y + Math.round(35 * S), Math.round((mw < 380 ? 14 : 16.5) * S), '#FFE57F', 800, 'left', true);
  bctx.restore();

  if (typeof RIVAL !== 'undefined' && RIVAL) {
    const beaten = scoreVal > RIVAL.score;
    const rTxt = beaten ? t('rival_beaten') : t('rival_hud', { score: RIVAL.score.toLocaleString() });
    T(rTxt, mx + mw - 12, y + Math.round(34 * S), Math.round(9.4 * S), beaten ? '#96F2A6' : '#FFB060', 700, 'right', false);
  } else {
    T(t('scorecard_skin', { skin: skinLabel }), mx + mw - 12, y + Math.round(34 * S), Math.round(9.2 * S), K.ink, 600, 'right', false);
  }

  const statStr = isVictory && RUN
    ? t('victory_stats', { turns: RUN.totalTurns, parries: RUN.perfectParries, souls: RUN.totalSouls }) + ' · Shards +' + (lastRunShards || RUN.runShards || 0)
    : t('dead_stats', { felled: felledN, lost: lostN }) + ' · Shards +' + (lastRunShards || 0);
  T(statStr, mx + mw / 2, y + h - Math.round(7 * S), Math.round(9.0 * S), K.muted, 500, 'center', false);
}

function drawDeadModal() {
  const S = L.S || 1;
  bctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.88, deadT * 0.9) + ')';
  bctx.fillRect(0, 0, W, H);
  bctx.globalAlpha = Math.min(1, deadT * 1.2);

  const mw = Math.min(Math.round(520 * S), W - 20);
  const mh = Math.min(H - 14, Math.max(368, Math.round(456 * S)));
  const mx = Math.round((W - mw) / 2);
  const my = Math.round((H - mh) / 2);

  bctx.fillStyle = 'rgba(20,16,26,0.95)';
  rr(mx, my, mw, mh, 10); bctx.fill();
  bctx.strokeStyle = K.bad; bctx.lineWidth = 1.4; bctx.stroke();

  T(t('dead_title'), W / 2, my + Math.round(25 * S), Math.round((mw < 380 ? 13.5 : 17.5) * S), K.bad, 700, 'center', true, 1.4);

  const cardY = my + Math.round(35 * S);
  const cardH = Math.round(56 * S);
  drawRunScoreCard(mx + 14, cardY, mw - 28, cardH, false, S);

  const bh = Math.round(28 * S);
  const row2Y = my + mh - bh - Math.round(10 * S);
  const row1Y = row2Y - bh - Math.round(7 * S);
  const previewY = cardY + cardH + Math.round(8 * S);
  const previewH = Math.max(88, row1Y - previewY - Math.round(8 * S));
  drawCompactHallPreview(mx + 14, previewY, mw - 28, previewH, S);

  if (deadT > 0.6) {
    const hw = Math.floor((mw - 38) / 2);
    const copyLbl = (typeof copiedChallengeT === 'number' && copiedChallengeT > 0) ? t('copied_ok') : t('copy_challenge');
    btn(copyLbl, mx + 14, row1Y, hw, bh, copyChallengeText, Math.round(10.2 * S), {
      accent: (typeof copiedChallengeT === 'number' && copiedChallengeT > 0) ? '#96F2A6' : '#7FE8FF'
    });
    btn(t('menu_hall'), mx + 24 + hw, row1Y, hw, bh, () => { prevState = 'dead'; state = 'leaderboard'; }, Math.round(10.2 * S));
    btn(t('menu_new_run'), mx + 14, row2Y, hw, bh, () => { state = 'chars'; }, Math.round(10.8 * S), { serif: true });
    btn(t('main_menu'), mx + 24 + hw, row2Y, hw, bh, () => { state = 'menu'; }, Math.round(10.8 * S));
  }
  bctx.globalAlpha = 1;
}

function drawVictoryModal() {
  const S = L.S || 1;
  bctx.fillStyle = 'rgba(8,6,12,0.88)';
  bctx.fillRect(0, 0, W, H);

  const mw = Math.min(Math.round(540 * S), W - 20);
  const mh = Math.min(H - 14, Math.max(380, Math.round(470 * S)));
  const mx = Math.round((W - mw) / 2);
  const my = Math.round((H - mh) / 2);

  bctx.fillStyle = 'rgba(20,16,26,0.96)';
  rr(mx, my, mw, mh, 10); bctx.fill();
  bctx.strokeStyle = K.gold; bctx.lineWidth = 1.5; bctx.stroke();

  T(t('victory_title'), W / 2, my + Math.round(27 * S), Math.round((mw < 380 ? 15 : 19.5) * S), K.gold, 800, 'center', true, 2.0);
  T(t('victory_sub'), W / 2, my + Math.round(44 * S), Math.round(10.2 * S), K.ink, 500, 'center', false);

  const cardY = my + Math.round(53 * S);
  const cardH = Math.round(56 * S);
  drawRunScoreCard(mx + 14, cardY, mw - 28, cardH, true, S);

  const bh = Math.round(28 * S);
  const row2Y = my + mh - bh - Math.round(10 * S);
  const row1Y = row2Y - bh - Math.round(7 * S);
  const previewY = cardY + cardH + Math.round(8 * S);
  const previewH = Math.max(88, row1Y - previewY - Math.round(8 * S));
  drawCompactHallPreview(mx + 14, previewY, mw - 28, previewH, S);

  const hw = Math.floor((mw - 38) / 2);
  const copyLbl = (typeof copiedChallengeT === 'number' && copiedChallengeT > 0) ? t('copied_ok') : t('copy_challenge');
  btn(copyLbl, mx + 14, row1Y, hw, bh, copyChallengeText, Math.round(10.2 * S), {
    accent: (typeof copiedChallengeT === 'number' && copiedChallengeT > 0) ? '#96F2A6' : '#7FE8FF'
  });
  btn(t('menu_hall'), mx + 24 + hw, row1Y, hw, bh, () => { prevState = 'victory'; state = 'leaderboard'; }, Math.round(10.2 * S));
  btn(t('back_main_menu'), mx + 14, row2Y, mw - 28, bh, () => { state = 'menu'; }, Math.round(10.8 * S), { serif: true });
}

function draw() {
  if (!K.gold) refreshThemeTokens();
  btns.length = 0;

  if (state === 'splash') splashScreen();
  else if (state === 'menu') menuScreen();
  else if (state === 'lore') loreScreen();
  else if (state === 'chars') charsScreen();
  else if (state === 'sanctuary') sanctuaryScreen();
  else if (state === 'leaderboard') leaderboardScreen();
  else if (state === 'actChoice') actChoiceScreen();
  else if (state === 'grimoire') grimoireScreen();
  else if (state === 'settings') settingsScreen();
  else if (state === 'bonfire') bonfireScreen();
  else if (state === 'levelup') levelUpScreen();
  else if (state === 'armory') armoryScreen();
  else gameScreen();

  if (GFX.showFps && typeof currentFps === 'number') {
    const S = L.S || 1;
    const fz = Math.round(10.5 * S);
    bctx.save();
    bctx.font = '700 ' + fz + 'px ' + SANS;
    if ('fontVariantNumeric' in bctx) bctx.fontVariantNumeric = 'tabular-nums';
    bctx.textAlign = 'right';
    const txt = currentFps + ' FPS';
    const fx = W - 12;
    const fy = Math.round(16 * S);
    bctx.fillStyle = 'rgba(0,0,0,0.78)';
    bctx.fillText(txt, fx + 1, fy + 1);
    bctx.fillStyle = currentFps >= 55 ? '#96F2A6' : (currentFps >= 28 ? '#FFD84A' : '#FF5A6A');
    bctx.fillText(txt, fx, fy);
    bctx.restore();
  }
}
