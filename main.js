/* main.js - Eighth Ember (Act I): 65 HP rebalance, 115ms Clair Obscur parry, 0.22s ping cue, Stage 2+ Gloom pressure & combat log. */

const META_KEY = 'ee_meta_v1';
const RUN_KEY = 'ee_run_v1';
const TUT_KEY = 'eighth_ember_tut_done_v1';

// ---------- Meta Progression (Banked Souls, Ember Shards, Sanctuary, Skins, Gear, Records) ----------
let SV = {
  c: 0,
  lv: 1,
  al: { vit: 0, ph: 0, fi: 0, wa: 0 },
  lvlStats: { vigor: 0, strength: 0, focus: 0 },
  own: ['w0', 'a0', 't0'],
  eq: ['w0', 'a0', 't0'],
  best: 0,
  shards: 0,
  sanc: { vitality_echo: 0, kindled_flask: 0, soul_magnet: 0, reforged_edge: 0 },
  sancOn: { vitality_echo: true, kindled_flask: true, soul_magnet: true, reforged_edge: true },
  skins: ['ashen_knight'],
  skin: 'ashen_knight',
  actCleared: false,
  endlessUnlocked: false,
  bestScore: 0,
  initials: 'ASH',
  leaderboard: [],
  tutDone: false
};
try {
  const j = JSON.parse(localStorage.getItem(META_KEY));
  if (j && typeof j === 'object') SV = Object.assign(SV, j);
} catch (e) {}
try {
  if (localStorage.getItem(TUT_KEY) === '1') SV.tutDone = true;
} catch (e) {}
if (!SV.lvlStats || typeof SV.lvlStats !== 'object') SV.lvlStats = { vigor: 0, strength: 0, focus: 0 };
if (!SV.sanc || typeof SV.sanc !== 'object') SV.sanc = { vitality_echo: 0, kindled_flask: 0, soul_magnet: 0, reforged_edge: 0 };
if (!SV.sancOn || typeof SV.sancOn !== 'object') SV.sancOn = { vitality_echo: true, kindled_flask: true, soul_magnet: true, reforged_edge: true };
if (!Array.isArray(SV.skins)) SV.skins = ['ashen_knight'];
if (!SV.skins.includes('ashen_knight')) SV.skins.unshift('ashen_knight');
if (SV.actCleared && !SV.skins.includes('lord_of_cinder')) SV.skins.push('lord_of_cinder');
if (SV.actCleared) SV.endlessUnlocked = true;
if (!SV.skin || !SV.skins.includes(SV.skin)) SV.skin = 'ashen_knight';
if (typeof SV.shards !== 'number' || !Number.isFinite(SV.shards)) SV.shards = 0;
if (typeof SV.bestScore !== 'number' || !Number.isFinite(SV.bestScore)) SV.bestScore = 0;
if (typeof SV.initials !== 'string' || !/^[A-Z0-9]{3}$/.test(SV.initials)) SV.initials = 'ASH';
if (!Array.isArray(SV.leaderboard)) SV.leaderboard = [];
SV.leaderboard = SV.leaderboard.slice(0, 10);

const saveMeta = () => { try { localStorage.setItem(META_KEY, JSON.stringify(SV)); } catch (e) {} };

function getSanctuaryRank(id) {
  return (SV.sanc && SV.sanc[id]) || 0;
}

function isSanctuaryActive(id) {
  return !SV.sancOn || SV.sancOn[id] !== false;
}

function getSanctuaryCost(id) {
  const u = typeof SANCTUARY_UPGRADES !== 'undefined' ? SANCTUARY_UPGRADES.find(x => x.id === id) : null;
  if (!u) return null;
  const rank = getSanctuaryRank(id);
  return rank < u.maxRank ? u.costs[rank] : null;
}

function getSanctuaryBonuses() {
  const activeRank = id => (isSanctuaryActive(id) ? getSanctuaryRank(id) : 0);
  return {
    hpBonus: activeRank('vitality_echo') * 5,
    flaskBonus: activeRank('kindled_flask') * 0.10,
    soulsBonus: activeRank('soul_magnet') * 0.15,
    atkBonus: activeRank('reforged_edge') * 0.05
  };
}

function buySanctuaryUpgrade(id) {
  const cost = getSanctuaryCost(id);
  if (cost == null || SV.shards < cost) return false;
  SV.shards -= cost;
  SV.sanc[id] = getSanctuaryRank(id) + 1;
  SV.sancOn[id] = true;
  st = stats();
  saveMeta();
  SFX.buy();
  vib(20);
  return true;
}

function toggleSanctuaryUpgrade(id) {
  if (getSanctuaryRank(id) <= 0) return false;
  SV.sancOn[id] = !isSanctuaryActive(id);
  st = stats();
  saveMeta();
  SFX.rot();
  return true;
}

function isSkinUnlocked(skinId) {
  if (skinId === 'ashen_knight') return true;
  if (skinId === 'lord_of_cinder' && SV.actCleared) return true;
  return !!(SV.skins && SV.skins.includes(skinId));
}

function buyOrEquipSkin(skinId) {
  const sk = typeof KNIGHT_SKINS !== 'undefined' ? KNIGHT_SKINS.find(s => s.id === skinId) : null;
  if (!sk) return false;
  if (isSkinUnlocked(skinId)) {
    SV.skin = skinId;
    saveMeta();
    SFX.rot();
    return true;
  }
  if (sk.unlockOnVictory) return false;
  if (SV.shards < sk.cost) return false;
  SV.shards -= sk.cost;
  if (!SV.skins.includes(skinId)) SV.skins.push(skinId);
  SV.skin = skinId;
  saveMeta();
  SFX.buy();
  vib(25);
  return true;
}

function awardShards(amount) {
  const amt = Math.max(0, Math.round(amount));
  if (!amt) return 0;
  SV.shards = (SV.shards || 0) + amt;
  if (RUN) RUN.runShards = (RUN.runShards || 0) + amt;
  saveMeta();
  return amt;
}

function getLevelUpCost(lv) {
  const cur = lv == null ? (SV.lv || 1) : lv;
  return CONFIG.lvBase + (Math.max(1, cur) - 1) * CONFIG.lvStep;
}

function getMaxWard() {
  const focus = (SV.lvlStats && SV.lvlStats.focus) || 0;
  let eqMaxW = 0;
  if (SV && Array.isArray(SV.eq)) {
    SV.eq.forEach(id => {
      const it = IT[id];
      if (it && it.m && it.m.maxWard) eqMaxW += it.m.maxWard;
    });
  }
  return Math.min(7, CONFIG.maxWard + focus + eqMaxW);
}

function canLevelUp() {
  return SV.c >= getLevelUpCost(SV.lv);
}

function stats() {
  const a = SV.al;
  const ls = SV.lvlStats || { vigor: 0, strength: 0, focus: 0 };
  const sancB = getSanctuaryBonuses();
  const st = {
    atk: 1 + (ls.strength || 0) * 0.12 + sancB.atkBonus,
    hp: CONFIG.baseHP + a.vit * CONFIG.hpPerVit + (ls.vigor || 0) * 10 + sancB.hpBonus,
    ph: 1 + 0.1 * a.ph,
    fi: 1 + 0.1 * a.fi,
    wa: 1 + 0.1 * a.wa,
    winSec: 0,
    tm: 0,
    cin: 1 + sancB.soulsBonus,
    rip: 0,
    ws: CONFIG.startWard,
    maxWard: 0,
    heal: 0,
    parryHeal: 0,
    parryHealExact: 0,
    fireAlwaysBurn: 0,
    dmgTakenMult: 0,
    flaskMult: 1 + sancB.flaskBonus,
    sets: []
  };
  const cnt = {};
  SV.eq.forEach(id => {
    const it = IT[id];
    if (!it) return;
    for (const k in it.m) st[k] = (st[k] || 0) + it.m[k];
    if (it.set) cnt[it.set] = (cnt[it.set] || 0) + 1;
  });
  for (const s in cnt) {
    for (let n = 2; n <= cnt[s]; n++) {
      const b = SETB[s][n - 2];
      for (const k in b) st[k] = (st[k] || 0) + b[k];
      st.sets.push(s + ' (' + n + ')');
    }
  }
  st.el = [0, st.ph, st.fi, st.wa];
  return st;
}

function equipItem(slotTab, itemId) {
  const it = IT[itemId];
  if (!it || it.s !== slotTab || !SV.own.includes(itemId)) return false;
  if (SV.eq[slotTab] === itemId) return false;
  SV.eq[slotTab] = itemId;
  const oldMax = maxHP;
  st = stats();
  const ch = CHARACTERS.find(c => c.id === (RUN ? RUN.charId : 'ashen_knight')) || CHARACTERS[0];
  maxHP = Math.max(35, st.hp + (ch.stats.hpBonus || 0));
  if (maxHP > oldMax) hp = Math.min(maxHP, hp + (maxHP - oldMax));
  else hp = Math.min(maxHP, hp);

  const mw = getMaxWard();
  ward = Math.min(mw, ward);
  if (RUN && !RUN.wardSwapGranted && st.ws > 0 && ward < st.ws) {
    ward = Math.min(mw, st.ws + (ch.stats.startWard || 0));
    RUN.wardSwapGranted = true;
  }
  saveCurrentRun();
  saveMeta();
  SFX.rot();
  return true;
}

// ---------- Game & Run State ----------
let G = Array.from({ length: 8 }, () => Array(8).fill(0));
let gloomHP = Array.from({ length: 8 }, () => Array(8).fill(0));
let inkTurns = Array.from({ length: 8 }, () => Array(8).fill(0));
let fireEdges = Array.from({ length: 8 }, () => Array(8).fill(0));
let hand = [null, null, null];
let state = 'splash';
let prevState = 'menu';
let splashT = 0;
let splashChordPlayed = false;

let RUN = null;
let tab = 0, drag = null, combo = 0, ward = 0, hp = CONFIG.baseHP, maxHP = CONFIG.baseHP, flask = 2, flaskMax = 2;
let st = stats(), runC = 0, lostN = 0, felledN = 0, lastRunShards = 0, foe = null, strike = null;
let busyT = 0, busyFn = null, deadT = 0, selSlot = 0, hoverSlot = -1;
let parryCD = 0, hitstopT = 0, camZoom = 1;
let combatLog = [];
let cutIn = null;
let tut = { active: false, step: 0, waitStrike: false, rotatedOnce: false, placedOnce: false };
let soulVfx = [], knightRimFlash = 0, soulSfxCD = 0, copiedChallengeT = 0, pendingEndless = false;
let RIVAL = null;

function parseRivalChallenge(searchStr) {
  try {
    const rawSearch = searchStr != null ? searchStr : (typeof window !== 'undefined' && window.location ? window.location.search : '');
    if (!rawSearch || !rawSearch.includes('challenge=')) return null;
    const params = new URLSearchParams(rawSearch);
    const val = params.get('challenge');
    if (!val) return null;
    const parts = val.split('~');
    const score = parseInt(parts[0], 10);
    if (!Number.isFinite(score) || score <= 0) return null;
    const name = (parts[1] || 'ASH').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 3) || 'ASH';
    const depth = (parts[2] || 'Act I').slice(0, 18);
    const skin = (parts[3] || 'ashen_knight').slice(0, 28);
    return { score, name, depth, skin, beaten: false };
  } catch (e) {
    return null;
  }
}
RIVAL = parseRivalChallenge();

const PDUR = { atk: 0.36, par: 0.42, hurt: 0.48 };
const setAnim = a => { pAnim = a; pT = 0; };
const gainSouls = n => {
  const amt = Math.max(0, Math.round(n * (RUN ? RUN.soulsMult : 1)));
  runC += amt;
  SV.c = (SV.c || 0) + amt;
  if (RUN) RUN.totalSouls += amt;
};

function addScore(basePts) {
  if (!RUN) return 0;
  const cyc = RUN.cycle || 1;
  const mult = 1 + (cyc - 1) * 0.5;
  const pts = Math.max(0, Math.round(basePts * mult));
  RUN.score = (RUN.score || 0) + pts;
  if (RUN.score > (SV.bestScore || 0)) SV.bestScore = RUN.score;
  if (RIVAL && !RIVAL.beaten && RUN.score > RIVAL.score) {
    RIVAL.beaten = true;
    SFX.pure();
    if (typeof L !== 'undefined' && L.playerX) {
      say(t('rival_beaten'), L.playerX, L.playerY - 40, '#FFE57F', 12, 1.5);
    }
    addCombatLog(t('rival_beaten') + ' (' + RIVAL.name + ' · ' + RIVAL.score.toLocaleString() + ')', '#FFE57F');
  }
  return pts;
}

function cycleInitialChar(idx, delta) {
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const cur = (SV.initials && SV.initials.length === 3) ? SV.initials : 'ASH';
  const chars = cur.split('');
  const i = Math.max(0, Math.min(2, idx | 0));
  const pos = alpha.indexOf(chars[i]);
  const next = alpha[((pos < 0 ? 0 : pos) + (delta || 1) + alpha.length) % alpha.length];
  chars[i] = next;
  SV.initials = chars.join('');
  if (RUN && RUN.lastEntry) RUN.lastEntry.name = SV.initials;
  saveMeta();
  SFX.rot();
}

function getDepthLabel(runObj) {
  if (!runObj) return 'S1-1';
  const cyc = runObj.cycle || 1;
  const stg = (runObj.stageIdx || 0) + 1;
  const fgt = (runObj.fightIdx || 0) + 1;
  if (runObj.clearedAct1 && cyc === 1 && !runObj.endless) return 'Act I Clear';
  return 'C' + cyc + ' · S' + stg + '-' + fgt;
}

function recordRunLeaderboard(clearedAct1) {
  if (!RUN || RUN.scoreRecorded) return null;
  RUN.scoreRecorded = true;
  if (clearedAct1) RUN.clearedAct1 = true;
  const depth = (clearedAct1 && (RUN.cycle || 1) === 1 && !RUN.endless)
    ? 'Act I Clear'
    : getDepthLabel(RUN);
  const entry = {
    score: RUN.score || 0,
    name: SV.initials || 'ASH',
    cycle: RUN.cycle || 1,
    stage: (RUN.stageIdx || 0) + 1,
    fight: (RUN.fightIdx || 0) + 1,
    depth,
    cleared: !!clearedAct1,
    skin: SV.skin || 'ashen_knight',
    date: new Date().toISOString().slice(0, 10)
  };
  SV.leaderboard.push(entry);
  SV.leaderboard.sort((a, b) => (b.score - a.score) || ((b.cycle || 1) - (a.cycle || 1)));
  if (SV.leaderboard.length > 10) SV.leaderboard.length = 10;
  RUN.lastEntry = entry;
  if (entry.score > (SV.bestScore || 0)) SV.bestScore = entry.score;
  saveMeta();
  return entry;
}

function buildChallengeUrl() {
  const score = RUN ? (RUN.score || 0) : (SV.bestScore || 0);
  const name = (SV.initials || 'ASH').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 3) || 'ASH';
  const depth = RUN ? getDepthLabel(RUN) : 'Act I';
  const skin = SV.skin || 'ashen_knight';
  const token = [score, name, depth, skin].join('~');
  let base = 'https://eighth-ember.app/';
  try {
    if (typeof window !== 'undefined' && window.location) {
      let origin = window.location.origin || '';
      let path = window.location.pathname || '/';
      try {
        if (window.top && window.top.location && window.top.location.origin) {
          origin = window.top.location.origin;
          path = window.top.location.pathname || '/';
        }
      } catch (e) {
        if (path.endsWith('/game/index.html')) path = path.slice(0, -'/game/index.html'.length) || '/';
      }
      if (path.endsWith('/game/index.html')) path = path.slice(0, -'/game/index.html'.length) + '/';
      if (origin && origin !== 'null') base = origin + path;
    }
  } catch (e) {}
  return base + '?challenge=' + encodeURIComponent(token);
}

function copyChallengeText() {
  const score = RUN ? (RUN.score || 0) : (SV.bestScore || 0);
  const name = SV.initials || 'ASH';
  const depth = RUN ? getDepthLabel(RUN) : 'Act I';
  const skObj = typeof KNIGHT_SKINS !== 'undefined' ? KNIGHT_SKINS.find(s => s.id === (SV.skin || 'ashen_knight')) : null;
  const skinLabel = skObj ? (CURRENT_LANG === 'pt' ? skObj.namePt : skObj.nameEn) : 'Ashen Knight';
  const url = buildChallengeUrl();
  const msg = t('challenge_msg', { name, score: score.toLocaleString(), depth, skin: skinLabel, url });
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(msg).catch(() => {});
    } else if (typeof document !== 'undefined' && document.body) {
      const ta = document.createElement('textarea');
      ta.value = msg;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
    }
  } catch (e) {}
  copiedChallengeT = 2.2;
  SFX.buy();
  return msg;
}

function spawnSoulConsumption(sx, sy, count) {
  const n = Math.max(15, Math.min(25, count || 18));
  const ox = sx != null ? sx : (L.foeX || W * 0.5);
  const oy = sy != null ? sy : (L.foeY || 80);
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * 6.2832 + (Math.random() - 0.5) * 0.45;
    const expDist = 18 + Math.random() * 38;
    const isSpec = i % 2 === 0;
    const col = isSpec
      ? (Math.random() < 0.55 ? '#5CD6FF' : '#8AB4F8')
      : (Math.random() < 0.55 ? '#FFD84A' : '#FF9A3A');
    const targetHud = i % 4 === 3;
    const tx = targetHud ? (L.soulsHudX || (L.playerX + 75)) : (L.playerX || W * 0.35);
    const ty = targetHud ? (L.soulsHudY || (L.playerY - 12)) : ((L.playerY || H - 70) - 8 * (L.S || 1));
    const ex = ox + Math.cos(ang) * expDist;
    const ey = oy + Math.sin(ang) * expDist;
    const mx = (ex + tx) * 0.5;
    const my = (ey + ty) * 0.5;
    const dx = tx - ex, dy = ty - ey;
    const side = (i % 2 === 0 ? 1 : -1) * (0.28 + Math.random() * 0.34);
    soulVfx.push({
      idx: i,
      sx: ox, sy: oy,
      ex, ey,
      cx: mx - dy * side,
      cy: my + dx * side * 0.45,
      x: ox, y: oy,
      col,
      size: 2.4 + Math.random() * 2.2,
      expandDur: 0.16 + Math.random() * 0.14,
      flyDur: 0.44 + Math.random() * 0.26,
      t: 0,
      targetHud,
      trail: [],
      arrived: false
    });
  }
}

function addCombatLog(text, col) {
  combatLog.unshift({ text: String(text), col: col || K.ink });
  if (combatLog.length > 7) combatLog.length = 7;
}

function triggerCutIn(kind, title, sub, col) {
  cutIn = { kind, title, sub, col: col || '#FFD84A', t: 0, dur: 0.68 };
}

function isTutorialDone() {
  return !!SV.tutDone;
}

function startTutorial() {
  tut = { active: true, step: 1, waitStrike: false, rotatedOnce: false, placedOnce: false };
}

function completeTutorial() {
  tut.active = false;
  tut.step = 0;
  tut.waitStrike = false;
  SV.tutDone = true;
  try { localStorage.setItem(TUT_KEY, '1'); } catch (e) {}
  saveMeta();
}

function skipTutorial() {
  completeTutorial();
}

function advanceTutorialStep() {
  if (!tut.active) return;
  if (tut.step === 1) {
    tut.step = 2;
  } else if (tut.step === 2) {
    tut.step = 3;
  } else if (tut.step === 3) {
    tut.step = 0;
    tut.waitStrike = true;
  } else if (tut.step === 4) {
    completeTutorial();
  }
}

// Called automatically by audio.js on first user unlock
function onAudioUnlocked() {
  if (state === 'splash' && !splashChordPlayed) {
    splashChordPlayed = true;
    SFX.openingChord();
  }
}

// ---------- Save / Load Active Run ----------
function hasSavedRun() {
  try {
    return !!localStorage.getItem(RUN_KEY);
  } catch (e) {
    return false;
  }
}

function saveCurrentRun() {
  if (!RUN || !foe) return;
  try {
    const payload = {
      RUN,
      cSnapshot: SV.c,
      lvSnapshot: SV.lv,
      lvlStatsSnapshot: { ...(SV.lvlStats || { vigor: 0, strength: 0, focus: 0 }) },
      alSnapshot: { ...(SV.al || { vit: 0, ph: 0, fi: 0, wa: 0 }) },
      ownSnapshot: SV.own.slice(),
      eqSnapshot: SV.eq.slice(),
      G,
      gloomHP,
      inkTurns,
      fireEdges,
      hand,
      hp,
      maxHP,
      ward,
      flask,
      flaskMax,
      combo,
      runC,
      felledN,
      combatLog,
      foeHp: foe.hp,
      foeBurn: foe.burn || 0,
      foeStagger: !!foe.stagger,
      foePhase2: !!foe.phase2,
      foeWeak: foe.w,
      foeResist: foe.r
    };
    localStorage.setItem(RUN_KEY, JSON.stringify(payload));
  } catch (e) {}
}

function clearSavedRun() {
  try { localStorage.removeItem(RUN_KEY); } catch (e) {}
}

function saveAndExitToMenu() {
  saveCurrentRun();
  saveMeta();
  strike = null;
  drag = null;
  busyFn = null;
  cutIn = null;
  soulVfx = [];
  camZoom = 1;
  state = 'menu';
}

function continueSavedRun() {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);
    RUN = d.RUN;
    if (typeof RUN.cycle !== 'number') RUN.cycle = 1;
    if (typeof RUN.score !== 'number') RUN.score = 0;
    if (typeof RUN.parryStreak !== 'number') RUN.parryStreak = 0;
    if (typeof RUN.killCounter !== 'number') RUN.killCounter = 0;
    if (typeof d.cSnapshot === 'number') SV.c = d.cSnapshot;
    if (typeof d.lvSnapshot === 'number') SV.lv = d.lvSnapshot;
    if (d.lvlStatsSnapshot && typeof d.lvlStatsSnapshot === 'object') SV.lvlStats = d.lvlStatsSnapshot;
    if (d.alSnapshot && typeof d.alSnapshot === 'object') SV.al = d.alSnapshot;
    if (Array.isArray(d.ownSnapshot)) SV.own = d.ownSnapshot.slice();
    if (Array.isArray(d.eqSnapshot) && d.eqSnapshot.length === 3) {
      SV.eq = d.eqSnapshot.slice();
    }
    G = d.G;
    gloomHP = d.gloomHP || Array.from({ length: 8 }, () => Array(8).fill(0));
    inkTurns = d.inkTurns || Array.from({ length: 8 }, () => Array(8).fill(0));
    fireEdges = d.fireEdges || Array.from({ length: 8 }, () => Array(8).fill(0));
    hand = d.hand;
    st = stats();
    hp = d.hp;
    maxHP = d.maxHP;
    ward = Math.min(getMaxWard(), d.ward);
    flask = d.flask;
    flaskMax = d.flaskMax;
    combo = d.combo || 0;
    runC = d.runC || 0;
    felledN = d.felledN || 0;
    combatLog = Array.isArray(d.combatLog) ? d.combatLog : [];

    spawnFoe(true, d.foeHp, d.foeBurn, d.foeStagger, d.foePhase2, d.foeWeak, d.foeResist);
    const stageObj = STAGES[RUN.stageIdx];
    zoneSet(stageObj.zoneIndex, true);
    setZone(stageObj.zoneIndex);
    parts = []; floats = []; fx = []; soulVfx = []; knightRimFlash = 0; strike = null; drag = null; busyFn = null; cutIn = null; camZoom = 1;
    tut = { active: false, step: 0, waitStrike: false, rotatedOnce: false, placedOnce: false };
    setAnim('idle');
    state = 'play';
  } catch (e) {
    clearSavedRun();
    state = 'chars';
  }
}

// ---------- Relic Helpers ----------
function hasRelic(id) {
  return !!(RUN && RUN.relics && RUN.relics.includes(id));
}

function getSpellCooldown() {
  const focus = (SV.lvlStats && SV.lvlStats.focus) || 0;
  return Math.max(3, SPELLS[0].cooldownLines - focus);
}

function gainWard(amount) {
  if (!amount || amount <= 0) return 0;
  const w0 = ward;
  ward = Math.min(getMaxWard(), ward + amount);
  const gained = ward - w0;
  if (gained > 0) {
    SFX.wardGain();
    say('+' + gained + ' ' + t('hud_ward').toUpperCase(), L.playerX, L.playerY - 36, K.shade, 10.5, 1.25);
    wave(L.playerX, L.playerY - 6, '#3AC8FF');
  }
  return gained;
}

function openLevelUp() {
  if (state !== 'bonfire' && state !== 'actChoice') return;
  drag = null;
  prevState = state;
  state = 'levelup';
}

function upgradeStat(key) {
  if (state !== 'levelup' || (prevState !== 'bonfire' && prevState !== 'actChoice')) return false;
  if (!SV.lvlStats) SV.lvlStats = { vigor: 0, strength: 0, focus: 0 };
  const cost = getLevelUpCost(SV.lv);
  if (SV.c < cost) return false;
  if (key !== 'vigor' && key !== 'strength' && key !== 'focus') return false;

  SV.c -= cost;
  SV.lv++;
  SV.lvlStats[key] = (SV.lvlStats[key] || 0) + 1;
  st = stats();

  if (RUN) {
    if (key === 'vigor') {
      maxHP += 10;
      hp = Math.min(maxHP, hp + 10);
    } else if (key === 'focus') {
      ward = Math.min(getMaxWard(), ward + 1);
    }
    const labelKey = 'lvl_' + key;
    addCombatLog(t('log_level_up', { lv: SV.lv, stat: t(labelKey) }), K.gold);
    saveCurrentRun();
  }
  saveMeta();
  SFX.pure();
  vib(25);
  return true;
}

// ---------- Pieces & Board Logic ----------
function rot(s) {
  return { c: s.c.map(([x, y]) => [s.h - 1 - y, x]), w: s.h, h: s.w };
}
const rots = s => {
  const a = [s];
  for (let i = 0; i < 3; i++) a.push(rot(a[i]));
  return a;
};
function newHand(forcedElem) {
  hand = [0, 1, 2].map(() => ({
    s: SH[(Math.random() * SH.length) | 0],
    p: forcedElem || (1 + ((Math.random() * 3) | 0)),
    rotated: false
  }));
  if (RUN) RUN.clearedThisTurn = false;
}
function rotatePiece(i) {
  if (i >= 0 && hand[i]) {
    hand[i].s = rot(hand[i].s);
    SFX.rot();
  }
}
const fits = (s, gx, gy) => s.c.every(([x, y]) => {
  const a = gx + x, b = gy + y;
  return a >= 0 && b >= 0 && a < 8 && b < 8 && G[b][a] === 0;
});
function anyFit1(s) {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (fits(s, x, y)) return true;
  return false;
}
const anyFit = s => rots(s).some(anyFit1);
const canAny = () => hand.some(h => h && anyFit(h.s));

function lineInfo(g) {
  const out = [];
  const fireMin = CONFIG.majority;
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 8; i++) {
      let ok = true;
      const c = [0, 0, 0, 0];
      for (let k = 0; k < 8; k++) {
        const v = r ? g[i][k] : g[k][i];
        if (!(v >= 1 && v <= 3)) { ok = false; break; }
        c[v]++;
      }
      if (!ok) continue;
      let e = 0, m = 0, tie = false;
      for (let j = 1; j <= 3; j++) {
        if (c[j] > m) { m = c[j]; e = j; tie = false; }
        else if (c[j] === m && m > 0) tie = true;
      }
      const pure = m === 8;
      const req = e === 2 ? fireMin : CONFIG.majority;
      const maj = pure || (!tie && m >= req);
      out.push({ r, i, e: maj ? e : 0, pure, c });
    }
  }
  return out;
}

const linkedCell = (g, x, y) => {
  const v = g[y][x];
  return v >= 1 && v <= 3 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
    const a = x + dx, b = y + dy;
    return a >= 0 && b >= 0 && a < 8 && b < 8 && g[b][a] === v;
  });
};
const cellC = (x, y) => [L.gx + (x + 0.5) * L.cs, L.gy + (y + 0.5) * L.cs];

// ---------- Flow: Lore -> Chars -> New Run -> Finite 3 Stages / Endless Abyss ----------
function startLoreFlow(endlessMode) {
  audio();
  pendingEndless = !!endlessMode;
  state = endlessMode ? 'chars' : 'lore';
}

function beginNewRun(charId, forceTutorial, endlessMode) {
  audio();
  clearSavedRun();
  const ch = CHARACTERS.find(c => c.id === charId) || CHARACTERS[0];
  const isEndless = !!(endlessMode || pendingEndless);
  pendingEndless = false;

  // True Roguelike Reset: Level, Run Souls, Stats & Run Gear always start fresh at Lv 1
  SV.lv = 1;
  SV.c = 0;
  SV.lvlStats = { vigor: 0, strength: 0, focus: 0 };
  SV.al = { vit: 0, ph: 0, fi: 0, wa: 0 };
  SV.own = ['w0', 'a0', 't0', 't1', 't2', 't3'];
  SV.eq = ['w0', 'a0', 't0'];

  RUN = {
    charId: ch.id,
    stageIdx: 0,
    fightIdx: 0,
    cycle: 1,
    endless: isEndless,
    score: 0,
    scoreRecorded: false,
    clearedAct1: false,
    fightTurns: 0,
    totalTurns: 0,
    perfectParries: 0,
    parryStreak: 0,
    killCounter: 0,
    totalSouls: 0,
    runShards: 0,
    relics: [],
    usedFoes: [],
    soulsMult: 1.0,
    curseAtkMult: 1.0,
    rotateDmgBonus: 0,
    spellCharge: SPELLS[0].startCharged ? SPELLS[0].cooldownLines : 0,
    altarUsed: false,
    clearedThisTurn: false,
    wardSwapGranted: true,
    bonfireStep: 'choice',
    bonfireRelics: [],
    bonfirePicksLeft: 1
  };
  st = stats();
  maxHP = Math.max(35, st.hp + (ch.stats.hpBonus || 0));
  hp = maxHP;
  ward = Math.min(getMaxWard(), st.ws + (ch.stats.startWard || 0));
  flaskMax = CONFIG.flaskMax;
  flask = flaskMax;

  G = Array.from({ length: 8 }, () => Array(8).fill(0));
  gloomHP = Array.from({ length: 8 }, () => Array(8).fill(0));
  inkTurns = Array.from({ length: 8 }, () => Array(8).fill(0));
  fireEdges = Array.from({ length: 8 }, () => Array(8).fill(0));
  combo = 0; felledN = 0; runC = 0; lostN = 0; lastRunShards = 0; parryCD = 0; hitstopT = 0; camZoom = 1;
  combatLog = [];
  cutIn = null;
  soulVfx = [];
  knightRimFlash = 0;
  copiedChallengeT = 0;
  if (RIVAL) RIVAL.beaten = false;
  parts = []; floats = []; fx = []; strike = null; drag = null; busyFn = null;
  setAnim('idle');

  if (forceTutorial || (!isEndless && !isTutorialDone())) {
    startTutorial();
  } else {
    tut = { active: false, step: 0, waitStrike: false, rotatedOnce: false, placedOnce: false };
  }

  zoneSet(0, true);
  setZone(0);
  newHand();
  spawnFoe(false);
  saveMeta();
  saveCurrentRun();
  state = 'play';
}

function spawnFoe(restoreMode, savedHp, savedBurn, savedStagger, savedPhase2, savedWeak, savedResist) {
  const stageObj = STAGES[RUN.stageIdx];
  const isBoss = RUN.fightIdx >= stageObj.commons;
  const cyc = RUN ? (RUN.cycle || 1) : 1;
  const cycHpMult = Math.pow(1.65, cyc - 1);
  const sc = (1 + CONFIG.hpScale * RUN.stageIdx) * cycHpMult;

  let d;
  if (isBoss) {
    d = BOSSES[stageObj.bossIndex];
  } else {
    const tierPool = COMMON.filter(c => c.t === stageObj.enemyTier);
    const fresh = tierPool.filter(c => !RUN.usedFoes.includes(c.n));
    const pool = fresh.length ? fresh : tierPool;
    d = pool[(Math.random() * pool.length) | 0];
    if (!restoreMode) RUN.usedFoes.push(d.n);
  }

  const maxHp = Math.round(d.hp * sc);
  const phase2 = restoreMode ? !!savedPhase2 : false;
  foe = {
    ...d,
    boss: isBoss,
    phase2,
    pat: phase2 && d.phase2Pat ? d.phase2Pat : d.pat,
    w: restoreMode && savedWeak >= 1 && savedWeak <= 3 ? savedWeak : d.w,
    r: restoreMode && savedResist >= 1 && savedResist <= 3 ? savedResist : d.r,
    max: maxHp,
    hp: restoreMode && savedHp != null ? savedHp : maxHp,
    burn: restoreMode && savedBurn != null ? savedBurn : 0,
    stagger: restoreMode ? !!savedStagger : false,
    name: d.n
  };

  if (!restoreMode) {
    RUN.fightTurns = 0;
    RUN.altarUsed = false;
    RUN.wardSwapGranted = false;
    inkTurns = Array.from({ length: 8 }, () => Array(8).fill(0));
    fireEdges = Array.from({ length: 8 }, () => Array(8).fill(0));
    const isInitialFight = RUN.stageIdx === 0 && RUN.fightIdx === 0 && cyc === 1 && felledN === 0;
    if (!isInitialFight && st && st.ws > 0) {
      gainWard(st.ws);
      RUN.wardSwapGranted = true;
    }

    // Light initial Gloom hazards in Stages 2 & 3 (or Cycle 2+)
    const initialGloom = isBoss ? (RUN.stageIdx + (cyc > 1 ? 1 : 0)) : Math.max(0, RUN.stageIdx - 1 + (cyc > 1 ? 1 : 0));
    for (let n = initialGloom; n > 0; n--) {
      const x = (Math.random() * 8) | 0, y = (Math.random() * 8) | 0;
      if (!G[y][x]) { G[y][x] = 9; gloomHP[y][x] = 1; }
    }
  }
}

function checkBossPhase2() {
  if (!foe || !foe.boss || foe.phase2 || foe.hp <= 0) return;
  if (foe.hp < foe.max * 0.5) {
    foe.phase2 = true;
    if (foe.phase2Pat) foe.pat = foe.phase2Pat;
    SFX.warn();
    shake = Math.max(shake, 10);
    triggerCutIn('phase', t('cutin_phase_title'), t('cutin_phase_sub', { name: foe.name }), '#FF3D55');
    addCombatLog(foe.name + ' · ' + t('hud_phase2'), '#FF3D55');
  }
}

// ---------- Stage 2+ Common Enemy Gloom Pressure & Boss Mechanics ----------
function spawnSingleGloomBlock() {
  const empties = [];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      if (G[y][x] === 0) empties.push([x, y]);
    }
  }
  if (!empties.length) return false;
  const [x, y] = empties[(Math.random() * empties.length) | 0];
  G[y][x] = 9;
  gloomHP[y][x] = 1;
  const [px, py] = cellC(x, y);
  burst(px, py, 10, '#B9A8FF', 140, true);
  SFX.gloomSpawn();
  say(t('gloom_spawned'), px, py - 10, '#C78AFF', 10.5, 1.2);
  addCombatLog(t('log_gloom'), '#C78AFF');
  return true;
}

function triggerBossTurnMechanic() {
  if (!foe || !foe.boss || !foe.boardRule) return;
  const rule = foe.boardRule;

  if (rule.id === 'soul_shackles') {
    if (RUN.fightTurns > 0 && RUN.fightTurns % (rule.intervalTurns || 2) === 0) {
      const empties = [];
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (G[y][x] === 0) empties.push([x, y]);
      let placed = 0;
      for (let i = 0; i < (rule.cellsCount || 2) && empties.length; i++) {
        const idx = (Math.random() * empties.length) | 0;
        const [x, y] = empties.splice(idx, 1)[0];
        G[y][x] = 9;
        gloomHP[y][x] = rule.clearsRequired || 1;
        const [px, py] = cellC(x, y);
        burst(px, py, 10, '#B8B0C2', 140);
        placed++;
      }
      if (placed > 0) {
        SFX.chains();
        say(t('stone_chains_say'), L.gx + 4 * L.cs, L.gy + 2 * L.cs, '#FFD84A', 12, 1.3);
        addCombatLog(t('log_boss_chains'), '#FFD84A');
      }
    }
  } else if (rule.id === 'ink_blindness') {
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        if (inkTurns[y][x] > 0) inkTurns[y][x]--;
      }
    }
    const isRow = Math.random() < 0.5;
    const lineIdx = (Math.random() * 8) | 0;
    const dur = rule.inkTurns || 2;
    for (let k = 0; k < 8; k++) {
      const x = isRow ? k : lineIdx;
      const y = isRow ? lineIdx : k;
      inkTurns[y][x] = dur;
      if (k % 2 === 0) {
        const [px, py] = cellC(x, y);
        burst(px, py, 4, '#B58CFF', 95);
      }
    }
    SFX.paint();
    say(t('ink_say'), L.gx + 4 * L.cs, L.gy + 2 * L.cs, '#B58CFF', 11.5, 1.25);
    addCombatLog(t('log_boss_ink'), '#B58CFF');

    if (RUN.fightTurns > 0 && RUN.fightTurns % (rule.shiftInterval || 2) === 0) {
      const choices = [1, 2, 3].filter(el => el !== foe.w && el !== foe.r);
      const nextWeak = choices.length ? choices[(Math.random() * choices.length) | 0] : ((foe.w % 3) + 1);
      foe.w = nextWeak;
      say(t('weak_shift_say', { el: elName(foe.w).toUpperCase() }), L.foeX, L.foeY - 26, ECOL[foe.w], 11, 1.3);
      addCombatLog(t('log_boss_shift', { el: elName(foe.w) }), ECOL[foe.w]);
    }
  } else if (rule.id === 'searing_cleave') {
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        if (fireEdges[y][x] > 0) fireEdges[y][x]--;
      }
    }
    const borders = [];
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        if ((x === 0 || x === 7 || y === 0 || y === 7) && G[y][x] === 0) {
          borders.push([x, y]);
        }
      }
    }
    const count = Math.min(5, borders.length);
    const dur = rule.edgeTurns || 2;
    for (let i = 0; i < count; i++) {
      const idx = (Math.random() * borders.length) | 0;
      const [x, y] = borders.splice(idx, 1)[0];
      fireEdges[y][x] = dur;
      const [px, py] = cellC(x, y);
      burst(px, py, 5, '#FF5A2A', 120, true);
    }
    if (count > 0) {
      SFX.fire();
      shake = Math.max(shake, 8);
      say(t('searing_say'), L.gx + 4 * L.cs, L.gy + 4 * L.cs, '#FF5A2A', 12, 1.3);
      addCombatLog(t('log_boss_searing'), '#FF5A2A');
    }
  }
}

// ---------- Damage, Ward, Death & Board Clearing ----------
function die() {
  state = 'dead';
  deadT = 0;
  shake = 14;
  camZoom = 1;
  cutIn = null;
  SFX.dead();
  vib([100, 50, 200]);
  lostN = SV.c || runC || 0;
  SV.c = 0;
  runC = 0;
  const shConsolation = Math.max(2, Math.floor(felledN * 1.5));
  awardShards(shConsolation);
  lastRunShards = RUN ? (RUN.runShards || shConsolation) : shConsolation;
  SV.best = Math.max(SV.best, felledN);
  recordRunLeaderboard(false);
  clearSavedRun();
  saveMeta();
}

function calcTakenDmg(dmgAmt) {
  return Math.max(1, Math.round(dmgAmt * (1 + (st && st.dmgTakenMult ? st.dmgTakenMult : 0))));
}

function hurt(dmgAmt) {
  hp -= dmgAmt;
  setAnim('hurt');
  shake = Math.max(shake, 12);
  shakeDir = [-1, 0.2];
  flash = 0.35;
  flashCol = '#FF3D55';
  SFX.hit();
  vib([60, 30, 110]);
  return hp <= 0;
}

function applyIncomingDamage(dmgAmt, hitX, hitY) {
  if (ward > 0) {
    ward--;
    setAnim('par');
    SFX.wardShatter();
    shake = Math.max(shake, 6);
    burst(hitX, hitY, 18, '#3AC8FF', 160, true);
    wave(hitX, hitY, '#3AC8FF');
    say(t('ward_blocked'), hitX, hitY - 24, '#3AC8FF', 11, 1.3);
    addCombatLog(t('log_ward'), '#3AC8FF');
    if (hasRelic('thorns_of_ash') && foe && foe.hp > 0) {
      const thornsDmg = 18;
      foe.hp -= thornsDmg;
      bossHit = 1;
      burst(L.foeX, L.foeY, 14, '#FF9A3A', 150, true);
      say(t('thorns_say', { dmg: thornsDmg }), L.foeX, L.foeY - 24, '#FF9A3A', 11.5, 1.2);
      addCombatLog(t('log_thorns', { dmg: thornsDmg }), '#FF9A3A');
    }
    return false;
  }
  const taken = calcTakenDmg(dmgAmt);
  addCombatLog(t('log_miss', { dmg: taken }), K.bad);
  return hurt(taken);
}

function busy(sec, fn) {
  state = 'busy';
  busyT = sec;
  busyFn = fn;
}

function stuck() {
  say(t('no_room'), L.gx + 4 * L.cs, L.gy + 4 * L.cs, K.bad, 14, 1.3);
  const dead = applyIncomingDamage(Math.round(maxHP * 0.22), L.playerX, L.playerY - 8);
  if (dead) return die();
  if (foe && foe.hp <= 0) return felled();
  for (let y = 8 - CONFIG.noRoomRows; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      if (G[y][x]) {
        const [px, py] = cellC(x, y);
        burst(px, py, 3, '#FFB070', 120, true);
      }
      G[y][x] = 0;
      gloomHP[y][x] = 0;
    }
  }
  newHand();
  if (!canAny()) {
    G = Array.from({ length: 8 }, () => Array(8).fill(0));
    gloomHP = Array.from({ length: 8 }, () => Array(8).fill(0));
  }
}

function clearBoard() {
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const [px, py] = cellC(x, y);
      if (G[y][x]) {
        burst(px, py, 4, '#FFD84A', 180, true);
        G[y][x] = 0;
        gloomHP[y][x] = 0;
      }
      inkTurns[y][x] = 0;
      fireEdges[y][x] = 0;
    }
  }
  wave(L.gx + 4 * L.cs, L.gy + 4 * L.cs, '#FFD84A');
  sweep = 1;
}

function purge(all, cx) {
  const breakPow = 1;
  const cells = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (G[y][x] === 9) cells.push([x, y]);
  cells.forEach(([x, y]) => {
    const touch = all || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => cx.has((x + dx) + ',' + (y + dy)));
    if (touch) {
      gloomHP[y][x] = Math.max(0, (gloomHP[y][x] || 1) - breakPow);
      const [px, py] = cellC(x, y);
      if (gloomHP[y][x] <= 0) {
        G[y][x] = 0;
        burst(px, py, 7, '#B9A8FF', 120, true);
      } else {
        burst(px, py, 5, '#FFD84A', 90, true);
        say(t('chain_cracked'), px, py - 8, '#FFD84A', 7.5, 0.8);
      }
    }
  });
}

// ---------- Line Resolution & Player Actions ----------
function resolve(touchedFire) {
  const lines = lineInfo(G);
  if (lines.length) {
    if (RUN) RUN.clearedThisTurn = true;
    combo++;
    setAnim('atk');
    const cells = new Set(), tags = new Map();
    let dmg = 0, wg = 0, all = false, weak = false, pure = false, mainWeakEl = 0;
    const adjPer = CONFIG.adjBonus;
    const forcePrismWeak = hasRelic('prism_lens') && lines.length >= 2;
    const volatileMult = (hasRelic('volatile_core') && hp < maxHP * 0.5) ? 1.40 : 1.0;

    for (const ln of lines) {
      let d = 0, lk = 0;
      for (let k = 0; k < 8; k++) {
        const x = ln.r ? k : ln.i, y = ln.r ? ln.i : k;
        if ((!ln.e || G[y][x] === ln.e) && linkedCell(G, x, y)) lk++;
      }
      lk = Math.min(lk, CONFIG.adjMax);
      const mult = 1 + lk * adjPer + (ln.pure ? CONFIG.pureBonus : 0);
      if (ln.e) {
        tags.set(ln.e + (ln.pure ? 'p' : ''), [ln.e, ln.pure]);
        const isWeak = forcePrismWeak || ln.e === foe.w;
        if (isWeak) { weak = true; if (!mainWeakEl) mainWeakEl = ln.e; }
        const elemFactor = isWeak ? CONFIG.weak : (ln.e === foe.r ? CONFIG.resist : 1);
        d = CONFIG.dmg[ln.e] * st.el[ln.e] * elemFactor * mult * volatileMult;
        if (ln.e === 2 || (st.fireAlwaysBurn && ln.c && ln.c[2] > 0)) {
          foe.burn = Math.max(foe.burn, CONFIG.burnTime * (ln.pure ? 2 : 1));
        }
        if (ln.e === 3) wg += ln.pure ? 2 : 1;
        else if (ln.e === 1 && ln.pure) foe.stagger = true;
      } else {
        tags.set('0', [0, false]);
        if (st.fireAlwaysBurn && ln.c && ln.c[2] > 0) {
          foe.burn = Math.max(foe.burn, CONFIG.burnTime);
        }
        const prismWeakMult = forcePrismWeak ? CONFIG.weak : 1.0;
        if (forcePrismWeak) weak = true;
        d = CONFIG.dmgPrism * prismWeakMult * mult * volatileMult;
        all = true;
      }
      if (ln.pure) pure = true;
      dmg += d;
      for (let k = 0; k < 8; k++) cells.add(ln.r ? k + ',' + ln.i : ln.i + ',' + k);
    }

    if (lines.length >= 2) wg += 1;

    const ironBastionMult = (hasRelic('iron_bastion') && ward >= 2) ? 1.30 : 1.0;
    const rotMult = 1 + (RUN ? (RUN.rotateDmgBonus || 0) : 0);
    if (RUN) RUN.rotateDmgBonus = 0;

    dmg = Math.round(dmg * (1 + (lines.length - 1) * (CONFIG.comboLineBonus || 0.85)) * (1 + Math.min(combo - 1, 5) * 0.22) * st.atk * rotMult * ironBastionMult);
    cells.forEach(k => {
      const [x, y] = k.split(',').map(Number), v = G[y][x], [px, py] = cellC(x, y);
      burst(px, py, 5, ECOL[v], 140, true);
      G[y][x] = 0;
      inkTurns[y][x] = 0;
      fireEdges[y][x] = 0;
    });
    purge(all, cells);

    if (RUN) {
      const spMax = getSpellCooldown();
      RUN.spellCharge = Math.min(spMax, RUN.spellCharge + lines.length);
    }

    foe.hp -= dmg;
    bossHit = 1;
    gainSouls(dmg * CONFIG.soulsPerDamage * st.cin);
    addScore((100 * lines.length * lines.length) + (combo > 1 ? combo * 60 : 0) + (weak ? 120 : 0) + (pure ? 180 : 0));
    shake = Math.max(shake, 5 + lines.length * 2.5);
    flash = Math.max(flash, 0.18 * lines.length + (pure ? 0.15 : 0));
    flashCol = '#FFE9B0';
    if (weak || pure || lines.length >= 2) {
      hitstopT = Math.max(hitstopT, CONFIG.hitstopCrit || 0.045);
    }

    gainWard(wg);
    if (all && st.heal && hp < maxHP) {
      hp = Math.min(maxHP, hp + 10);
      say('+10 HP', L.playerX, L.playerY - 24, K.bad, 10, 1.1);
    }

    let yy = L.gy + 3.5 * L.cs;
    let mainElemLabel = t('prism_say');
    let mainCol = '#FFF';
    tags.forEach(([ty, pu]) => {
      const tagStr = ty ? elName(ty).toUpperCase() + (pu ? ' ' + t('purity_sfx') : '') : t('prism_say');
      mainElemLabel = ty ? elName(ty) : t('prism_say');
      mainCol = ECOL[ty] || '#FFF';
      say(tagStr, L.gx + 4 * L.cs, yy, ECOL[ty], 13, 1.1);
      SFXT[ty]();
      if (pu) { SFX.pure(); burst(L.gx + 4 * L.cs, yy, 20, ECOL[ty], 180, true); }
      yy += 16;
    });
    if (weak) { say(t('weakness_say'), L.gx + 4 * L.cs, yy, '#FFF', 11, 1.0); yy += 14; }
    say('-' + dmg, L.foeX, L.foeY - 28, K.bad, 13, 1.0);
    if (combo >= 2) say('COMBO x' + combo, L.gx + 4 * L.cs, yy, K.gold, 10, 1.0);
    addCombatLog(t('log_hit', { el: mainElemLabel, dmg }), mainCol);
    vib(25);

    if (foe.hp > 0) {
      if (lines.length >= 2) {
        triggerCutIn('multi', t('cutin_multi_title'), t('cutin_multi_sub', { n: lines.length }), '#FFD84A');
      } else if (weak) {
        triggerCutIn('weakness', t('cutin_weakness_title'), t('cutin_weakness_sub', { el: elName(mainWeakEl || foe.w) }), ECOL[mainWeakEl || foe.w]);
      }
      checkBossPhase2();
    }
    if (tut.active && (tut.step === 1 || tut.step === 2)) {
      tut.step = 3;
    }
  } else {
    combo = 0;
    if (touchedFire && foe && foe.boardRule && foe.boardRule.id === 'searing_cleave') {
      const searDmg = Math.max(4, Math.round(maxHP * (foe.boardRule.burnPct || 0.11)));
      const dead = applyIncomingDamage(searDmg, L.playerX, L.playerY - 8);
      if (dead) return die();
      say(t('searing_burn_say', { dmg: searDmg }), L.playerX, L.playerY - 34, '#FF6A3A', 11, 1.15);
      addCombatLog(t('log_searing_hit', { dmg: searDmg }), '#FF6A3A');
    }
    if (tut.active && tut.step === 1) {
      tut.step = 2;
    } else if (tut.active && tut.step === 2) {
      tut.step = 3;
    }
  }

  if (foe.hp <= 0) return felled();

  if (!hand.some(Boolean)) {
    if (RUN) { RUN.fightTurns++; RUN.totalTurns++; }
    if (RUN && !RUN.clearedThisTurn && RUN.stageIdx >= 1 && foe && !foe.boss) {
      spawnSingleGloomBlock();
    }
    triggerBossTurnMechanic();
    return startStrike();
  }
  if (!canAny()) stuck();
}

function useFlask() {
  if (state !== 'play') {
    if (state === 'strike') say(t('flask_blocked'), L.playerX, L.playerY - 24, K.bad, 9.5, 0.9);
    return;
  }
  if (flask <= 0) { say(t('flask_empty'), L.playerX, L.playerY - 24, K.muted, 9.5, 1); return; }
  if (hp >= maxHP) { say(t('flask_full'), L.playerX, L.playerY - 24, K.muted, 9.5, 1); return; }
  const healAmt = Math.round(maxHP * CONFIG.flaskHealPct * (st.flaskMult || 1));
  flask--;
  hp = Math.min(maxHP, hp + healAmt);
  SFX.flask();
  vib(20);
  burst(L.playerX, L.playerY - 8, 18, '#FF9A3A', 150, true);
  wave(L.playerX, L.playerY - 8, '#FF9A3A');
  say('+' + healAmt + ' HP', L.playerX, L.playerY - 30, '#FFB060', 11, 1.2);
  addCombatLog(t('log_flask', { hp: healAmt }), '#FFB060');
  if (tut.active && tut.step === 3) advanceTutorialStep();
}

// Nerfed Transmute: 8 lines cooldown, converts ONLY 1 piece (selected or 1st available)
function castTransmuteSpell() {
  if (state !== 'play' || !RUN) return;
  const need = getSpellCooldown();
  if (RUN.spellCharge < need) return;

  let targetIdx = (selSlot >= 0 && selSlot <= 2 && hand[selSlot]) ? selSlot : -1;
  if (targetIdx === -1) {
    targetIdx = hand.findIndex(h => !!h);
  }
  if (targetIdx === -1) return;

  // If selected piece already matches foe weakness, prefer another piece in hand that doesn't
  if (hand[targetIdx].p === foe.w) {
    const altIdx = hand.findIndex(h => h && h.p !== foe.w);
    if (altIdx !== -1) targetIdx = altIdx;
  }

  RUN.spellCharge = 0;
  hand[targetIdx].p = foe.w;
  selSlot = targetIdx;
  SFX.spell();
  wave(L.tx + L.tw * ((targetIdx + 0.5) / 3), L.ty + L.th / 2, ECOL[foe.w]);
  say(t('transmute_cast', { el: elName(foe.w).toUpperCase() }), L.tx + L.tw / 2, L.ty - 10, ECOL[foe.w], 10, 1.2);
  addCombatLog(t('log_transmute', { el: elName(foe.w) }), ECOL[foe.w]);
}

function useBloodAltar() {
  if (state !== 'play' || !RUN || RUN.altarUsed) return;
  if (ward > 0) {
    ward--;
    SFX.wardShatter();
    say(t('sac_ward'), L.playerX, L.playerY - 30, '#3AC8FF', 10, 1.2);
  } else {
    const cost = Math.max(1, Math.round(maxHP * CONFIG.altarHpCostPct));
    if (hp <= cost) {
      say(t('hp_low'), L.playerX, L.playerY - 26, K.bad, 9.5, 1.0);
      return;
    }
    hp -= cost;
    SFX.altar();
    say(t('sac_hp', { dmg: cost }), L.playerX, L.playerY - 30, K.bad, 10, 1.2);
  }
  RUN.altarUsed = true;
  newHand();
  if (!canAny()) {
    for (let i = 0; i < 3; i++) hand[i] = { s: SH[0], p: foe.w, rotated: false };
  }
}

function claimVictoryAndExtract() {
  if (!RUN) { state = 'victory'; return; }
  const bonusShards = 25 + (RUN.cycle || 1) * 15;
  awardShards(bonusShards);
  lastRunShards = RUN.runShards || bonusShards;
  recordRunLeaderboard(true);
  clearSavedRun();
  saveMeta();
  SFX.victory();
  state = 'victory';
}

function descendIntoAbyss() {
  if (!RUN) return;
  RUN.endless = true;
  RUN.clearedAct1 = true;
  RUN.cycle = (RUN.cycle || 1) + 1;
  RUN.stageIdx = 0;
  RUN.fightIdx = 0;
  RUN.usedFoes = [];
  hp = maxHP;
  flask = flaskMax;
  const firstStage = STAGES[0];
  zoneSet(firstStage.zoneIndex);
  setZone(firstStage.zoneIndex);
  spawnFoe(false);
  if (!hand.some(Boolean)) newHand();
  saveCurrentRun();
  saveMeta();
  state = 'play';
  SFX.pure();
  triggerCutIn('abyss', t('cutin_abyss_title'), t('cutin_abyss_sub', { c: RUN.cycle }), '#C78AFF');
}

function felled() {
  const isBoss = foe.boss;
  gainSouls((isBoss ? CONFIG.bossSouls + CONFIG.bossSoulsStep * RUN.stageIdx : CONFIG.commonSouls + CONFIG.commonSoulsStep * RUN.stageIdx) * st.cin);
  addScore(isBoss ? (600 + RUN.stageIdx * 350) : (180 + RUN.stageIdx * 90));
  felledN++;
  strike = null;
  camZoom = 1;
  purge(true, new Set());
  shake = 12;
  flash = 0.55;
  flashCol = '#FFD84A';
  burst(L.foeX, L.foeY, isBoss ? 48 : 26, '#FFD84A', 220, true);
  wave(L.foeX, L.foeY, '#FFD84A');
  spawnSoulConsumption(L.foeX, L.foeY, isBoss ? 24 : 18);

  const stageObj = STAGES[RUN.stageIdx];
  const cyc = RUN ? (RUN.cycle || 1) : 1;
  const shGain = (isBoss ? (14 + RUN.stageIdx * 8) : (4 + RUN.stageIdx * 3)) + (cyc - 1) * (isBoss ? 6 : 2);
  awardShards(shGain);
  addCombatLog(t('log_shards', { n: shGain }), '#FF9A3A');

  if (RUN) {
    RUN.killCounter = (RUN.killCounter || 0) + 1;
    if (hasRelic('soul_siphon') && RUN.killCounter % 3 === 0 && flask < flaskMax) {
      flask = Math.min(flaskMax, flask + 1);
      say(t('siphon_say'), L.playerX, L.playerY - 40, '#FF9A3A', 10.5, 1.25);
      addCombatLog(t('log_siphon'), '#FF9A3A');
    }
  }

  if (!isBoss) {
    // NO HP recovery between common fights!
    SFX.felled();
    RUN.fightIdx++;
    say(t('foe_felled'), L.gx + 4 * L.cs, L.gy + 3 * L.cs, K.gold, 16, 1.3);
    spawnFoe(false);
    saveCurrentRun();
    busy(1.1, () => {
      if (!hand.some(Boolean)) newHand();
      state = 'play';
      if (!canAny()) stuck();
    });
    return;
  }

  clearBoard();
  const banked = runC;
  runC = 0;
  SV.best = Math.max(SV.best, felledN);
  const pool = ITEMS.filter(i => !SV.own.includes(i.id) && TIER[i.r] <= 1 + RUN.stageIdx);
  const loot = pool.length ? pool[(Math.random() * pool.length) | 0] : null;
  if (loot) SV.own.push(loot.id);

  if (stageObj.actCompleteAfter) {
    const firstUnlock = !SV.endlessUnlocked;
    SV.actCleared = true;
    SV.endlessUnlocked = true;
    if (!SV.skins.includes('lord_of_cinder')) SV.skins.push('lord_of_cinder');
    lastRunShards = RUN ? (RUN.runShards || shGain) : shGain;
    saveMeta();
    SFX.victory();

    if (!RUN.endless && RUN.cycle === 1) {
      say(t('act_victory'), L.gx + 4 * L.cs, L.gy + 3 * L.cs, K.gold, 18, 1.8);
      if (firstUnlock) say(t('endless_unlocked_say'), L.gx + 4 * L.cs, L.gy + 3 * L.cs + 22, '#7FE8FF', 11.5, 1.8);
      busy(1.6, () => { state = 'actChoice'; });
      return;
    }
    // Endless Cycle Boss Cleared -> Proceed to Bonfire and loop into Cycle + 1
    say(t('boss_felled'), L.gx + 4 * L.cs, L.gy + 3 * L.cs, K.gold, 18, 1.8);
    say('Souls +' + banked + ' · Shards +' + shGain, L.gx + 4 * L.cs, L.gy + 3 * L.cs + 18, K.gold, 10, 1.8);
    busy(1.6, () => {
      flask = flaskMax;
      RUN.bonfireStep = 'choice';
      RUN.bonfireRelics = rollBonfireRelics(RUN.relics, CONFIG.bonfireRelicChoices);
      RUN.bonfirePicksLeft = 1;
      state = 'bonfire';
    });
    return;
  }

  saveMeta();
  SFX.felled();
  say(t('boss_felled'), L.gx + 4 * L.cs, L.gy + 3 * L.cs, K.gold, 18, 1.8);
  say('Souls +' + banked + ' · Shards +' + shGain, L.gx + 4 * L.cs, L.gy + 3 * L.cs + 18, K.gold, 10, 1.8);
  if (loot) say('LOOT: ' + itemName(loot), L.gx + 4 * L.cs, L.gy + 3 * L.cs + 32, RAR[loot.r][1], 10, 1.8);

  busy(1.8, () => {
    flask = flaskMax;
    RUN.bonfireStep = 'choice';
    RUN.bonfireRelics = rollBonfireRelics(RUN.relics, CONFIG.bonfireRelicChoices);
    RUN.bonfirePicksLeft = 1;
    state = 'bonfire';
  });
}

function chooseBonfireOption(opt) {
  if (!RUN) return;
  hp = maxHP;
  flask = flaskMax;
  if (opt.soulsMult > 1) RUN.soulsMult = Math.max(RUN.soulsMult, opt.soulsMult);
  if (opt.nextEnemiesAtkMult > 1) RUN.curseAtkMult = (RUN.curseAtkMult || 1.0) * opt.nextEnemiesAtkMult;
  RUN.bonfirePicksLeft = 1 + (opt.extraRelics || 0);
  RUN.bonfireRelics = rollBonfireRelics(RUN.relics, CONFIG.bonfireRelicChoices);
  RUN.bonfireStep = 'relic';
  SFX.flask();
}

function pickBonfireRelic(rel) {
  if (!RUN || !rel) return;
  if (!RUN.relics.includes(rel.id)) {
    RUN.relics.push(rel.id);
    st = stats();
  }
  SFX.buy();
  RUN.bonfirePicksLeft--;
  if (RUN.bonfirePicksLeft > 0) {
    RUN.bonfireRelics = rollBonfireRelics(RUN.relics, CONFIG.bonfireRelicChoices);
    return;
  }

  let wrappedCycle = false;
  RUN.stageIdx++;
  if (RUN.stageIdx >= STAGES.length) {
    RUN.stageIdx = 0;
    RUN.cycle = (RUN.cycle || 1) + 1;
    RUN.usedFoes = [];
    wrappedCycle = true;
  }
  RUN.fightIdx = 0;
  const nextStage = STAGES[RUN.stageIdx];
  zoneSet(nextStage.zoneIndex);
  setZone(nextStage.zoneIndex);
  spawnFoe(false);
  if (!hand.some(Boolean)) newHand();
  saveCurrentRun();
  state = 'play';
  if (wrappedCycle) {
    triggerCutIn('abyss', t('cutin_abyss_title'), t('cutin_abyss_sub', { c: RUN.cycle }), '#C78AFF');
  } else {
    say(t('hud_stage', { id: nextStage.id }).toUpperCase() + ': ' + stageName(nextStage).toUpperCase(), L.gx + 4 * L.cs, L.gy + 2 * L.cs, ZONES[nextStage.zoneIndex].tc, 12, 2.2);
  }
}

function openGear() {
  if (state !== 'play') return;
  drag = null;
  tab = 1; // Default to Armor tab when opened from Armor button
  state = 'armory';
}

// ---------- Clair Obscur-Inspired Precision Parry (115ms Window, 0.22s Ping, Mid-Combo Continuation) ----------
function startStrike() {
  const c = [], rows = foe.line === 'row' ? [1] : foe.line === 'col' ? [0] : [0, 1];
  for (const r of rows) {
    for (let i = 0; i < 8; i++) {
      let e = 0;
      for (let k = 0; k < 8; k++) if ((r ? G[i][k] : G[k][i]) === 0) e++;
      if (e > 0) c.push({ r, i });
    }
  }
  if (!c.length) {
    newHand();
    if (!canAny()) stuck();
    return;
  }

  const p = c[(Math.random() * c.length) | 0];
  const cyc = RUN ? (RUN.cycle || 1) : 1;
  let n = rollParryCount(RUN.stageIdx, RUN.fightIdx, foe.boss, undefined, cyc);
  if (foe.id === 'oni_warlord' && foe.phase2) n = Math.max(5, n);
  if (foe.stagger) {
    foe.stagger = false;
    if (n > 1) {
      n--;
      say(t('stagger_say'), L.foeX, L.foeY - 26, ECOL[1], 11, 1.1);
    }
  }

  const clk = AudioCtrl.getMusicClock();
  const bt = buildParrySequence(foe, n, clk.halfBarSec, clk.beatSec);
  const cycTempoMult = cyc >= 2 ? Math.max(0.72, 1 - (cyc - 1) * 0.08) : 1;
  for (let j = 0; j < bt.length; j++) {
    if (st.tm > 0) bt[j].T = +(bt[j].T + st.tm).toFixed(3);
    if (cycTempoMult < 1) {
      bt[j].d = Math.max(0.22, +(bt[j].d * cycTempoMult).toFixed(3));
      bt[j].T = Math.max(0.30, +(bt[j].T * cycTempoMult).toFixed(3));
    }
  }

  const charData = CHARACTERS.find(ch => ch.id === (RUN ? RUN.charId : 'ashen_knight'));
  const charWinSec = charData ? (charData.stats.parryWinBonus || 0) : 0;
  const isBossStrike = !!(foe && foe.boss);
  const baseWin = isBossStrike ? (CONFIG.bossParryWindowSec || 0.095) : CONFIG.parryWindowSec;
  const minWin = isBossStrike ? 0.085 : 0.115;
  const winSec = Math.max(minWin, baseWin + (st.winSec || 0) + charWinSec);
  const halfWin = winSec * 0.5;
  const blockHalfWin = isBossStrike
    ? Math.max(halfWin + 0.032, halfWin + 0.035)
    : Math.max(halfWin + 0.050, (CONFIG.blockWindowSec || 0.270) * 0.5 + (winSec - CONFIG.parryWindowSec) * 0.5);

  strike = {
    r: p.r,
    i: p.i,
    t: 0,
    k: 0,
    b: bt,
    winSec,
    halfWin,
    blockHalfWin,
    perf: 0,
    blockCount: 0,
    missCount: 0,
    perfectAll: true,
    res: null
  };
  parryCD = 0;
  state = 'strike';
  if (tut.active && tut.waitStrike) {
    tut.waitStrike = false;
    tut.step = 4;
  }
  SFX.warn();
  vib(20);
}

// Ring converges onto L.ringTarget (rt) at exact timestamp impactT = b.d + b.T
const ringR = () => {
  const b = strike.b[strike.k];
  const rt = L.ringTarget || 28;
  const startR = rt * 3.4;
  const spanR = rt * 2.4; // startR - spanR === rt when progress === 1.0
  if (strike.t < b.d) return startR;
  const prog = (strike.t - b.d) / b.T;
  return Math.max(rt * 0.40, startR - spanR * prog);
};

function endStrike() {
  strike = null;
  busy(0.60, () => {
    newHand();
    state = 'play';
    checkBossPhase2();
    if (!canAny()) stuck();
  });
}

function blockBeat(b) {
  if (!strike || strike.res !== null) return;
  const px = L.playerX, py = L.playerY - 6 * (L.S || 1);
  const rx = L.parryX || px, ry = L.parryY || py;
  const wasPerfect = strike.perfectAll;
  if (b) b.res = 'block';
  strike.perfectAll = false;
  strike.blockCount++;
  if (RUN) RUN.parryStreak = 0;

  const n = strike.b.length;
  const baseDmg = foe.hitDmg || (CONFIG.hitBase + CONFIG.hitStep * RUN.stageIdx);
  const cycDmgMult = Math.pow(1.45, (RUN ? (RUN.cycle || 1) : 1) - 1);
  const totalComboDmg = Math.round(baseDmg * (RUN ? RUN.curseAtkMult : 1) * cycDmgMult);
  const splitDmg = Math.max(4, Math.round(totalComboDmg / n));
  const blockDmg = calcTakenDmg(Math.max(1, Math.round(splitDmg * (CONFIG.blockDmgMult || 0.30))));

  setAnim('par');
  shake = Math.max(shake, 5);
  shakeDir = [0.6, -0.25];
  flash = 0.16;
  flashCol = '#B8C4D4';
  SFX.block();
  vib(18);
  sparks(rx, ry, 14);
  wave(rx, ry, '#B8C4D4');

  const dead = hurt(blockDmg);
  addCombatLog(t('log_block', { dmg: blockDmg }), '#CBD5E1');
  if (!dead) {
    say(t('parry_block', { dmg: blockDmg }), rx, ry - 42 * (L.S || 1), '#CBD5E1', 11.5, 0.85);
    if (wasPerfect && n > 1) {
      say(t('parry_cancelled'), rx, ry - 60 * (L.S || 1), '#FFB84A', 9.5, 0.75);
    }
  }
  if (dead) { strike = null; return die(); }

  strike.k++;
  strike.t = 0;
  if (strike.k >= n) {
    strike.res = 'done';
    return endStrike();
  }
}

function missBeat(reason) {
  if (!strike || strike.res !== null) return;
  const curB = strike.b[strike.k];
  if (curB) curB.res = 'miss';
  const px = L.playerX, py = L.playerY - 6 * (L.S || 1);
  const rx = L.parryX || px, ry = L.parryY || py;
  const wasPerfect = strike.perfectAll;
  strike.perfectAll = false;
  strike.missCount++;
  if (RUN) RUN.parryStreak = 0;

  const n = strike.b.length;
  const baseDmg = foe.hitDmg || (CONFIG.hitBase + CONFIG.hitStep * RUN.stageIdx);
  const cycDmgMult = Math.pow(1.45, (RUN ? (RUN.cycle || 1) : 1) - 1);
  const totalComboDmg = Math.round(baseDmg * (RUN ? RUN.curseAtkMult : 1) * cycDmgMult);
  const perHitDiv = (foe && foe.boss) ? Math.max(1, n * 0.65) : n;
  const splitDmg = Math.max(6, Math.round((totalComboDmg / perHitDiv) * (1 + (strike.missCount - 1) * 0.18)));

  const wardBefore = ward;
  const dead = applyIncomingDamage(splitDmg, px, py);
  if (foe && foe.hp <= 0) {
    strike = null;
    return felled();
  }
  if (!dead && foe.boardRule && foe.boardRule.id === 'ash_garbage' && strike.missCount === 1) {
    triggerOniGarbageLine();
  }
  if (!dead) {
    if (wasPerfect && n > 1) {
      say(t('parry_cancelled'), rx, ry - 44 * (L.S || 1), K.bad, 11.5, 0.85);
    } else if (wardBefore <= 0) {
      say(t('parry_miss', { dmg: calcTakenDmg(splitDmg) }), rx, ry - 40 * (L.S || 1), K.bad, 11.5, 0.8);
    }
  }
  if (dead) { strike = null; return die(); }

  strike.k++;
  strike.t = 0;
  if (strike.k >= n) {
    strike.res = 'done';
    return endStrike();
  }

  // Harder recovery on subsequent blows in the combo after a slip
  const nextB = strike.b[strike.k];
  const recScale = Math.max(0.54, 1 - 0.18 * strike.missCount);
  const spdScale = Math.max(0.75, 1 - 0.08 * strike.missCount);
  nextB.d = Math.max(0.18, nextB.d * recScale);
  nextB.T = Math.max(0.32, nextB.T * spdScale);
}

function resolveFullCounter() {
  strike.res = 'parry';
  const px = L.playerX, py = L.playerY - 6 * (L.S || 1);
  const rx = L.parryX || px, ry = L.parryY || py;
  const n = strike.b.length;
  const execMult = hasRelic('executioners_edge') ? 2.0 : 1.0;
  const d = Math.round(CONFIG.riposte * n * st.atk * (1 + st.rip) * execMult);

  foe.hp -= d;
  foe.stagger = true;
  bossHit = 1;
  camZoom = 1.075; // Arena micro-zoom on 100% Full Counter-Attack
  hitstopT = CONFIG.hitstopCounter; // 60ms dramatic hitstop
  flash = 0.56;
  flashCol = '#FFD84A';
  shake = 15;
  shakeDir = [1, -0.5];
  SFX.counterHeavy();
  sparks(rx, ry, 46);
  burst(L.foeX, L.foeY, 32, '#FFD84A', 240, true);
  spawnSoulConsumption(L.foeX, L.foeY, 16);
  addScore(240 * n);
  say(t('parry_counter'), rx, ry - 18 * (L.S || 1), K.gold, 15.5, 1.35);
  if (execMult > 1) say(t('exec_crit_say'), L.foeX, L.foeY - 34, '#FF3D55', 12, 1.2);
  say('-' + d, L.foeX + 34 * (L.S || 1), L.foeY + 12 * (L.S || 1), K.bad, 14, 1.05);
  addCombatLog(t('log_counter', { dmg: d }), K.gold);
  gainWard(1);
  if (st.parryHeal > 0 && hp < maxHP) {
    const pHeal = st.parryHeal;
    hp = Math.min(maxHP, hp + pHeal);
    say('+' + pHeal + ' HP', L.playerX, L.playerY - 30, '#96F2A6', 10.5, 1.15);
  }
  triggerCutIn('counter', t('cutin_counter_title'), t('cutin_counter_sub'), '#FFD84A');
  vib(65);
  if (foe.hp <= 0) { strike = null; return felled(); }
  checkBossPhase2();
  endStrike();
}

function tapStrike() {
  if (!strike || strike.res !== null) return;
  if (tut.active && tut.step === 4) return;
  if (parryCD > 0) return;

  const b = strike.b[strike.k];
  const rx = L.parryX || L.playerX;
  const ry = L.parryY || (L.playerY - 6 * (L.S || 1));
  const impactT = b.d + b.T;
  const diff = Math.abs(strike.t - impactT);

  if (diff <= strike.halfWin) {
    // Full 150ms Precision Parry!
    b.res = 'parry';
  } else if (diff <= strike.blockHalfWin) {
    // Near-Timing Partial Block (70% damage mitigation, forfeits 100% counter)
    return blockBeat(b);
  } else if (strike.t < b.d) {
    parryCD = CONFIG.parryCooldown;
    SFX.whiff();
    say(t('parry_early'), rx, ry - 42 * (L.S || 1), K.bad, 10.5, 0.45);
    return;
  } else {
    return missBeat('early');
  }

  // Successful Parry!
  const px = L.playerX, py = L.playerY - 6 * (L.S || 1);
  setAnim('par');
  bossHit = 1;
  hitstopT = CONFIG.hitstopParry;
  shake = 9;
  shakeDir = [1, -0.35];
  flash = 0.26;
  flashCol = b.col || '#FFF4C4';
  SFX.parry();
  vib(25);
  sparks(rx, ry, 24);
  wave(rx, ry, b.col || '#FFE9B0');
  sparks(px, py, 10);

  const chip = Math.round(CONFIG.beatDmg * st.atk);
  foe.hp -= chip;
  gainSouls(CONFIG.soulParry * st.cin);
  strike.perf++;
  addScore(65 + strike.perf * 15);
  if (RUN) {
    RUN.perfectParries++;
    RUN.parryStreak = (RUN.parryStreak || 0) + 1;
    if (hasRelic('mirror_shard') && RUN.parryStreak >= 3) {
      RUN.parryStreak = 0;
      gainWard(1);
      say(t('mirror_ward_say'), L.playerX, L.playerY - 48, '#7FE8FF', 10.5, 1.2);
      addCombatLog(t('log_mirror'), '#7FE8FF');
    }
  }
  if (st.parryHealExact > 0 && hp < maxHP) {
    const healP = Math.min(maxHP - hp, st.parryHealExact);
    hp += healP;
    say('+' + healP + ' HP', L.playerX, L.playerY - 26, '#96F2A6', 10, 1.0);
  }
  say(t('parry_hit', { k: strike.k + 1, tot: strike.b.length }), rx, ry - 44 * (L.S || 1), K.gold, 11.5, 0.75);
  addCombatLog(t('log_parry', { k: strike.k + 1, tot: strike.b.length, d: chip }), '#FFE57F');

  strike.k++;
  strike.t = 0;
  if (foe.hp <= 0) { strike = null; return felled(); }
  if (strike.k >= strike.b.length) {
    if (strike.perfectAll) {
      resolveFullCounter();
    } else {
      strike.res = 'done';
      endStrike();
    }
  }
}

// ---------- Input (Clean 3D Coordinate Mapping) ----------
const pos = e => {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)];
};
const dragging = () => drag && drag.moved && state === 'play';
const inTray = (x, y) => x >= L.tx - 6 && x <= L.tx + L.tw + 6 && y >= L.ty - 6 && y <= L.ty + L.th + 10;
const traySlotAt = x => Math.min(2, Math.max(0, Math.floor((x - L.tx) / (L.tw / 3))));
function dropCell() {
  const s = hand[drag.i].s;
  const liftY = drag.lift || 0;
  return [
    Math.round((drag.x - (s.w * L.cs) / 2 - L.gx) / L.cs),
    Math.round((drag.y - liftY - (s.h * L.cs) / 2 - L.gy) / L.cs)
  ];
}

let activeSlider = null;
function applySliderAt(sl, x) {
  const ratio = Math.max(0, Math.min(1, (x - sl.x) / sl.w));
  sl.set(ratio);
}

cv.addEventListener('contextmenu', e => {
  e.preventDefault();
});

cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  try { window.focus(); } catch (err) {}
  audio();
  const [x, y] = pos(e);
  hoverXY = [x, y];

  if (e.button === 2 && state === 'play') {
    if (drag && hand[drag.i]) {
      rotatePiece(drag.i);
    } else if (inTray(x, y)) {
      const slot = traySlotAt(x);
      if (hand[slot]) {
        selSlot = slot;
        rotatePiece(slot);
      }
    }
    return;
  }

  if (state === 'splash') {
    if (splashT < 1.8) splashT = 1.8;
    else state = 'menu';
    return;
  }

  if (state === 'lore') {
    state = 'chars';
    return;
  }

  if (state === 'settings') {
    for (const sl of sliders) {
      if (x >= sl.x && x <= sl.x + sl.w && y >= sl.y && y <= sl.y + sl.h) {
        activeSlider = sl;
        applySliderAt(sl, x);
        return;
      }
    }
  }

  for (let i = btns.length - 1; i >= 0; i--) {
    const b = btns[i];
    if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      b.fn();
      return;
    }
  }

  if (state === 'strike') {
    tapStrike();
    return;
  }

  if (state === 'play') {
    if (inTray(x, y)) {
      const slot = traySlotAt(x);
      if (hand[slot]) {
        selSlot = slot;
        const dragLift = e.pointerType === 'touch' ? L.cs * 1.45 : L.cs * 0.25;
        drag = { i: slot, x, y, sx: x, sy: y, t0: performance.now(), moved: false, lift: dragLift };
      }
    }
  }
});

addEventListener('pointermove', e => {
  const [x, y] = pos(e);
  hoverXY = [x, y];
  if (activeSlider && state === 'settings') {
    applySliderAt(activeSlider, x);
    return;
  }
  hoverSlot = inTray(x, y) ? traySlotAt(x) : -1;
  if (drag) {
    drag.x = x;
    drag.y = y;
    const thresh = Math.max(9, L.tc * 0.55);
    if (Math.hypot(x - drag.sx, y - drag.sy) > thresh || y < L.ty - 10) drag.moved = true;
  }
});

addEventListener('pointerup', () => {
  activeSlider = null;
  if (!drag) return;
  if (!drag.moved && performance.now() - drag.t0 < 600) {
    rotatePiece(drag.i);
    drag = null;
    return;
  }
  if (!drag.moved) { drag = null; return; }
  const [gx, gy] = dropCell(), h = hand[drag.i];
  if (state === 'play' && h && fits(h.s, gx, gy)) {
    let touchedFire = false;
    h.s.c.forEach(([x, y]) => {
      const bx = gx + x, by = gy + y;
      if (fireEdges[by] && fireEdges[by][bx] > 0) touchedFire = true;
      G[by][bx] = h.p;
      const [px, py] = cellC(bx, by);
      burst(px, py, 2, ECOL[h.p], 60);
    });
    hand[drag.i] = null;
    SFX.place();
    drag = null;
    resolve(touchedFire);
  } else {
    drag = null;
  }
});

addEventListener('pointercancel', () => { activeSlider = null; drag = null; });

addEventListener('keydown', e => {
  audio();
  if (state === 'splash') {
    if (splashT < 1.8) splashT = 1.8;
    else state = 'menu';
    return;
  }
  if (state === 'lore' && (e.code === 'Space' || e.code === 'Enter')) {
    state = 'chars';
    return;
  }
  if (tut.active && tut.step === 4 && (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter')) {
    e.preventDefault();
    advanceTutorialStep();
    return;
  }
  if (tut.active && tut.step === 3 && (e.code === 'Space' || e.code === 'Enter')) {
    e.preventDefault();
    advanceTutorialStep();
    return;
  }
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'KeyG' && state === 'play') openGear();
  if ((e.code === 'KeyE' || e.code === 'KeyH') && (state === 'play' || state === 'strike')) useFlask();
  if ((e.code === 'KeyQ' || e.code === 'KeyT') && state === 'play') castTransmuteSpell();
  if (e.code === 'KeyR' && state === 'play') {
    rotatePiece(drag ? drag.i : hoverSlot >= 0 && hand[hoverSlot] ? hoverSlot : hand[selSlot] ? selSlot : hand.findIndex(Boolean));
  }
  if ((e.code === 'Space' || e.code === 'KeyF') && state === 'strike') {
    e.preventDefault();
    tapStrike();
  }
  if (e.code === 'Escape' && state === 'play') {
    state = 'confirmMenu';
  }
});

// ---------- 60–120+ FPS DeltaTime Game Loop ----------
function update(dt) {
  if (hitstopT > 0) {
    hitstopT -= dt;
    return;
  }

  tt += dt;
  if (wardTipT > 0) wardTipT = Math.max(0, wardTipT - dt);
  if (parryCD > 0) parryCD = Math.max(0, parryCD - dt);
  if (knightRimFlash > 0) knightRimFlash = Math.max(0, knightRimFlash - 3.6 * dt);
  if (soulSfxCD > 0) soulSfxCD = Math.max(0, soulSfxCD - dt);
  if (copiedChallengeT > 0) copiedChallengeT = Math.max(0, copiedChallengeT - dt);
  if (camZoom > 1) camZoom = Math.max(1, camZoom - 0.20 * dt);
  shake = Math.max(0, shake - 32 * dt);
  flash = Math.max(0, flash - 1.8 * dt);
  bossHit = Math.max(0, bossHit - 3 * dt);
  sweep = Math.max(0, sweep - dt / 1.0);
  palUpdate(dt);

  if (state === 'splash') {
    splashT += dt;
    if (splashT >= 3.2) state = 'menu';
  }

  if (pAnim !== 'idle') {
    pT += dt / PDUR[pAnim];
    if (pT >= 1) setAnim('idle');
  }

  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; }
  parts = parts.filter(p => p.life > 0);
  for (const w of fx) { w.r += 240 * dt; w.life -= dt; }
  fx = fx.filter(w => w.life > 0);
  for (const f of floats) { f.y -= 18 * dt; f.life -= dt; }
  floats = floats.filter(f => f.life > 0);
  for (const m of ash) {
    if (m.o) {
      // Rising embers ascending continuously up the screen
      m.y -= m.v * 1.45 * dt;
      m.x += Math.sin(tt * 1.1 + m.ph) * 0.016 * dt;
      if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
    } else {
      // Rising ash motes in thermal updraft
      m.y -= m.v * 0.85 * dt;
      m.x += Math.sin(tt * 0.7 + m.ph) * 0.012 * dt;
      if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
    }
  }

  // Update Soul Consumption Bezier VFX
  if (soulVfx.length) {
    const sc = L.S || 1;
    const chestX = L.playerX || W * 0.35;
    const chestY = (L.playerY || H - 70) - 8 * sc;
    const hudX = L.soulsHudX || (chestX + 75);
    const hudY = L.soulsHudY || (chestY - 4);
    for (let i = 0; i < soulVfx.length; i++) {
      const p = soulVfx[i];
      p.t += dt;
      if (p.t < p.expandDur) {
        const u = p.t / Math.max(0.01, p.expandDur);
        const e = 1 - (1 - u) * (1 - u);
        p.x = p.sx + (p.ex - p.sx) * e;
        p.y = p.sy + (p.ey - p.sy) * e;
      } else {
        const u = Math.min(1, (p.t - p.expandDur) / Math.max(0.01, p.flyDur));
        const e = u * u * (3 - 2 * u);
        const tx = p.targetHud ? hudX : chestX;
        const ty = p.targetHud ? hudY : chestY;
        const inv = 1 - e;
        p.x = inv * inv * p.ex + 2 * inv * e * p.cx + e * e * tx;
        p.y = inv * inv * p.ey + 2 * inv * e * p.cy + e * e * ty;
        if (u >= 1 && !p.arrived) {
          p.arrived = true;
          knightRimFlash = Math.min(1, knightRimFlash + 0.36);
          shake = Math.max(shake, 2.4);
          burst(tx, ty, 3, p.col, 72, true);
          if (soulSfxCD <= 0 && typeof SFX.soulAbsorb === 'function') {
            SFX.soulAbsorb(p.idx % 5);
            soulSfxCD = 0.055;
          }
        }
      }
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 9) p.trail.shift();
    }
    soulVfx = soulVfx.filter(p => !p.arrived);
  }

  if (cutIn) {
    cutIn.t += dt;
    if (cutIn.t >= cutIn.dur) cutIn = null;
  }

  const tutPaused = tut.active && tut.step > 0;

  if (foe && foe.burn > 0 && !tutPaused && (state === 'play' || state === 'strike')) {
    foe.burn -= dt;
    foe.hp -= CONFIG.burnDps * st.fi * dt;
    if (Math.random() < dt * 6) burst(L.foeX, L.foeY, 1, '#FF6A3A', 45, true);
    if (foe.hp <= 0) { strike = null; felled(); }
    else if (state === 'play') checkBossPhase2();
  }

  if (state === 'strike' && strike && strike.res === null && !tutPaused) {
    strike.t += dt;
    const b = strike.b[strike.k];
    if (b) {
      const impactT = b.d + b.T;
      // Optional early tension anticipation cue on Feint/Slow wind-ups
      if (!b.cueDone && strike.t >= Math.max(0, b.d - 0.04)) {
        b.cueDone = true;
        if (b.kind === 'feint' || b.kind === 'slow') {
          SFX.parryCue(foe && foe.boss, b.kind);
        }
      }
      // Clair Obscur 0.22s pre-impact runic blade flash + sharp metallic ping
      if (!b.pingDone && strike.t >= Math.max(0, impactT - CONFIG.parryPingLead)) {
        b.pingDone = true;
        b.flashT = 0.22;
        SFX.bladePing(foe && foe.boss, b.kind);
      }
      if (b.flashT > 0) b.flashT = Math.max(0, b.flashT - dt);

      if (strike.t > impactT + strike.blockHalfWin) {
        missBeat('late');
      }
    }
  }

  if (state === 'busy') {
    busyT -= dt;
    if (busyT <= 0 && busyFn) {
      const f = busyFn;
      busyFn = null;
      f();
    }
  }
  if (state === 'dead') deadT += dt;
}

let last = performance.now();
let lastRender = last;
let fpsFrames = 0, fpsAcc = 0, currentFps = 60;

function loop(now) {
  requestAnimationFrame(loop);
  const cap = (typeof GFX !== 'undefined' && GFX.fpsCap) ? GFX.fpsCap : 0;
  if (cap > 0) {
    const interval = 1000 / cap;
    if (now - lastRender < interval - 1.5) return;
  }

  const rawDt = (now - last) / 1000;
  const dt = Math.min(0.05, Math.max(0.0001, rawDt));
  last = now;
  lastRender = now;

  fpsFrames++;
  fpsAcc += rawDt;
  if (fpsAcc >= 0.35) {
    currentFps = Math.max(1, Math.round(fpsFrames / fpsAcc));
    fpsFrames = 0;
    fpsAcc = 0;
  }

  update(dt);
  draw();
}
requestAnimationFrame(loop);
