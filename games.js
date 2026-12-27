{
const LV = { easy: "קל", medium: "בינוני", hard: "קשה" };
/* צלילים – נוצרים בדפדפן, בלי קבצים */
const SND = { ctx: null, on: LS.get("sound", true) };
SND.init = () => { try { if (!SND.ctx) SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (SND.ctx.state === "suspended") SND.ctx.resume(); } catch (e) {} };
SND.tone = (f, d = .12, type = "sine", v = .15, slide = 0) => { if (!SND.on || !SND.ctx) return; try { const c = SND.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, c.currentTime); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), c.currentTime + d); g.gain.setValueAtTime(v, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + d); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + d); } catch (e) {} };
SND.noise = (d = .25, v = .2) => { if (!SND.on || !SND.ctx) return; try { const c = SND.ctx, b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length); const s = c.createBufferSource(), g = c.createGain(); g.gain.value = v; s.buffer = b; s.connect(g).connect(c.destination); s.start(); } catch (e) {} };
SND.fx = { tick: () => SND.tone(660, .08, "square", .08), go: () => SND.tone(880, .3, "square", .1, 220), jump: () => SND.tone(300, .18, "sine", .12, 400), hit: () => { SND.noise(.3, .25); SND.tone(120, .25, "sawtooth", .12, -60); }, step: () => SND.tone(420 + Math.random() * 80, .05, "triangle", .07), win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => SND.tone(f, .25, "triangle", .14), i * 130)), lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => SND.tone(f, .35, "sawtooth", .08), i * 180)), ok: () => { SND.tone(784, .15, "triangle", .14); setTimeout(() => SND.tone(1046, .25, "triangle", .14), 110); }, bad: () => SND.tone(180, .35, "sawtooth", .1, -60), magic: () => [880, 1175, 1568].forEach((f, i) => setTimeout(() => SND.tone(f, .3, "sine", .08), i * 90)) };
document.addEventListener("pointerdown", () => SND.init(), { passive: true });
const muteBtn = () => `<button class="mute icob${SND.on ? "" : " off"}" type="button" aria-label="צליל" aria-pressed="${SND.on}" title="צלילים"><img src="img/it/ui_sound.webp" alt=""></button>`;
document.addEventListener("click", e => { const m = e.target.closest(".mute"); if (m) { SND.on = !SND.on; LS.set("sound", SND.on); document.querySelectorAll(".mute").forEach(b => { b.classList.toggle("off", !SND.on); b.setAttribute("aria-pressed", SND.on); }); } });
const vib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const copyText = async (t, btn) => { try { await navigator.clipboard.writeText(t); btn.textContent = "הועתק ✓"; } catch (e) { btn.textContent = "לא הצלחתי להעתיק"; } };
const fmtT = v => v.toFixed(2) + " שנ'";
/* ===== מוזיקת רקע – נוצרת בדפדפן ===== */
const MUS = { on: LS.get("music", true), timer: 0, nodes: [], out: null, step: 0 };
MUS.stop = () => { clearInterval(MUS.timer); MUS.timer = 0; const c = SND.ctx; if (MUS.out && c) { const o = MUS.out, ns = MUS.nodes; try { o.gain.cancelScheduledValues(c.currentTime); o.gain.setTargetAtTime(0, c.currentTime, .4); } catch (e) {} setTimeout(() => { ns.forEach(n => { try { n.stop(); } catch (e) {} }); try { o.disconnect(); } catch (e) {} }, 1800); } MUS.out = null; MUS.nodes = []; };
/* מנגינה מוקלטת לחידון של ליידי אוב */
MUS.track = { ov: "audio/witch.mp3", fire: "audio/fire.mp3" };
MUS.el = null;
MUS.stopEl = () => { const a = MUS.el; if (!a) return; MUS.el = null; let v = a.volume; const f = setInterval(() => { v = Math.max(0, v - .06); a.volume = v; if (v <= 0) { clearInterval(f); a.pause(); } }, 80); };
MUS.start = mode => {
  MUS.stop(); MUS.stopEl(); MUS.mode = mode; if (!MUS.on) return;
  if (MUS.track[mode]) { const a = new Audio(MUS.track[mode]); a.loop = true; a.volume = 0; MUS.el = a; a.play().then(() => { let v = 0; const f = setInterval(() => { if (MUS.el !== a) return clearInterval(f); v = Math.min(.45, v + .03); a.volume = v; if (v >= .45) clearInterval(f); }, 80); }).catch(() => {}); return; }
  return; /* בטקס האש אין מוזיקה מסונתזת – רק אפקטים */
  SND.init(); const c = SND.ctx; if (!c) return;
  try {
    const out = c.createGain(); out.gain.value = 0; out.gain.setTargetAtTime(mode === "fire" ? .55 : .5, c.currentTime, 1); out.connect(c.destination); MUS.out = out;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = mode === "fire" ? 700 : 420; lp.connect(out);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .08; lg.gain.value = 180; lfo.connect(lg).connect(lp.frequency); lfo.start(); MUS.nodes.push(lfo);
    (mode === "fire" ? [55, 82.41] : [55, 65.41, 82.41]).forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = "sawtooth"; o.frequency.value = f; o.detune.value = (i - 1) * 6; g.gain.value = .045; o.connect(g).connect(lp); o.start(); MUS.nodes.push(o); });
    const scale = [0, 1, 4, 5, 7, 8, 10], root = 220, beat = 60 / (mode === "fire" ? 116 : 64) / 2;
    const note = (t, f, d, v) => { const o = c.createOscillator(), g = c.createGain(); o.type = mode === "fire" ? "triangle" : "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); };
    const drum = (t, v) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(38, t + .18); g.gain.setValueAtTime(v * .5, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g).connect(out); o.start(t); o.stop(t + .3); };
    const PAT = mode === "fire" ? [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 6, 7, 6, 4, 2] : [0, 4, 7, 4, 2, 5, 9, 5];
    let t = c.currentTime + .15; MUS.step = 0;
    MUS.timer = setInterval(() => {
      while (t < c.currentTime + .5) {
        const s = MUS.step++;
        if (mode === "fire") { if (s % 4 === 0) drum(t, 1); if (s % 8 === 6) drum(t, .45); }
        if (mode === "fire" || s % 2 === 0) { const deg = PAT[s % PAT.length] + (Math.floor(s / 32) % 2 ? 2 : 0); note(t, root * Math.pow(2, (scale[deg % 7] + 12 * Math.floor(deg / 7)) / 12), beat * (mode === "fire" ? 1.6 : 4), mode === "fire" ? .045 : .05); }
        t += beat;
      }
    }, 120);
  } catch (e) {}
};
const musBtn = () => `<button class="mus icob${MUS.on ? "" : " off"}" type="button" aria-label="מוזיקה" aria-pressed="${MUS.on}" title="מוזיקת רקע"><img src="img/it/ui_music.webp" alt=""></button>`;
window.MUS = MUS; window.SND = SND; window.muteBtn = muteBtn; window.musBtn = musBtn;
document.addEventListener("click", e => {
  const m = e.target.closest(".mus"); if (m) { MUS.on = !MUS.on; LS.set("music", MUS.on); document.querySelectorAll(".mus").forEach(b => { b.classList.toggle("off", !MUS.on); b.setAttribute("aria-pressed", MUS.on); }); if (MUS.on && MUS.want) MUS.start(MUS.want); else { MUS.stop(); MUS.stopEl(); } }
  if (e.target.closest(".mute") && SND.on) { SND.init(); setTimeout(() => SND.fx.ok(), 30); }
});
MUS.play = mode => { MUS.want = mode; MUS.start(mode); };
MUS.halt = () => { MUS.want = null; MUS.stop(); MUS.stopEl(); };
addEventListener("hashchange", () => { if (location.hash.split("?")[0] !== "#quest") MUS.halt(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) { MUS.stop(); MUS.stopEl(); } else if (MUS.want) MUS.start(MUS.want); });

/* ===== תגים והישגים ===== */
const BADGES = [
  ["fire_first", "🔥", "עבר/ה את הטקס", "סיום ראשון של טקס האש"],
  ["fire_clean", "🛡️", "בלי כווייה", "מסלול שלם בלי אף פגיעה"],
  ["fire_gold", "🥇", "מדליית זהב", "סיום בזמן זהב ובלי פגיעה"],
  ["fire_hard", "💀", "לוחם/ת תופת", "עבר/ה את הטקס ברמה קשה"],
  ["fire_levels", "⛰️", "כל הרמות", "סיים/ה קל, בינוני וקשה"],
  ["fire_dist", "🧭", "ארבעת המחוזות", "סיים/ה מסלול בכל ארבעת המחוזות"],
  ["fire_daily", "📅", "אתגר היום", "סיים/ה אתגר יומי"],
  ["quiz_first", "🔮", "נבואה ראשונה", "סיים/ה חידון של ליידי אוב"],
  ["quiz_perfect", "✨", "עשר מתוך עשר", "כל התשובות בחידון נכונות"],
  ["quiz_streak", "⚡", "רצף של 5", "5 תשובות נכונות ברציפות"],
  ["quiz_nohint", "🧠", "בלי רמזים", "חידון מושלם בלי רמז מהאבנים"],
  ["quiz_levels", "📜", "כל עומקי הנבואה", "סיים/ה חידון בשלוש הרמות"],
  ["quiz_books", "📚", "בקיא/ית בספרים", "חידון לכל אחד משלושת הספרים"]
];
const BG = { get: () => LS.get("badges", {}), has: id => !!BG.get()[id] };
const addSet = (key, v) => { const a = LS.get(key, []); if (!a.includes(v)) { a.push(v); LS.set(key, a); } return a; };
function award(id) {
  const b = BG.get(); if (b[id]) return false; b[id] = Date.now(); LS.set("badges", b); window.addXP && addXP(40, "תג");
  const d = BADGES.find(x => x[0] === id); if (!d) return true;
  const t = document.createElement("div"); t.className = "toast"; t.innerHTML = `<span class="ti">${d[1]}</span><div><b>${gx("תג חדש!")}</b><br>${esc(gx(d[2]))}</div>`;
  document.body.appendChild(t); requestAnimationFrame(() => t.classList.add("on")); setTimeout(() => { t.classList.remove("on"); setTimeout(() => t.remove(), 500); }, 3600);
  SND.fx.magic(); document.querySelectorAll(".badgebox").forEach(el => el.innerHTML = badgeShelf(el.dataset.f)); return true;
}
function badgeShelf(f) {
  const b = BG.get(), list = BADGES.filter(x => !f || x[0].startsWith(f)), n = list.filter(x => b[x[0]]).length;
  return `<h3>תגים והישגים <small>${n}/${list.length}</small></h3><div class="badges">${list.map(x => `<div class="bdg ${b[x[0]] ? "got" : ""}" title="${esc(gx(x[3]))}"><span>${b[x[0]] ? x[1] : "🔒"}</span><b>${esc(gx(x[2]))}</b><i>${esc(gx(x[3]))}</i></div>`).join("")}</div>`;
}
window.badgeShelf = badgeShelf;

/* ===== אקראיות קבועה לאתגר היומי ===== */
const dayKey = () => { const d = new Date(); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0"); };
const seeded = str => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } let a = h >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };


async function drawBoard(el, game, level, better, fmt, title, pre = "", fixed = false) {
  el.innerHTML = `<h3>${title}</h3>${fixed ? "" : `<div class="tabs">${Object.keys(LV).map(k => `<button data-l="${k}" class="${k === level ? "on" : ""}">${LV[k]}</button>`).join("")}</div>`}<div class="bt">טוען...</div>`;
  el.querySelectorAll(".tabs button").forEach(b => b.onclick = () => drawBoard(el, game, b.dataset.l, better, fmt, title, pre));
  const { rows, shared } = await loadBoard(game, pre + level, better);
  el.querySelector(".bt").innerHTML = rows.length ? `<table><thead><tr><th>#</th><th>שם</th><th style="text-align:left">${better === "low" ? "זמן" : "ניקוד"}</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.me ? "me" : ""}"><td>${i + 1}</td><td><button class="plink" data-player="${esc(r.id || "")}" data-pname="${esc(r.name)}">${esc(r.name)}</button></td><td class="num">${esc(fmt(r.value))}</td></tr>`).join("")}</tbody></table>
   <div class="note">${shared ? "טבלת שיאים משותפת לכל השחקנים." : "טבלת השיאים של המכשיר הזה."}</div>` : `<p class="note">עדיין אין שיאים כאן. היו הראשונים!</p>`;
}
window.drawBoard = drawBoard;

/* ============ טקס האש ============ */
const SPR = {}; ["log","hurdle","wall","net","ladder","rope","rings","stumps","tires"].forEach(n => { const i = new Image(); i.src = "img/o_" + n + ".png"; SPR[n] = i; });
/* 30 המתקנים מלוח "משחק טקס האש" */
const OBN = { spears: "שער החניתות", barrels: "מעגל החביות", wheelbridge: "גשר הגלגלים", spiderweb: "רשת העכביש", rings5: "מעבר הלולאות", firebeam: "קורת האש", ropewall: "חומת החבלים", stakes: "שדה היתדות", swing: "נדנדת הגיבור", horns: "שער הקרניים", stakemaze: "מבוך החניתות", wolfbeams: "מעבר הזאבים", rings6: "טבעות העוצמה", tirehill: "גבעת הגלגלים", firegate: "שער האש", shields: "מנהרת המגינים", chainbridge: "גשר השרשראות", tower: "טיפוס מגדל", climbwall: "קיר המשולב", monkeybars: "סולם אופקי", stumpsroad: "דרך הבולים", torchcircle: "מעגל הלפידים", rivercross: "חציית הנחל", bigwheels: "גלגלי ענק", slopenet: "קיר הרשת המשופע", hangbarrels: "מעבר החביות התלויות", ringsladder: "מסלול הלולאות המשולב", shakybridge: "גשר הקרשים הרופף", oakgate: "שער האלונים", oathpillars: "עמודי השבועה" };
Object.keys(OBN).forEach(n => { const i = new Image(); i.src = "img/ob/" + n + ".webp"; SPR[n] = i; });
const KINDS = {
  dodge: { sprites: ["barrels", "stakes", "tirehill", "bigwheels", "torchcircle", "oathpillars", "stumpsroad", "spears"], how: "← →", txt: "חביות, יתדות, גלגלים ולפידים – עברו נתיב" },
  jump: { sprites: ["wolfbeams", "firebeam", "wheelbridge", "log"], how: "↑", txt: "קורות נמוכות וגשר הגלגלים – קפצו" },
  duck: { sprites: ["firegate", "horns", "oakgate", "monkeybars", "shields"], how: "↓", txt: "שערים בוערים ומנהרות – התכופפו וזחלו" },
  climb: { sprites: ["wall", "ropewall", "climbwall", "slopenet", "tower", "spiderweb", "stakemaze"], how: "↑ ↑ ↑", txt: "חומות, רשתות ומגדל – לחיצות מהירות כדי לטפס" },
  swing: { sprites: ["rings5", "rings6", "ringsladder", "swing", "hangbarrels", "chainbridge", "rivercross", "shakybridge"], how: "← → ← →", txt: "טבעות, נדנדות וגשרים רופפים – לחיצות לסירוגין כדי לעבור" }
};
const CFG = {
  easy: { len: 560, v: 12, gap: [34, 46], press: 6, w: { dodge: 4, jump: 3, duck: 2, climb: 1, swing: .6 } },
  medium: { len: 760, v: 14, gap: [26, 36], press: 9, w: { dodge: 4, jump: 3, duck: 2.5, climb: 1.3, swing: 1 } },
  hard: { len: 960, v: 16, gap: [19, 27], press: 12, w: { dodge: 4, jump: 3, duck: 3, climb: 1.8, swing: 1.3 } }
};
/* מסלולים לפי מחוז – כמו בספר: לרוחב במערב, לגובה בצפון, חבלים תלויים במזרח, מחילות בדרום */
const DIST = {
  all: { n: "מסלול מעורב", d: "כל המתקנים, לילה בקיבוץ", w: null, theme: "night" },
  west: { n: "מחוז מערב", d: "אתגר לרוחב – זינוק בין נתיבים מול הים", w: { dodge: 6, jump: 2.5, duck: 1, climb: .3, swing: .3 }, theme: "sea" },
  north: { n: "מחוז צפון", d: "אתגר לגובה – קירות, רשתות וסולמות בשלג", w: { dodge: 1.4, jump: 2.4, duck: .6, climb: 3.6, swing: .5 }, theme: "snow" },
  east: { n: "מחוז מזרח", d: "חבלים תלויים בין עצי המלח", w: { dodge: 1.2, jump: 1, duck: 3.4, climb: .3, swing: 3.2 }, theme: "salt" },
  south: { n: "מחוז דרום", d: "מחילות – זחילה במנהרות חשוכות", w: { dodge: 3, jump: 1.2, duck: 4.6, climb: .2, swing: .3 }, theme: "tunnel" }
};
const TH = {
  night: { sky: ["#050816", "#1a2448"], g: ["#2a1a0e", "#4a2c14"], rail: "#2a2018" },
  sea: { sky: ["#1b0d2e", "#ff8a4a"], g: ["#5a3d22", "#8a6234"], rail: "#3a2a1a" },
  snow: { sky: ["#0a1430", "#4a6590"], g: ["#7d8aa0", "#c9d3e0"], rail: "#55627a" },
  salt: { sky: ["#14060f", "#4a1626"], g: ["#3a2016", "#5a2e1c"], rail: "#2a1410" },
  tunnel: { sky: ["#020101", "#0d0806"], g: ["#1e140b", "#3a2614"], rail: "#120c07" }
};
window.dailyInfo = () => { const k = dayKey(), r = seeded("dist" + k), d = ["west", "north", "east", "south"][Math.floor(r() * 4)], l = ["medium", "medium", "hard"][Math.floor(r() * 3)]; return { k, dist: d, name: DIST[d].n, desc: DIST[d].d, level: LV[l], theme: DIST[d].theme }; };
window.badgeCount = () => { const b = BG.get(); return [BADGES.filter(x => b[x[0]]).length, BADGES.length]; };
const FILTER_OK = (() => { try { const c = document.createElement("canvas").getContext("2d"); c.filter = "blur(1px)"; return c.filter === "blur(1px)"; } catch (e) { return false; } })();
let fireBuilt = false;
window.initFire = () => {
  if (fireBuilt) return; fireBuilt = true;
  const V = $("#v-fire");
  V.innerHTML = `<div class="band"><div class="wrap">
   <div class="sect-h"><div><div class="eyebrow">משחק · אתגר החניכה</div><h2>טקס האש</h2><p class="lead">המסלול עולה באש. יש לך שתי דקות. רק מי שאמיץ, בטוח ומאמין יעבור.</p></div></div>
   <div class="gamebox"><div>
    <div class="stage" id="stage"><canvas id="fc" width="800" height="500"></canvas>
     <div class="gtools"><button class="gpause" type="button" aria-label="השהיה">⏸</button><button class="ghint" type="button" aria-label="חצי עזרה" title="להציג תמיד את החץ שצריך ללחוץ"></button>${muteBtn()}${musBtn()}<button class="gfull" type="button" aria-label="מסך מלא">⛶</button></div>
     <div class="ov" id="fov"></div></div>
    <p class="khint">מקלדת: חצים לתנועה · P או Esc להשהיה. בטלפון: החלקה על המסך או הכפתורים.</p>
    <div class="pad" aria-label="מקשי שליטה"><button class="u" data-k="ArrowUp" aria-label="למעלה">▲</button><button class="r" data-k="ArrowRight" aria-label="ימינה">▶</button><button class="d" data-k="ArrowDown" aria-label="למטה">▼</button><button class="l" data-k="ArrowLeft" aria-label="שמאלה">◀</button></div>
    <h3 style="margin:28px 0 12px;font-size:32px">מתקני המסלול</h3>
    <div class="obsgrid">${Object.entries(KINDS).map(([k, v]) => `<div class="card"><img class="ob3d" data-kind="${k}" alt="${esc(v.txt)}"><div class="k" style="color:var(--ember2);font-size:24px;direction:ltr;text-align:right">${v.how}</div><p style="margin:0;font-size:15px">${v.txt}</p><p class="note" style="margin:6px 0 0;font-size:13px">${v.sprites.filter(s => OBN[s]).map(s => OBN[s]).join(" · ")}</p></div>`).join("")}</div>
   </div><div class="side"><aside class="board" id="fboard"></aside><aside class="board badgebox" data-f="fire" id="fbdg"></aside></div></div></div></div>`;
  $("#fbdg").innerHTML = badgeShelf("fire");
  let level = "easy", mode = LS.get("fire_mode_next", "classic"), dist = "all"; LS.set("fire_mode_next", "classic");
  const today = () => { const k = dayKey(), r = seeded("dist" + k); return { k, dist: ["west", "north", "east", "south"][Math.floor(r() * 4)], level: ["medium", "medium", "hard"][Math.floor(r() * 3)] }; };
  const curDist = () => mode === "daily" ? today().dist : dist, curLevel = () => mode === "daily" ? today().level : level;
  const bkey = () => mode === "daily" ? "d" + today().k : (dist === "all" ? "" : dist + "_") + level;
  const board = () => mode === "daily" ? drawBoard($("#fboard"), "fire", "d" + today().k, "low", fmtT, "טבלת האתגר היומי", "", true) : drawBoard($("#fboard"), "fire", level, "low", fmtT, dist === "all" ? "שיאי טקס האש" : "שיאי " + DIST[dist].n, dist === "all" ? "" : dist + "_");
  const ov = $("#fov");
  const intro = () => {
    ov.classList.remove("hide"); stage.classList.remove("playing");
    ov.innerHTML = `<div class="in"><details class="rules" ${LS.get("fire_seen", false) ? "" : "open"}><summary><img src="img/card_torch.webp" alt="" class="rulesemb"><h3 class="k" style="font-size:32px">דף ההסברים – אתגר טקס האש</h3></summary>
     <ol><li>המסלול עשוי מתקני עץ – והוא בוער. שעון החול מתהפך: <b>שתי דקות</b>.</li>
     <li><kbd>→</kbd> <kbd>←</kbd> – לעבור נתיב ולהתחמק מזרדים בוערים, גדמים וצמיגים.</li>
     <li><kbd>↑</kbd> – לקפוץ מעל קורה. מול קיר, רשת או סולם – <b>לחיצות מהירות</b> על <kbd>↑</kbd>.</li>
     <li><kbd>↓</kbd> – להתכופף מתחת לחבל הבוער.</li>
     <li>טבעות תלויות – <kbd>←</kbd> <kbd>→</kbd> לסירוגין, מהר.</li>
     <li>כל כווייה או מעידה עולה בזמן. מי שלא מסיים בתוך שתי דקות – לא עובר את הטקס.</li></ol>
     <p style="margin:0">"כוח, אומץ, ביטחון, אמונה."</p></details>
     ${playerBlock()}
     <div class="modes"><button data-m="classic" class="${mode === "classic" ? "on" : ""}">מסלול חופשי</button><button data-m="daily" class="${mode === "daily" ? "on" : ""}">📅 אתגר יומי</button></div>
     <div id="fsel"></div>
     <p class="pbline" id="fpb"></p>
     <button class="btn fire" id="fgo">התחלת הטקס</button></div>`;
    const sel = () => {
      const T = today();
      $("#fsel").innerHTML = mode === "daily"
        ? `<div class="daily"><b>האתגר של היום: ${DIST[T.dist].n} · רמה ${LV[T.level]}</b><span>${DIST[T.dist].d}. המסלול זהה לכל השחקנים ומתחלף בחצות.${LS.get("dtries_" + T.k, 0) ? ` ניסיונות היום: ${LS.get("dtries_" + T.k, 0)}` : ""}</span></div>`
        : `<div class="dists">${Object.entries(DIST).map(([k, d]) => `<button data-d="${k}" class="${k === dist ? "on" : ""}"><b>${d.n}</b></button>`).join("")}</div><p class="dsel">${DIST[dist].d}</p>
           <div class="diff">${Object.keys(LV).map(k => `<button data-l="${k}" class="${k === level ? "on" : ""}">${LV[k]}</button>`).join("")}</div>`;
      $("#fsel").querySelectorAll(".diff button").forEach(b => b.onclick = () => { level = b.dataset.l; sel(); board(); });
      $("#fsel").querySelectorAll(".dists button").forEach(b => b.onclick = () => { dist = b.dataset.d; sel(); board(); preview(); });
      $("#fpb").textContent = pbText();
    };
    ov.querySelectorAll(".modes button").forEach(b => b.onclick = () => { mode = b.dataset.m; ov.querySelectorAll(".modes button").forEach(x => x.classList.toggle("on", x === b)); sel(); board(); preview(); });
    sel();
    $("#fgo").onclick = () => { if (!ensurePlayer(ov)) return; SND.init(); stage.scrollIntoView({ behavior: "smooth", block: "start" }); start(); };
  };
  board();

  const pbText = () => { const v = LS.get("pb_fire_" + bkey(), null); return v ? `השיא האישי שלך כאן: ${v.toFixed(2)} שנ'` : ""; };
  const c = $("#fc"), x = c.getContext("2d"), stage = $("#stage");
  let W = 800, H = 500, HY = 175, CX = 400, LANE = 250;
  const layout = () => { const tall = stage.clientWidth < 600 && innerHeight > innerWidth; W = tall ? 600 : 800; H = tall ? 760 : 500; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } HY = H * .35; CX = W / 2; LANE = W * .31; stage.style.aspectRatio = W + "/" + H; };
  layout(); new ResizeObserver(layout).observe(stage); addEventListener("orientationchange", () => setTimeout(layout, 300));
  const togglePause = () => { if (!S || S.done || S.count) return; if (S.paused) { S.t0 += performance.now() - S.pauseAt; S.paused = false; MUS.start("fire"); } else { S.paused = true; S.pauseAt = performance.now(); MUS.stop(); } };
  stage.querySelector(".gpause").onclick = togglePause;
  const gf = stage.querySelector(".gfull"); if (!document.fullscreenEnabled) gf.remove(); else gf.onclick = async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await stage.requestFullscreen(); } catch (e) { gf.remove(); } };
  let HINTS = LS.get("fire_hints", true);
  const gh = stage.querySelector(".ghint"), ghSet = () => { gh.textContent = HINTS ? "⬆️" : "⬆̸"; gh.setAttribute("aria-pressed", HINTS); gh.title = HINTS ? "חצי עזרה: פועל – לחיצה לכיבוי" : "חצי עזרה: כבוי – לחיצה להפעלה"; };
  ghSet(); gh.onclick = () => { HINTS = !HINTS; LS.set("fire_hints", HINTS); ghSet(); };
  let S = null, raf = 0, last = 0;
  let R = Math.random;
  const rnd = (a, b) => a + R() * (b - a);
  const any = a => a[Math.floor(R() * a.length)];
  const pick = w => { let t = R() * Object.values(w).reduce((a, b) => a + b); for (const k in w) { t -= w[k]; if (t <= 0) return k; } return "dodge"; };
  function start() {
    const lv = curLevel(), ds = curDist(), D = DIST[ds], k = Object.assign({}, CFG[lv], D.w ? { w: D.w } : {}), obs = [];
    R = mode === "daily" ? seeded("track" + today().k) : Math.random;
    LS.set("fire_seen", true);
    if (mode === "daily") LS.set("dtries_" + today().k, LS.get("dtries_" + today().k, 0) + 1);
    for (let at = 40; at < k.len - 15; at += rnd(k.gap[0], k.gap[1])) {
      const t = pick(k.w);
      if (t === "dodge") { const n = lv !== "easy" && R() < (lv === "hard" ? .55 : .3) ? 2 : 1; [-1, 0, 1].sort(() => R() - .5).slice(0, n).forEach(l => obs.push({ at, t, lane: l, sp: any(KINDS.dodge.sprites) })); }
      else obs.push({ at, t, sp: any(KINDS[t].sprites) });
    }
    const P = window.getPerks ? getPerks() : {};
    k.v *= (P.speed || 1); k.pressClimb = Math.max(3, Math.round(k.press * (P.climb || 1))); k.pressSwing = Math.max(3, Math.round(k.press * (P.swing || 1)));
    const base = k.len / (k.v / (P.speed || 1)) + obs.filter(o => o.t === "climb" || o.t === "swing").length * k.press * .14;
    R = Math.random;
    S = { k, obs, base, P, limit: 120 + (P.time || 0), shield: P.shield || 0, penM: P.pen || 1, lv, dist: ds, theme: D.theme, key: bkey(), daily: mode === "daily", pos: 0, v: 0, lane: 0, lx: 0, jump: 0, duck: 0, climb: 0, wall: null, lastSide: "", t0: 0, count: performance.now() + 2400, lastTick: 4, pen: 0, msg: "", msgT: 0, hurt: 0, sparks: [], done: false, hits: 0 };
    ov.classList.add("hide"); stage.classList.add("playing"); cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); MUS.play("fire");
  }
  const say = (m, t = 1.1) => { S.msg = m; S.msgT = t; };
  const spark = () => S.sparks.push(...Array.from({ length: 4 }, () => ({ x: rnd(300, 500), y: rnd(250, 400), vx: rnd(-1.5, 1.5), vy: rnd(-3, -1), l: 1 })));
  function key(k) {
    if (!S || S.done || S.count || S.paused) return;
    if (S.wall) {
      if (S.wall.t === "climb" && k === "ArrowUp") { S.climb++; spark(); SND.fx.step(); }
      if (S.wall.t === "swing" && (k === "ArrowLeft" || k === "ArrowRight") && k !== S.lastSide) { S.lastSide = k; S.climb++; spark(); SND.fx.step(); }
      return;
    }
    if (k === "ArrowLeft") S.lane = Math.min(1, S.lane + 1);
    if (k === "ArrowRight") S.lane = Math.max(-1, S.lane - 1);
    if (k === "ArrowUp" && S.jump <= 0 && S.duck <= 0) { S.jump = .62 * (S.P.jump || 1); SND.fx.jump(); }
    if (k === "ArrowDown" && S.jump <= 0) S.duck = .7 * (S.P.duck || 1);
  }
  addEventListener("keydown", e => {
    if (!$("#v-fire").classList.contains("on") || !S || S.done) return;
    if (e.key.startsWith("Arrow")) { e.preventDefault(); if (!e.repeat) key(e.key); }
    if (e.key === "p" || e.key === "P" || e.key === "Escape" || e.key === "פ") { e.preventDefault(); togglePause(); }
  });
  $("#v-fire").querySelectorAll(".pad button").forEach(b => b.addEventListener("pointerdown", e => { e.preventDefault(); key(b.dataset.k); }));
  let sx = 0, sy = 0;
  $("#stage").addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; });
  $("#stage").addEventListener("pointerup", e => { const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) { if (S && S.wall && S.wall.t === "climb") key("ArrowUp"); return; } key(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "ArrowRight" : "ArrowLeft") : (dy < 0 ? "ArrowUp" : "ArrowDown")); });

  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const s = S;
    if (s.count) {
      const n = Math.ceil((s.count - now) / 800);
      if (n !== s.lastTick) { s.lastTick = n; n > 0 ? SND.fx.tick() : SND.fx.go(); }
      draw(now, 0); bigText(n > 0 ? String(n) : "!רוץ");
      if (now >= s.count) { s.count = 0; s.t0 = now; }
      raf = requestAnimationFrame(loop); return;
    }
    if (s.paused) { draw(now, (s.pauseAt - s.t0) / 1000 + s.pen); bigText("השהיה", "P / Esc / ⏸ להמשך"); raf = requestAnimationFrame(loop); return; }
    const el = (now - s.t0) / 1000 + s.pen;
    if (!s.wall) s.v = Math.min(s.k.v, s.v + s.k.v * 1.6 * dt);
    s.jump = Math.max(0, s.jump - dt); s.duck = Math.max(0, s.duck - dt); s.msgT -= dt; s.hurt = Math.max(0, s.hurt - dt);
    s.lx += (s.lane - s.lx) * Math.min(1, dt * 12);
    if (s.wall) {
      if (s.climb >= (s.wall.t === "climb" ? s.k.pressClimb : s.k.pressSwing)) { s.wall.passed = true; s.wall = null; s.climb = 0; s.lastSide = ""; s.v = s.k.v * .6; say("עברת!", .7); }
    } else s.pos += s.v * dt;
    for (const o of s.obs) {
      if (o.passed) continue;
      const d = o.at - s.pos;
      if ((o.t === "climb" || o.t === "swing") && d < 1.2) { s.pos = o.at - 1.2; s.v = 0; if (s.wall !== o) { s.wall = o; s.climb = 0; say(o.t === "climb" ? "לחצו ↑ מהר כדי לטפס!" : "← → לסירוגין כדי להתנדנד!", 1.5); } continue; }
      if (!o.told && d < 14 && OBN[o.sp]) { o.told = 1; if (s.msgT <= 0) say(OBN[o.sp], .9); }
      if (d < .3) {
        o.passed = true;
        const hitT = (o.t === "dodge" && Math.round(s.lx) === o.lane) || (o.t === "jump" && s.jump <= 0) || (o.t === "duck" && s.duck <= 0);
        if (hitT && s.shield > 0) { s.shield--; say("🛡 המגן ספג את הפגיעה!"); SND.fx.step(); continue; }
        if (o.t === "dodge" && Math.round(s.lx) === o.lane) { const p = 2 * s.penM * (o.sp === "fire" || o.sp === "torchcircle" ? (s.P.fireRes || 1) : 1); s.pen += p; s.hurt = .6; s.hits++; SND.fx.hit(); vib(80); say((o.sp === "fire" || o.sp === "torchcircle" ? "נכווית! " : "נתקלת! ") + "‎+" + p.toFixed(1) + " שנ'"); }
        if (o.t === "jump" && s.jump <= 0) { s.pen += 1.5 * s.penM; s.v = 2; s.hurt = .5; s.hits++; SND.fx.hit(); vib(80); say("מעדת על הקורה! ‎+1.5 שנ'"); }
        if (o.t === "duck" && s.duck <= 0) { s.pen += 2 * s.penM; s.v = 2; s.hurt = .6; s.hits++; SND.fx.hit(); vib(80); say("השער הבוער פגע בך! ‎+" + (2 * s.penM).toFixed(1) + " שנ'"); }
      }
    }
    draw(now, el);
    if (s.pos >= s.k.len) return finish(el, true);
    if (el >= s.limit) return finish(s.limit, false);
    raf = requestAnimationFrame(loop);
  }
  const bigText = (t, sub) => { x.save(); x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(0, 0, W, H); x.textAlign = "center"; x.font = `${Math.round(W / 6)}px Kishuf, Assistant`; x.fillStyle = "#ffd27a"; x.strokeStyle = "#000"; x.lineWidth = 8; x.strokeText(t, W / 2, H / 2); x.fillText(t, W / 2, H / 2); if (sub) { x.font = "22px Assistant"; x.fillStyle = "#fff"; x.fillText(sub, W / 2, H / 2 + 50); } x.restore(); };
  const proj = (d, lane) => { const sc = 7 / (7 + Math.max(d, -0.9)); return { y: HY + (H - HY) * sc, x: CX - lane * LANE * sc, s: sc }; };
  /* אש חלקיקית: לשונות אש עולות, ליבה לבנה־צהובה, זוהר וגיצים */
  const FL = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const q = c.getContext("2d"); const g = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,230,1)"); g.addColorStop(.25, "rgba(255,210,90,.95)"); g.addColorStop(.55, "rgba(255,110,20,.55)"); g.addColorStop(1, "rgba(200,30,0,0)"); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return c; })();
  const FLR = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const q = c.getContext("2d"); const g = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,120,30,.9)"); g.addColorStop(.5, "rgba(190,40,10,.45)"); g.addColorStop(1, "rgba(80,10,0,0)"); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return c; })();
  const GLOW = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const q = c.getContext("2d"); const g = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,140,40,.45)"); g.addColorStop(1, "rgba(255,80,0,0)"); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return c; })();
  /* לשון אש: טיפה מתחדדת עם מעבר צבע לבן־צהוב → כתום → אדום, מטושטשת מראש */
  const TONGUE = [0, 1, 2].map(v => { const c = document.createElement("canvas"); c.width = 64; c.height = 128; const q = c.getContext("2d");
    if (FILTER_OK) q.filter = "blur(3px)";
    const g = q.createLinearGradient(0, 8, 0, 124);
    g.addColorStop(0, "rgba(150,20,0,0)"); g.addColorStop(.3, "rgba(230,60,5,.55)"); g.addColorStop(.6, "rgba(255,140,25,.85)"); g.addColorStop(.85, "rgba(255,215,110,.95)"); g.addColorStop(1, "rgba(255,245,215,1)");
    q.fillStyle = g; const bend = (v - 1) * 9; q.beginPath(); q.moveTo(32 + bend, 8);
    q.bezierCurveTo(40 + bend, 40, 56, 66, 54, 92); q.bezierCurveTo(52, 116, 12, 116, 10, 92); q.bezierCurveTo(8, 66, 24 + bend, 40, 32 + bend, 8); q.fill(); return c; });
  const SMOKE = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const q = c.getContext("2d"); const g = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(40,32,28,.5)"); g.addColorStop(1, "rgba(40,32,28,0)"); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return c; })();
  const nz = (t, k) => Math.sin(t * 1.7 + k) * .5 + Math.sin(t * 3.3 + k * 2.1) * .3 + Math.sin(t * 7.1 + k * .7) * .2;
  function flame(px, py, w, h, t, n) {
    if (w < 1.5) return;
    const seed = ((n || 12) * 13.7) % 100, T = t / 1000;
    n = Math.max(5, Math.min(16, Math.round((n || 12) * Math.min(1, w / 40) + 5)));
    const ga = x.globalAlpha;
    x.save();
    /* עשן כהה מעל הלהבה */
    if (w > 10) for (let i = 0; i < 4; i++) { const ph = (T * .35 + i / 4 + seed * .01) % 1, r = w * (.35 + ph * .9);
      x.globalAlpha = (1 - ph) * .35 * ga * Math.min(1, ph * 4); x.drawImage(SMOKE, px + nz(T * .6, i * 3 + seed) * w * .5 - r, py - h * (1 + ph * 1.3) - r, r * 2, r * 2); }
    x.globalCompositeOperation = "lighter";
    const fl = .85 + .15 * nz(T * 2.2, seed);
    x.globalAlpha = .55 * ga * fl; x.drawImage(GLOW, px - w * 1.7, py - h * 1.0, w * 3.4, h * 1.5);
    for (let i = 0; i < n; i++) {
      const sp = 1.15 + (i % 4) * .22, ph = (T * sp + i / n + seed * .013) % 1;
      const sway = nz(T * 1.3 + ph * .8, i * 1.9 + seed) * w * .22 * (.3 + ph);
      const ww = w * (.62 - ph * .38) * (.8 + .2 * Math.sin(i * 2.3 + seed)), hh = h * (.55 + .35 * (1 - ph)) * (.85 + .15 * nz(T * 4, i));
      const fx = px + (((i * 37) % 11) / 11 - .5) * w * .7 * (1 - ph * .6) + sway, fy = py - ph * h * .55;
      x.globalAlpha = Math.min(1, (1 - ph) * 1.6) * Math.min(1, ph * 6 + .25) * .8 * ga;
      x.drawImage(TONGUE[i % 3], fx - ww / 2, fy - hh, ww, hh);
    }
    /* ליבה בהירה בבסיס */
    x.globalAlpha = .75 * ga * fl; x.drawImage(TONGUE[1], px - w * .28, py - h * .45, w * .56, h * .5);
    x.globalAlpha = ga;
    for (let i = 0; i < 4; i++) { const ph = (T * 1.1 + i / 4 + seed * .37) % 1; x.fillStyle = `rgba(255,${200 - ph * 120 | 0},70,${(1 - ph) * .9})`; const r = Math.max(1, w / 50);
      x.fillRect(px + nz(T * 2 + i, i * 5 + seed) * w * .8, py - h * (.5 + ph * 1.4), r * 2, r * 2); }
    x.restore();
  }
  function sprite(name, cx, by, w, maxH) {
    const im = SPR[name]; if (!im || !im.complete || !im.naturalWidth) return { h: 0 };
    let h = w * im.naturalHeight / im.naturalWidth; if (maxH && h > maxH) { w *= maxH / h; h = maxH; }
    x.drawImage(im, cx - w / 2, by - h, w, h); return { h, w };
  }
  /* ---------- מכשולים בתלת־ממד: גאומטריה אמיתית שמוקרנת על המסלול ---------- */
  const P3 = (d, l, h) => { const sc = 7 / (7 + Math.max(d, -0.9)); return { x: CX - l * LANE * sc, y: HY + (H - HY) * sc - h * sc, s: sc }; };
  const shade = (c, k) => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
  const WOOD = [118, 74, 40], DARK = [70, 44, 26], STONE = [128, 118, 104], IRON = [70, 70, 78], ROPE = [190, 160, 110];
  const poly = (pts, fill, line) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)); x.closePath(); x.fillStyle = fill; x.fill(); if (line) { x.strokeStyle = line; x.lineWidth = 1; x.stroke(); } };
  /* קופסה: d0 קדמי, d1 אחורי, l0..l1 לרוחב, h0..h1 לגובה */
  function box(d0, d1, l0, l1, h0, h1, c, planks) {
    const lo = Math.min(l0, l1), hi = Math.max(l0, l1);
    const F = (d, l, h) => P3(d, l, h);
    if (hi < 0) poly([F(d0, hi, h0), F(d1, hi, h0), F(d1, hi, h1), F(d0, hi, h1)], shade(c, .62));
    if (lo > 0) poly([F(d0, lo, h0), F(d1, lo, h0), F(d1, lo, h1), F(d0, lo, h1)], shade(c, .62));
    if (F(d1, 0, h1).y < F(d0, 0, h1).y) poly([F(d0, lo, h1), F(d0, hi, h1), F(d1, hi, h1), F(d1, lo, h1)], shade(c, 1.22));
    const a = F(d0, hi, h1), b = F(d0, lo, h0), g = x.createLinearGradient(0, a.y, 0, b.y); g.addColorStop(0, shade(c, 1.05)); g.addColorStop(1, shade(c, .72));
    poly([F(d0, lo, h0), F(d0, hi, h0), F(d0, hi, h1), F(d0, lo, h1)], g, "rgba(0,0,0,.35)");
    if (planks) { x.strokeStyle = "rgba(30,15,5,.45)"; x.lineWidth = Math.max(1, 2 * a.s); for (let h = h0 + planks; h < h1; h += planks) { const p = F(d0, lo, h), q = F(d0, hi, h); x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); } }
  }
  /* גליל עומד (חבית, עמוד, גדם) */
  function cylV(d, l, rl, rd, h, c, hoops) {
    const b = P3(d, l, 0), tp = P3(d, l, h), xl = P3(d, l + rl, 0).x, xr = P3(d, l - rl, 0).x, w = (xr - xl) / 2;
    const tf = P3(d - rd, l, h).y, tb = P3(d + rd, l, h).y, ry = Math.max(1, (tf - tb) / 2), bry = Math.max(1, (P3(d - rd, l, 0).y - P3(d + rd, l, 0).y) / 2);
    const g = x.createLinearGradient(xl, 0, xr, 0); g.addColorStop(0, shade(c, .5)); g.addColorStop(.35, shade(c, 1.15)); g.addColorStop(1, shade(c, .45));
    x.fillStyle = g; x.beginPath(); x.moveTo(xl, tp.y); x.lineTo(xl, b.y); x.ellipse(b.x, b.y, w, bry, 0, Math.PI, 0, true); x.lineTo(xr, tp.y); x.closePath(); x.fill();
    if (hoops) { x.strokeStyle = shade(IRON, 1); x.lineWidth = Math.max(1, 4 * b.s); for (const f of hoops) { const y = P3(d, l, h * f).y; x.beginPath(); x.ellipse(b.x, y, w, bry, 0, 0, Math.PI); x.stroke(); } }
    x.fillStyle = shade(c, 1.3); x.beginPath(); x.ellipse(tp.x, (tf + tb) / 2, w, ry, 0, 0, 7); x.fill(); x.strokeStyle = "rgba(0,0,0,.35)"; x.lineWidth = 1; x.stroke();
    return { x: tp.x, y: (tf + tb) / 2, w: w * 2, s: b.s };
  }
  /* בול עץ שוכב לרוחב המסלול */
  function logH(d, l0, l1, h, r, c) {
    const a = P3(d, l0, h + r), b = P3(d, l1, h - r), g = x.createLinearGradient(0, a.y, 0, b.y);
    g.addColorStop(0, shade(c, .55)); g.addColorStop(.3, shade(c, 1.2)); g.addColorStop(1, shade(c, .45));
    x.fillStyle = g; x.fillRect(Math.min(a.x, b.x), a.y, Math.abs(b.x - a.x), b.y - a.y);
    x.strokeStyle = "rgba(30,15,5,.4)"; x.lineWidth = Math.max(1, 1.5 * a.s); x.beginPath(); x.moveTo(a.x, (a.y * 2 + b.y) / 3); x.lineTo(b.x, (a.y * 2 + b.y) / 3); x.stroke();
    for (const e of [a.x, b.x]) { x.fillStyle = shade([196, 150, 98], 1); x.beginPath(); x.ellipse(e, (a.y + b.y) / 2, (b.y - a.y) * .22, (b.y - a.y) / 2, 0, 0, 7); x.fill(); x.strokeStyle = shade(DARK, 1); x.stroke(); }
    return { y: a.y, s: a.s };
  }
  const post = (d, l, w, h, c) => box(d, d + w * 1.4, l - w, l + w, 0, h, c || WOOD);
  function rope(p, q, sag, col, lw) { x.strokeStyle = col || shade(ROPE, 1); x.lineWidth = Math.max(1, lw || 2); x.beginPath(); x.moveTo(p.x, p.y); x.quadraticCurveTo((p.x + q.x) / 2, (p.y + q.y) / 2 + sag, q.x, q.y); x.stroke(); }
  const fl = (p, w, h, t, n) => flame(p.x, p.y, w * p.s, h * p.s, t, n);
  /* צל רך על הקרקע מתחת למכשול */
  function shadow(d, l0, l1, dd) { const a = P3(d - .1, l0, 0), b = P3(d + (dd || .6), l1, 0); x.fillStyle = "rgba(0,0,0,.32)"; x.beginPath(); x.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2 + 6 * a.s, Math.max(2, (a.y - b.y) / 2 + 4 * a.s), 0, 0, 7); x.fill(); }

  function drawObs(o, d, t) {
    t += o.at * 137; const sp = o.sp;
    if (o.t === "dodge") {
      const L = o.lane, tt = t + L * 311;
      shadow(d, L - .38, L + .38, .7);
      if (sp === "barrels") { cylV(d + .3, L + .2, .22, .26, 120, WOOD, [.2, .8]); const c = cylV(d, L - .15, .25, .3, 140, WOOD, [.18, .82]); fl({ x: c.x, y: c.y, s: c.s }, 70, 70, tt, 16); }
      else if (sp === "stakes" || sp === "spears") { for (let i = 0; i < 5; i++) { const ll = L - .3 + i * .15, dd = d + (i % 2) * .25, h = 115 + (i * 37 % 45), b = P3(dd, ll, 0), tp = P3(dd, ll, h), w = 12 * b.s; poly([{ x: b.x - w, y: b.y }, { x: b.x + w, y: b.y }, { x: tp.x + w * .6, y: P3(dd, ll, h - 18).y }, { x: tp.x, y: tp.y }, { x: tp.x - w * .6, y: P3(dd, ll, h - 18).y }], shade(sp === "spears" ? IRON : WOOD, 1 + (i % 2) * .15), "rgba(0,0,0,.4)"); } fl(P3(d, L, 120), 60, 60, tt, 12); }
      else if (sp === "tirehill" || sp === "bigwheels") { for (let k = 0; k < (sp === "tirehill" ? 4 : 2); k++) { const hh = sp === "tirehill" ? 14 + k * 24 : 60, ll = sp === "tirehill" ? L : L - .18 + k * .36, c = P3(d + .2, ll, hh), rx = (sp === "tirehill" ? .3 - k * .04 : .14) * LANE * c.s, ry = sp === "tirehill" ? 12 * c.s : 58 * c.s;
          x.lineWidth = Math.max(2, (sp === "tirehill" ? 13 : 9) * c.s); x.strokeStyle = sp === "tirehill" ? "#24201d" : shade(WOOD, .9); x.beginPath(); x.ellipse(c.x, c.y, sp === "tirehill" ? rx : rx * .45, ry, 0, 0, 7); x.stroke();
          if (sp === "bigwheels") { x.lineWidth = Math.max(1, 3 * c.s); for (let a = 0; a < 6; a++) { x.beginPath(); x.moveTo(c.x, c.y); x.lineTo(c.x + Math.cos(a) * rx * .45, c.y + Math.sin(a) * ry); x.stroke(); } } }
        fl(P3(d + .2, L, sp === "tirehill" ? 100 : 125), 70, 70, tt, 16); }
      else if (sp === "torchcircle") { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, ll = L + Math.cos(a) * .3, dd = d + .35 + Math.sin(a) * .35; post(dd, ll, .035, 90, DARK); fl(P3(dd, ll, 92), 34, 46, tt + i * 90, 10); } }
      else if (sp === "oathpillars") { box(d, d + .5, L - .26, L + .26, 0, 130, STONE, 26); fl(P3(d + .2, L, 132), 80, 80, tt, 18); }
      else { for (let i = 0; i < 3; i++) cylV(d + (i % 2) * .3, L - .25 + i * .25, .1, .14, 50 + i * 18, DARK); fl(P3(d + .15, L, 90), 70, 70, tt, 14); }
    } else if (o.t === "jump") {
      shadow(d, -1.6, 1.6, .5);
      for (const l of [-1.5, 1.5]) post(d, l, .05, 70);
      if (sp === "wolfbeams") { logH(d + .3, -1.55, 1.55, 30, 13, DARK); logH(d, -1.55, 1.55, 58, 15, WOOD); }
      else if (sp === "wheelbridge") { for (const l of [-1.1, 0, 1.1]) { const c = P3(d, l, 40); x.lineWidth = Math.max(2, 6 * c.s); x.strokeStyle = shade(DARK, 1); x.beginPath(); x.ellipse(c.x, c.y, 10 * c.s, 40 * c.s, 0, 0, 7); x.stroke(); } logH(d, -1.55, 1.55, 55, 14, WOOD); }
      else logH(d, -1.55, 1.55, 55, 16, WOOD);
      for (let i = -3; i <= 3; i++) fl(P3(d, i * .45, 66), 55, 62, t + i * 50, 16);
    } else if (o.t === "duck") {
      const top = sp === "oakgate" ? 150 : 135, low = 92;
      shadow(d, -1.7, 1.7, .6);
      if (sp === "oakgate") { for (const l of [-1.55, 1.55]) cylV(d + .15, l, .16, .2, 210, DARK); }
      else for (const l of [-1.55, 1.55]) box(d, d + .4, l - .14, l + .14, 0, 200, sp === "firegate" ? STONE : WOOD, sp === "firegate" ? 25 : 0);
      box(d, d + .35, -1.7, 1.7, low, top, sp === "monkeybars" ? IRON : WOOD, 14);
      if (sp === "monkeybars") for (let i = 0; i < 9; i++) { const l = -1.4 + i * .35; box(d + .35, d + 2.2, l - .02, l + .02, low + 4, low + 10, IRON); }
      if (sp === "shields") for (let i = -3; i <= 3; i++) { const c = P3(d - .02, i * .42, low - 4); x.fillStyle = i % 2 ? "#8a1c1c" : "#c49a3a"; x.beginPath(); x.moveTo(c.x - 14 * c.s, c.y - 16 * c.s); x.lineTo(c.x + 14 * c.s, c.y - 16 * c.s); x.lineTo(c.x + 12 * c.s, c.y + 6 * c.s); x.lineTo(c.x, c.y + 20 * c.s); x.lineTo(c.x - 12 * c.s, c.y + 6 * c.s); x.closePath(); x.fill(); x.strokeStyle = "#2a1a0a"; x.stroke(); }
      if (sp === "horns") for (const l of [-1.55, 1.55]) { const b = P3(d, l, 200), w = 18 * b.s; x.fillStyle = "#e8dcc0"; x.beginPath(); x.moveTo(b.x - w, b.y); x.quadraticCurveTo(b.x - w * 2.5 * Math.sign(l), b.y - 40 * b.s, b.x - w * 2 * Math.sign(l), b.y - 70 * b.s); x.quadraticCurveTo(b.x, b.y - 30 * b.s, b.x + w, b.y); x.fill(); }
      for (let i = -4; i <= 4; i++) fl(P3(d - .05, i * .37, top + 2), 34, 48, t + i * 40, 10);
      for (const l of [-1.55, 1.55]) fl(P3(d + .2, l, 205), 60, 70, t + l * 60, 16);
    } else if (o.t === "climb") {
      const net = sp === "slopenet" || sp === "spiderweb" || sp === "ropewall", hh = sp === "tower" ? 330 : 250;
      shadow(d, -1.8, 1.8, .9);
      if (sp === "tower") for (const l of [-1.6, 1.6]) box(d - .05, d + .7, l - .2, l + .2, 0, hh + 60, STONE, 30);
      if (net) {
        for (const l of [-1.62, 1.62]) box(d, d + .2, l - .07, l + .07, 0, hh + 15, WOOD);
        logH(d, -1.62, 1.62, hh + 8, 9, WOOD);
        const back = sp === "slopenet" ? 1.4 : 0;
        x.strokeStyle = shade(ROPE, .95); for (let i = 0; i <= 12; i++) { const l = -1.55 + i * 3.1 / 12, a = P3(d + back, l, hh), b = P3(d, l, 0); x.lineWidth = Math.max(1, 2.4 * b.s); x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); }
        for (let j = 1; j < 10; j++) { const f = j / 10, a = P3(d + back * f, -1.55, hh * f), b = P3(d + back * f, 1.55, hh * f); rope(a, b, sp === "spiderweb" ? 10 * a.s : 3 * a.s, null, 2 * a.s); }
        if (sp === "spiderweb") { const c = P3(d, 0, hh * .55); x.strokeStyle = shade(ROPE, 1.1); x.lineWidth = Math.max(1, 2 * c.s); for (let r = 1; r < 5; r++) { x.beginPath(); x.ellipse(c.x, c.y, r * 34 * c.s, r * 28 * c.s, 0, 0, 7); x.stroke(); } }
      } else {
        box(d, d + .55, -1.6, 1.6, 0, hh, sp === "stakemaze" ? DARK : WOOD, 22);
        if (sp === "stakemaze") for (let i = 0; i < 14; i++) { const l = -1.5 + i * .23, a = P3(d - .02, l, hh), b = P3(d - .02, l, hh + 26); x.fillStyle = shade(WOOD, 1.1); x.beginPath(); x.moveTo(a.x - 7 * a.s, a.y); x.lineTo(b.x, b.y); x.lineTo(a.x + 7 * a.s, a.y); x.fill(); }
        if (sp === "climbwall" || sp === "wall" || sp === "tower") for (let i = 0; i < 26; i++) { const c = P3(d - .02, -1.4 + (i * 0.618 % 1) * 2.8, 25 + (i * 37 % (hh - 40))); x.fillStyle = ["#c0392b", "#d4a017", "#2e7d32", "#555"][i % 4]; x.beginPath(); x.ellipse(c.x, c.y, 6 * c.s, 4.5 * c.s, 0, 0, 7); x.fill(); }
        for (const l of [-.8, .8]) rope(P3(d - .03, l, hh + 4), P3(d - .03, l + .05, 10), 0, null, 4 * P3(d, l, 0).s);
      }
      for (const l of [-1.6, 1.6]) fl(P3(d + .1, l, (sp === "tower" ? hh + 62 : hh + 14)), 85, 105, t + l * 90, 18);
    } else if (o.t === "swing") {
      const hh = 260, pit = sp === "rivercross" || sp === "chainbridge" || sp === "shakybridge";
      { const a = P3(d - .2, -1.6, 0), b = P3(d + 2.4, 1.6, 0), c = P3(d + 2.4, -1.6, 0), e = P3(d - .2, 1.6, 0); poly([a, e, b, c], sp === "rivercross" ? "#1d4a63" : "#0c0806"); if (sp === "rivercross") { x.strokeStyle = "rgba(160,210,230,.35)"; x.lineWidth = 2; for (let i = 0; i < 6; i++) { const yy = a.y + (c.y - a.y) * (i + .5) / 6, ph = (t / 400 + i) % 1; x.beginPath(); x.moveTo(a.x + (e.x - a.x) * ph, yy); x.lineTo(a.x + (e.x - a.x) * Math.min(1, ph + .15), yy); x.stroke(); } } }
      for (const dd of [d, d + 2.2]) for (const l of [-1.6, 1.6]) box(dd, dd + .2, l - .07, l + .07, 0, hh, WOOD);
      for (const l of [-1.6, 1.6]) box(d, d + 2.4, l - .07, l + .07, hh - 14, hh, WOOD);
      logH(d, -1.65, 1.65, hh - 7, 9, WOOD);
      if (pit && sp !== "rivercross") { for (const l of [-.9, .9]) rope(P3(d, l, 70), P3(d + 2.2, l, 70), 26 * P3(d, l, 0).s); for (let i = 0; i < 10; i++) { const dd = d + .1 + i * .21, a = P3(dd, -.85, 62 - Math.sin(i / 9 * Math.PI) * 18), b = P3(dd, .85, 62 - Math.sin(i / 9 * Math.PI) * 18); x.strokeStyle = shade(WOOD, 1.1); x.lineWidth = Math.max(2, 7 * a.s); x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); } }
      else for (let i = 0; i < 5; i++) { const dd = d + .3 + i * .45, sw = Math.sin(t / 380 + i) * .12, top = P3(dd, sw * .3, hh - 10), low = P3(dd, sw, sp === "swing" ? 70 : 150); rope(top, low, 0, null, 2.5 * top.s);
        if (sp === "hangbarrels") box(dd - .12, dd + .12, sw - .22, sw + .22, 85, 150, WOOD, 13);
        else if (sp === "swing") box(dd - .1, dd + .1, sw - .3, sw + .3, 62, 72, WOOD);
        else { x.strokeStyle = "#d4a017"; x.lineWidth = Math.max(2, 5 * low.s); x.beginPath(); x.ellipse(low.x, low.y + 26 * low.s, 24 * low.s, 27 * low.s, 0, 0, 7); x.stroke(); } }
      for (const l of [-1.6, 1.6]) fl(P3(d + .1, l, hh + 4), 80, 100, t + l * 90, 18);
    }
  }
  function scenery(t, s) {
    const th = TH[s.theme || "night"], g = x.createLinearGradient(0, 0, 0, HY); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]); x.fillStyle = g; x.fillRect(-100, -120, W + 200, HY + 130);
    if (s.theme === "sea") {
      x.fillStyle = "#ffcf7a"; x.beginPath(); x.arc(W * .5, HY - 26, 42, Math.PI, 0); x.fill();
      x.fillStyle = "#0f3550"; x.fillRect(-100, HY - 30, W + 200, 30); x.strokeStyle = "rgba(255,200,120,.55)"; x.lineWidth = 2;
      for (let i = 0; i < 18; i++) { const yy = HY - 26 + (i % 4) * 7, xx = (i * 97 + t / 25) % (W + 120) - 60; x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + 26, yy); x.stroke(); }
    } else if (s.theme === "snow") {
      x.fillStyle = "#dfe7f3"; for (let i = -1; i < 7; i++) { const bx = i * W / 5, h = 80 + (Math.abs(i) * 53 % 70); x.beginPath(); x.moveTo(bx - 90, HY); x.lineTo(bx + 40, HY - h); x.lineTo(bx + 170, HY); x.fill(); }
      x.fillStyle = "#9aaccb"; for (let i = 0; i < 8; i++) { const bx = i * 110 - 40; x.fillRect(bx, HY - 26 - (i * 29 % 20), 50, 26 + (i * 29 % 20)); }
    } else if (s.theme === "salt") {
      for (let i = 0; i < 10; i++) { const bx = i * W / 9 - 10, th2 = 150 + (i * 41 % 60); x.fillStyle = "#cfc4b2"; x.fillRect(bx, HY - th2, 12, th2); x.fillStyle = "rgba(160,26,38,.9)"; x.beginPath(); x.ellipse(bx + 6, HY - th2, 46, 24, 0, 0, 7); x.fill(); }
    } else if (s.theme !== "tunnel") {
      x.fillStyle = "#f3ead2"; x.beginPath(); x.arc(W * .8, 60, 26, 0, 7); x.fill();
      x.fillStyle = "#121a30"; for (let i = 0; i < Math.ceil(W / 80) + 2; i++) { const bx = i * 80 - 60, bh = 30 + (i * 37 % 40); x.fillRect(bx, HY - bh, 70, bh); }
    }
    x.fillStyle = th.rail; x.fillRect(-100, HY - 14, W + 200, 14);
    const gg = x.createLinearGradient(0, HY, 0, H); gg.addColorStop(0, th.g[0]); gg.addColorStop(1, th.g[1]); x.fillStyle = gg; x.fillRect(-100, HY, W + 200, H - HY + 120);
  }
  function weather(t, s) {
    if (s.theme === "snow") { x.fillStyle = "rgba(255,255,255,.8)"; for (let i = 0; i < 70; i++) { const sp = 1 + i % 3; x.fillRect((i * 137 + Math.sin(t / 900 + i) * 20 + 4000) % W, (i * 71 + t / 14 * sp) % H, sp, sp); } }
    if (s.theme === "salt") { for (let i = 0; i < 22; i++) { const px = (i * 173 + Math.sin(t / 700 + i) * 40 + 4000) % W, py = (i * 97 + t / 22 * (1 + i % 2)) % H; x.save(); x.translate(px, py); x.rotate(t / 600 + i); x.fillStyle = "rgba(190,40,40,.7)"; x.beginPath(); x.ellipse(0, 0, 6, 2.6, 0, 0, 7); x.fill(); x.restore(); } }
    if (s.theme === "tunnel") { const g = x.createRadialGradient(W / 2, H * .62, H * .15, W / 2, H * .6, H * .85); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.85)"); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    if (s.theme === "sea") { x.fillStyle = "rgba(255,140,60,.07)"; x.fillRect(0, 0, W, H); }
  }
  /* חץ עזרה: מראה איזה מקש ללחוץ מול המכשול הקרוב */
  function hintKey(s) {
    if (s.wall) return s.wall.t === "climb" ? ["↑", "מהר!"] : [s.lastSide === "ArrowLeft" ? "→" : "←", "לסירוגין"];
    const nx = s.obs.filter(o => !o.passed && o.at - s.pos > .2 && o.at - s.pos < 16).sort((a, b) => a.at - b.at)[0];
    if (!nx) return null;
    if (nx.t === "jump") return ["↑", "קפיצה"];
    if (nx.t === "duck") return ["↓", "התכופפות"];
    if (nx.t === "climb") return ["↑", "טיפוס"];
    if (nx.t === "swing") return ["← →", "נדנוד"];
    const blocked = new Set(s.obs.filter(o => !o.passed && o.t === "dodge" && Math.abs(o.at - nx.at) < .5).map(o => o.lane));
    if (!blocked.has(s.lane)) return null;
    const free = [-1, 0, 1].filter(l => !blocked.has(l)).sort((a, b) => Math.abs(a - s.lane) - Math.abs(b - s.lane))[0];
    if (free === undefined) return null;
    return [free > s.lane ? "←" : "→", "החלפת נתיב"];
  }
  function drawHint(t, s) {
    const h = hintKey(s); if (!h) return;
    const pulse = 1 + .08 * Math.sin(t / 110), cx = W / 2, cy = H * .34;
    x.save(); x.translate(cx, cy); x.scale(pulse, pulse);
    const bw = h[0].length > 1 ? 150 : 96;
    x.fillStyle = "rgba(10,12,24,.72)"; x.strokeStyle = "#ffd27a"; x.lineWidth = 4;
    x.beginPath(); x.roundRect ? x.roundRect(-bw / 2, -48, bw, 96, 18) : x.rect(-bw / 2, -48, bw, 96); x.fill(); x.stroke();
    x.shadowColor = "#ff8a2a"; x.shadowBlur = 18; x.fillStyle = "#fff2c8"; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = "bold 62px Assistant, sans-serif"; x.fillText(h[0], 0, -4);
    x.shadowBlur = 0; x.font = "bold 16px Assistant"; x.fillStyle = "#ffd27a"; x.fillText(h[1], 0, 66);
    x.restore();
  }
  function draw(t, el) {
    const s = S, bob = s.wall ? 0 : Math.sin(s.pos * 1.4) * 4, jy = s.jump > 0 ? Math.sin((1 - s.jump / .62) * Math.PI) * 70 : 0, dy = s.duck > 0 ? 55 : 0;
    x.save(); x.translate(s.lx * 40, bob + jy - dy);
    scenery(t, s);
    x.strokeStyle = "rgba(0,0,0,.35)"; x.lineWidth = 2;
    for (let i = 0; i < 40; i++) { const d = i * 3 - (s.pos % 3); if (d < 0) continue; const p = proj(d, 0); x.beginPath(); x.moveTo(CX - LANE * 1.7 * p.s, p.y); x.lineTo(CX + LANE * 1.7 * p.s, p.y); x.stroke(); }
    for (const L of [-1.5, -.5, .5, 1.5]) { const a = proj(0, L), b = proj(80, L); x.strokeStyle = "rgba(255,170,80,.18)"; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); }
    for (let i = 0; i < 14; i++) { const d = i * 8 - (s.pos % 8); if (d < -.5) continue; for (const side of [-2.1, 2.1]) { const p = proj(d, side); x.fillStyle = "#2b1a0c"; x.fillRect(p.x - 3 * p.s, p.y - 120 * p.s, 6 * p.s, 120 * p.s); flame(p.x, p.y - 118 * p.s, 22 * p.s, 40 * p.s, t + (Math.floor(s.pos / 8) - i) * 173 + side * 71, 25); } }
    if (s.theme === "tunnel") for (let i = 13; i >= 0; i--) { const d = i * 6 - (s.pos % 6); if (d < -.5) continue; const p = proj(d, 0), hw = LANE * 2.5 * p.s, hh = 430 * p.s; x.strokeStyle = `rgba(110,72,36,${Math.min(1, .25 + p.s)})`; x.lineWidth = Math.max(2, 22 * p.s); x.beginPath(); x.moveTo(CX - hw, p.y); x.lineTo(CX - hw, p.y - hh * .72); x.quadraticCurveTo(CX, p.y - hh * 1.2, CX + hw, p.y - hh * .72); x.lineTo(CX + hw, p.y); x.stroke(); }
    const vis = s.obs.filter(o => o.at - s.pos < 70 && o.at - s.pos > -1).sort((a, b) => b.at - a.at);
    for (const o of vis) drawObs(o, o.at - s.pos, t);
    x.restore();
    weather(t, s);
    if (s.wall) { x.fillStyle = "rgba(0,0,0,.2)"; x.fillRect(0, 0, W, H); }
    s.sparks = s.sparks.filter(p => (p.l -= .03) > 0); for (const p of s.sparks) { p.x += p.vx; p.y += p.vy; x.fillStyle = `rgba(255,180,60,${p.l})`; x.fillRect(p.x, p.y, 3, 3); }
    if (s.hurt > 0) { x.fillStyle = `rgba(255,60,0,${s.hurt * .45})`; x.fillRect(0, 0, W, H); }
    const lim = s.limit || 120, left = Math.max(0, lim - el), fr = left / lim;
    x.save(); x.translate(W - 70, 30); x.fillStyle = "rgba(10,12,24,.75)"; x.fillRect(-12, -10, 82, 116); x.strokeStyle = "#e8c27a"; x.lineWidth = 3;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(58, 0); x.lineTo(32, 48); x.lineTo(58, 96); x.lineTo(0, 96); x.lineTo(26, 48); x.closePath(); x.stroke();
    x.fillStyle = "#e8b24a"; x.beginPath(); x.moveTo(29 - 26 * fr, 46 - 44 * fr); x.lineTo(29 + 26 * fr, 46 - 44 * fr); x.lineTo(29, 46); x.fill();
    x.beginPath(); x.moveTo(4, 94); x.lineTo(54, 94); x.lineTo(29, 94 - 44 * (1 - fr)); x.fill(); x.restore();
    x.fillStyle = "#fff"; x.font = "bold 22px Assistant"; x.textAlign = "center"; x.fillText(left.toFixed(1), W - 41, 150);
    x.fillStyle = "rgba(10,12,24,.7)"; x.fillRect(20, 20, 260, 16); x.fillStyle = "#ff7a2a"; x.fillRect(20, 20, 260 * Math.min(1, s.pos / s.k.len), 16); x.strokeStyle = "#e8c27a"; x.strokeRect(20, 20, 260, 16);
    x.fillStyle = "#efe6d2"; x.font = "16px Assistant"; x.textAlign = "left"; x.fillText("מסלול: " + Math.round(Math.min(100, s.pos / s.k.len * 100)) + "%" + (s.dist && s.dist !== "all" ? " · " + DIST[s.dist].n : "") + (s.daily ? " · אתגר יומי" : ""), 20, 56);
    if (s.wall) { x.textAlign = "center"; x.font = "bold 26px Assistant"; x.fillStyle = "#ffe3b0"; x.fillText(`${s.wall.t === "climb" ? "טיפוס" : "נדנוד"}: ${s.climb}/${s.k.press}`, W / 2, 110); }
    if (HINTS && !s.done && !s.count && !s.paused) drawHint(t, s);
    if (s.msgT > 0) { x.textAlign = "center"; x.font = "34px Kishuf, Assistant"; x.fillStyle = "#fff"; x.strokeStyle = "#000"; x.lineWidth = 5; x.strokeText(s.msg, W / 2, 160); x.fillText(s.msg, W / 2, 160); }
  }
  async function finish(el, ok) {
    S.done = true; cancelAnimationFrame(raf); MUS.halt();
    ok ? SND.fx.win() : SND.fx.lose();
    let medal = "", newPb = false, gold = false, unlocked = false;
    const lvN = LV[S.lv], where = S.daily ? "באתגר היומי" : S.dist !== "all" ? `ב${DIST[S.dist].n}, רמה ${lvN}` : `ברמה ${lvN}`;
    if (ok) { await saveScore("fire", S.key, +el.toFixed(2), "low");
      gold = el <= S.base * 1.12 && !S.hits;
      medal = gold ? "🥇 זהב" : el <= S.base * 1.35 ? "🥈 כסף" : "🥉 ארד";
      const pb = LS.get("pb_fire_" + S.key, null); if (pb == null || el < pb) { LS.set("pb_fire_" + S.key, +el.toFixed(2)); newPb = pb != null; }
      award("fire_first"); if (!S.hits) award("fire_clean"); if (S.lv === "hard") award("fire_hard");
      if (addSet("fire_lv", S.lv).length >= 3) award("fire_levels");
      if (S.dist !== "all" && addSet("fire_ds", S.dist).length >= 4) award("fire_dist");
      if (S.daily) award("fire_daily");
      window.addXP && addXP(40 + (gold ? 100 : el <= S.base * 1.35 ? 60 : 30) + (S.hits ? 0 : 30), "טקס האש");
      if (gold) award("fire_gold");
      if (S.lv === "hard" && S.dist !== "all") addSet("fire_hd", S.dist);
      unlocked = window.checkStormUnlock ? checkStormUnlock() : false; }
    ov.classList.remove("hide"); stage.classList.remove("playing");
    ov.innerHTML = `<div class="in"><h2 style="color:${ok ? "var(--gold)" : "#ff8a8a"}">${ok ? gx("עברת את טקס האש!") : "האש ניצחה הפעם"}</h2>
     <p class="lead" style="margin:10px auto">${ok ? `${gx("סיימת")} את המסלול ${where} בתוך <b>${el.toFixed(2)}</b> שניות.${S.pen ? ` (מתוכן ${S.pen.toFixed(1)} שניות עונשין)` : ""}<br>${gx("עכשיו את/ה לוחם/ת חדש/ה בצי\"ח.")}` : gx("שעון החול התרוקן לפני שסיימת את המסלול. רק מי שאמיץ, בטוח ומאמין...")}</p>
     ${ok ? `<div class="medal">${medal}${newPb ? `<span>שיא אישי חדש!</span>` : ""}</div>` : ""}
     ${unlocked ? `<button class="btn fire reward" id="freward">🎁 ${gx("פתח/י את הפרס: קטע בלעדי מ\"ליל הסער\"")}</button><br>` : ok && !LS.get("storm_unlock", false) ? (() => { const P = stormProgress(); return `<p class="note">🎁 ${gx("הפרס – קטע בלעדי מ\"ליל הסער\"")}: ${P.ds.length}/4 ${gx("מחוזות ברמה קשה")} · ${gx("המסע אל ליל הסער")} ${P.quest ? "✓" : gx("עוד לא הושלם")}</p>`; })() : ""}
     <button class="btn fire" id="fagain">עוד ניסיון</button> <button class="btn ghost" id="frules">תפריט ומסלולים</button>${ok ? ` <button class="btn ghost" id="fshare">העתקת התוצאה</button>` : ""}</div>`;
    const rw = $("#freward"); if (rw) rw.onclick = () => openModal(`<div class="excerpt" style="padding:8px">${stormExcerpt()}</div>`);
    const sh = $("#fshare"); if (sh) sh.onclick = () => copyText(`🔥 ${gx("עברתי")} את טקס האש ${where} ב־${el.toFixed(2)} שניות (${medal}). מי ${gx("מעז/מעזה")} לנסות? – עולם אחר מאת דניאל רימון`, sh);
    $("#fagain").onclick = () => { SND.init(); start(); }; $("#frules").onclick = intro; requestAnimationFrame(idle);
    board();
  }
  S = { P: {}, limit: 120, shield: 0, penM: 1, k: CFG.easy, obs: [{ at: 12, t: "jump", sp: "wolfbeams" }, { at: 22, t: "dodge", lane: 1, sp: "torchcircle" }, { at: 30, t: "dodge", lane: -1, sp: "barrels" }, { at: 42, t: "climb", sp: "ropewall" }], pos: 0, v: 0, lane: 0, lx: 0, jump: 0, duck: 0, climb: 0, wall: null, pen: 0, msg: "", msgT: 0, hurt: 0, sparks: [], done: true };
  const idle = t => { if (!S.done) return; draw(t, 0); requestAnimationFrame(idle); };
  const preview = () => { if (S && S.done) S.theme = DIST[curDist()].theme; };
  /* תמונות תלת־ממד למתקני המסלול – מצוירות באותו מנוע של המשחק */
  const THUMB = { dodge: [{ at: 3.2, t: "dodge", lane: 1, sp: "barrels" }, { at: 3.2, t: "dodge", lane: 0, sp: "tirehill" }, { at: 3.2, t: "dodge", lane: -1, sp: "torchcircle" }], jump: [{ at: 2.6, t: "jump", sp: "firebeam" }], duck: [{ at: 2.8, t: "duck", sp: "firegate" }], climb: [{ at: 3.4, t: "climb", sp: "climbwall" }], swing: [{ at: 2.2, t: "swing", sp: "rings5" }] };
  const thumbs = () => { try {
    const tc = document.createElement("canvas"); tc.width = 480; tc.height = 300; const tq = tc.getContext("2d");
    document.querySelectorAll("#v-fire img.ob3d").forEach(im => { const list = THUMB[im.dataset.kind]; if (!list) return;
      x.save(); scenery(1200, { theme: "night" });
      for (let i = 0; i < 14; i++) { const d = i * 8; for (const side of [-2.1, 2.1]) { const p = proj(d, side); x.fillStyle = "#2b1a0c"; x.fillRect(p.x - 3 * p.s, p.y - 120 * p.s, 6 * p.s, 120 * p.s); flame(p.x, p.y - 118 * p.s, 22 * p.s, 40 * p.s, 1200 + i * 173 + side * 71, 25); } }
      list.slice().sort((a, b) => b.at - a.at).forEach(o => drawObs(o, o.at, 1200));
      x.restore();
      const sw = W * .78, sh = sw * 10 / 16; tq.drawImage(c, (W - sw) / 2, Math.max(0, Math.min(H - sh, HY + (H - HY) * .7 - sh * .78)), sw, sh, 0, 0, 480, 300);
      im.src = tc.toDataURL("image/jpeg", .85); });
  } catch (e) {} };
  thumbs();
  intro(); requestAnimationFrame(idle);
  document.addEventListener("store-ready", board);
};


/* ===== ליידי אוב – הנפשה בעיוות רך (WebGL) על גבי האיור ===== */
function LadyOv(canvas, bubble) {
  const VX = 250, VY = 160, VW = 1100, VH = 470;
  canvas.width = VW; canvas.height = VH;
  const fx = document.createElement("canvas"); fx.width = VW; fx.height = VH; fx.className = "ovfx"; canvas.after(fx);
  const x2 = fx.getContext("2d");
  const img = new Image(); img.src = "img/ladyov.jpg";
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false });
  let prog, U = {};
  const VS = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p*2.-1.,0.,1.);}";
  const FS = `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 sz,org,view;
   uniform vec3 head;uniform vec2 headOff;uniform vec3 hands;uniform float smile,breath;
   float w(vec2 q,vec2 c,vec2 r){float d=length((q-c)/r);return smoothstep(1.,.35,d);}
   void main(){vec2 q=org+vec2(v.x,1.-v.y)*view;
    vec2 pv=vec2(800.,445.);float a=head.z;
    float wh=w(q,vec2(805.,330.),vec2(175.,195.));
    vec2 rel=q-pv;vec2 rot=vec2(cos(a)*rel.x-sin(a)*rel.y,sin(a)*rel.x+cos(a)*rel.y)+pv;
    vec2 src=q-wh*((rot-q)+headOff);
    float wn=w(q,vec2(800.,470.),vec2(120.,60.))*(1.-wh);src-=wn*headOff*.4;
    float wa=w(q,vec2(805.,565.),vec2(165.,60.));src-=wa*hands.xy;
    vec2 ml=vec2(787.,399.)+headOff,mr=vec2(813.,399.)+headOff;
    src-=w(q,ml,vec2(9.,7.))*vec2(-smile*.6,-smile);src-=w(q,mr,vec2(9.,7.))*vec2(smile*.6,-smile);
    float wb=w(q,vec2(805.,560.),vec2(260.,140.));src.y-=wb*breath;
    gl_FragColor=texture2D(t,src/sz);}`;
  function init() {
    if (!gl) return false;
    const sh = (ty, src) => { const o = gl.createShader(ty); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    ["sz", "org", "view", "head", "headOff", "hands", "smile", "breath"].forEach(n => U[n] = gl.getUniformLocation(prog, n));
    gl.uniform2f(U.sz, img.naturalWidth, img.naturalHeight); gl.uniform2f(U.org, VX, VY); gl.uniform2f(U.view, VW, VH);
    gl.viewport(0, 0, VW, VH); return true;
  }
  // קפיצים: כל ערך נע בעדינות אל היעד שלו
  const S = { rot: 0, dx: 0, dy: 0, hx: 0, hy: 0, smile: 0 }, V = { rot: 0, dx: 0, dy: 0, hx: 0, hy: 0, smile: 0 }, T = { ...S };
  let mood = "idle", mt = 0, prog2 = 0, ok = false, glOk = false, last = performance.now(), nextGlance = 0;
  const STONES = [[720, 605, 280], [750, 605, 200], [785, 607, 0], [828, 605, 120], [770, 590, 50], [700, 615, 300]];
  img.onload = () => { glOk = init(); ok = true; if (!glOk) canvas.replaceWith(Object.assign(document.createElement("img"), { src: img.src, className: "ovstatic" })); };
  function targets(t) {
    const m = (t - mt) / 1000;
    T.dx = 0; T.dy = 0; T.rot = 0; T.hx = 0; T.hy = 0; T.smile = .8;
    if (t > nextGlance) { nextGlance = t + 2500 + Math.random() * 3000; S.glance = (Math.random() - .5) * .04; }
    T.rot = S.glance || 0;
    if (mood === "think") { T.rot = -.03 + Math.sin(t / 1400) * .008; T.dx = -3; T.hx = Math.sin(t / 380) * 5; T.hy = Math.sin(t / 520) * 2; T.smile = .4; }
    if (mood === "happy") { const ph = m < 1.4 ? Math.sin(m * Math.PI * 2.2) : 0; T.dy = ph > 0 ? ph * 5 : ph * 2; T.rot = .015; T.smile = 3; T.hy = -2; }
    if (mood === "sad" || mood === "timeout") { T.rot = m < 1.6 ? Math.sin(m * Math.PI * 2.5) * .028 : .012; T.dy = 2; T.smile = -.8; }
    if (mood === "final") { T.rot = Math.sin(t / 1600) * .02; T.dy = -2; T.smile = 2.4; T.hx = Math.sin(t / 300) * 7; T.hy = -3 + Math.sin(t / 450) * 2; }
  }
  function step(dt) { for (const k in V) { const kk = k === "rot" ? 60 : 55, d = 2 * Math.sqrt(kk); const a = kk * (T[k] - S[k]) - d * V[k]; V[k] += a * dt; S[k] += V[k] * dt; } }
  function frame(t) {
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    if (ok) {
      targets(t); step(dt);
      const breath = Math.sin(t / 900) * 1.6;
      if (glOk) {
        gl.uniform3f(U.head, 0, 0, S.rot); gl.uniform2f(U.headOff, S.dx, S.dy + breath * .4); gl.uniform3f(U.hands, S.hx, S.hy, 0);
        gl.uniform1f(U.smile, S.smile); gl.uniform1f(U.breath, breath); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      x2.clearRect(0, 0, VW, VH);
      const ec = mood === "happy" || mood === "final" ? "255,215,130" : mood === "sad" || mood === "timeout" ? "255,80,80" : "190,120,255";
      const glow = (mood === "final" ? 1 : mood === "happy" ? .8 : .45) * (.75 + .25 * Math.sin(t / 400)) + prog2 * .25;
      for (const [ex, ey] of [[775, 343], [830, 343]]) { const px = ex - VX + S.dx, py = ey - VY + S.dy; const g = x2.createRadialGradient(px, py, 0, px, py, 22); g.addColorStop(0, `rgba(${ec},${glow * .55})`); g.addColorStop(1, `rgba(${ec},0)`); x2.fillStyle = g; x2.fillRect(px - 24, py - 24, 48, 48); }
      x2.globalCompositeOperation = "lighter";
      STONES.forEach(([sx, sy, hue], i) => { const r = 14 + prog2 * 12, a = (.18 + prog2 * .32) * (.6 + .4 * Math.sin(t / 450 + i)); const g = x2.createRadialGradient(sx - VX, sy - VY, 0, sx - VX, sy - VY, r); g.addColorStop(0, `hsla(${hue},100%,65%,${a})`); g.addColorStop(1, `hsla(${hue},100%,50%,0)`); x2.fillStyle = g; x2.beginPath(); x2.arc(sx - VX, sy - VY, r, 0, 7); x2.fill(); });
      x2.globalCompositeOperation = "source-over";
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  let typer = 0;
  const VID = (window.CONFIG && CONFIG.ovVideos) || {}, hasVid = Object.values(VID).some(Boolean);
  let vid = null;
  if (hasVid) { vid = document.createElement("video"); vid.className = "ovvid"; vid.muted = true; vid.loop = true; vid.playsInline = true; vid.setAttribute("playsinline", ""); vid.autoplay = true; canvas.parentNode.insertBefore(vid, canvas); canvas.style.visibility = "hidden"; fx.style.visibility = "hidden"; }
  const showVid = m => { if (!vid) return; const src = VID[m === "timeout" ? "sad" : m] || VID.idle; if (src && !vid.src.endsWith(src)) { vid.src = src; vid.play().catch(() => {}); } };
  showVid("idle");
  return { set(m, line, p) { mood = m; mt = performance.now(); if (p != null) prog2 = p; showVid(m);
    if (line != null) { clearInterval(typer); const txt = gx(line); let i = 0; bubble.textContent = ""; bubble.classList.remove("pop"); void bubble.offsetWidth; bubble.classList.add("pop");
      typer = setInterval(() => { bubble.textContent = txt.slice(0, ++i); if (i >= txt.length) clearInterval(typer); }, 28); } } };
}

/* ===== נבואה אישית בסוף החידון ===== */
function prophecy(score, right, n) {
  const P = getPlayer() || {}, name = P.name || "נוסע/ת", pick = a => a[Math.floor(Math.random() * a.length)];
  const place = pick(["בין עצי המלח של תל־סתיו", "במנהרות הזוהרות של תל־קיץ", "בחומות הכחולות של תל־אביב", "על ההר המושלג של תל־חורף", "מתחת לעננים שמסתירים את תל־משווה", "על גדות נהר הרוחות", "ליד שער קיבוץ נטוש"]);
  const sign = pick(["ברק אדום", "פרח אש בצבע שלא ראית מעולם", "שעון חול שהתהפך מעצמו", "סביבון מתכת מסתובב", "נוצה אחת שנשארה אחרי סערה", "עלה אדום של עץ מלח"]);
  const who = pick(["זר בגלימה כחולה", "ילדה עם עיניים כתומות", "זקן עיוור שרואה את האמת", "מישהו שעונד שם שאינו שלו", "לוחם מיחידה שכבר לא קיימת"]);
  const fate = right >= 9 ? pick(["הבחירה שלך תשנה את גורלם של רבים. אל תפחד/י ממנה.", "את/ה תראה/תראי את מה שנסתר מאחרים – והם יבואו לבקש ממך עצה."])
    : right >= 6 ? pick(["דרכך עוד לא נסללה, אבל הצעד הנכון כבר מחכה לך.", "תצטרך/תצטרכי לבחור בין הנוח לבין הנכון. האבנים נוטות לטובתך."])
    : pick(["תיפול/תיפלי לפני שתקום/תקומי – וזה בדיוק מה שיחשל אותך.", "הערפל סמיך סביבך, אבל אל תאבד/תאבדי תקווה: החול זוכר את מי שלא ויתר."]);
  return `${name}... ${place} ${pick(["יופיע", "יחכה לך"])} ${sign}. ${who} ${pick(["יחצה את דרכך", "יבקש ממך עזרה"])} לפני ליל הסער. ${fate} חייך תלויים בבחירות שלך.`;
}

/* ============ החידון של ליידי אוב ============ */
let quizBuilt = false;
window.initQuiz = () => {
  if (quizBuilt) return; quizBuilt = true;
  const V = $("#v-quiz");
  V.innerHTML = `<div class="band"><div class="wrap">
   <div class="sect-h"><div><div class="eyebrow">משחק · ליידי אוב – רואה עתידות ונסתרות</div><h2>החידון של ליידי אוב</h2><p class="lead">"תחשוב היטב. תשאל אותי רק מה שאתה באמת רוצה לדעת." הפעם – היא שואלת.</p></div></div>
   <div class="ovhero"><canvas id="ovc" aria-label="ליידי אוב ליד שולחן האבנים"></canvas><div class="bubble" id="ovb" aria-live="polite"></div></div><div class="oracle"><div><aside class="board" id="qboard"></aside><aside class="board badgebox" data-f="quiz" id="qbdg"></aside></div><div class="qcard" id="qc"></div></div></div></div>`;
  $("#qbdg").innerHTML = badgeShelf("quiz");
  let level = "easy", book = "all", st = null, timer = 0;
  const qboard = () => drawBoard($("#qboard"), "quiz", level, "high", fmtS, book === "all" ? "טבלת ההישגים" : "טבלת ההישגים · " + QBOOKS[book], book === "all" ? "" : book + "_");
  const qc = $("#qc"), PER = 20, N = 10;
  const OV = LadyOv($("#ovc"), $("#ovb"));
  const pickL = a => a[Math.floor(Math.random() * a.length)];
  const L_ASK = ["האבנים מתגלגלות... שאלה חדשה.", "חשוב/חשבי היטב. ענה/עני רק על מה שאת/ה באמת יודע/ת.", "הבה נראה מה זוכר הקורא שלי...", "האבנים לוחשות לי שאלה נוספת."], L_OK = ["כן... האבנים לא משקרות.", "בדיוק כפי שראיתי.", "יפה. את/ה רואה מבעד לערפל.", "החול זוכר – וגם את/ה."], L_BAD = ["לא זה מה שהאבנים הראו.", "הבחירה הזו... שגויה.", "חייך תלויים בבחירות שלך. זכור/זכרי זאת."];
  OV.set("idle", "שב. האבנים כבר מחכות לך.", 0);
  const fmtS = v => String(v);
  const menu = () => {
    OV && OV.set("idle", "בחר/י את עומק הנבואה.", 0);
    qc.innerHTML = `<div class="eyebrow" style="color:#c9a8ff">האבנים זוהרות על השולחן</div><h3 style="font-size:36px;color:#e8d8ff">${gx("בחר/י את עומק הנבואה")}</h3>
     <p>10 שאלות על עולם הסדרה. ${PER} שניות לכל שאלה – ומי שעונה מהר מקבל בונוס.</p>
     <div class="qbooks">${Object.entries(QBOOKS).map(([k, n]) => { const ok = k === "all" ? readKeys().length > 0 : canB(k); return `<button data-b="${k}" class="${k === book ? "on" : ""}${ok ? "" : " lockb"}" ${ok ? "" : `aria-disabled="true" title="נפתח אחרי שמסמנים באזור האישי שקראתם את הספר"`}>${ok ? "" : "🔒 "}${k === "all" && readKeys().length < 3 ? "כל מה שקראתי" : n}<small>${ok ? QBANK.filter(q => k === "all" ? readKeys().includes(q[0]) : q[0] === k).length + " שאלות" + (k === "start" ? " · בלי ספוילרים" : "") : "לקוראי הספר"}</small></button>`; }).join("")}</div>
     ${readKeys().length < 3 ? `<div class="qgate">📖 ${readKeys().length ? "ליידי אוב שואלת רק על ספרים שקראתם, כדי לא לחשוף ספוילרים." : "אפשר להתחיל בחידון למתחילים, בלי ספוילרים. קראתם כבר ספר?"} <a href="#me">${gx("סמן/סמני")} באזור האישי אילו ספרים ${gx("קראת")}</a>.</div>` : ""}
     <ul class="qrules"><li>תשובה מהירה = בונוס זמן</li><li>רצף תשובות נכונות = בונוס רצף</li><li>פעם אחת במשחק: "רמז מהאבנים" מסיר שתי תשובות שגויות</li></ul>
     ${playerBlock()}
     <div class="diff" style="justify-content:flex-start">${Object.keys(LV).map(k => `<button data-l="${k}" class="${k === level ? "on" : ""}">${LV[k]}</button>`).join("")}</div>
     <button class="btn fire" id="qgo">שאלי, ליידי אוב</button> ${muteBtn()}${musBtn()}`;
    qc.querySelectorAll(".diff button").forEach(b => b.onclick = () => { level = b.dataset.l; qc.querySelectorAll(".diff button").forEach(x => x.classList.toggle("on", x === b)); qboard(); });
    qc.querySelectorAll(".qbooks button").forEach(b => b.onclick = () => { if (b.classList.contains("lockb")) { window.toast && toast("📖", "הספר עוד לא סומן", "סמנו באזור האישי שקראתם אותו, והשאלות עליו ייפתחו."); return; } book = b.dataset.b; qc.querySelectorAll(".qbooks button").forEach(x => x.classList.toggle("on", x === b)); qboard(); });
    $("#qgo").onclick = () => { if (!ensurePlayer(qc)) return; if (!pool().length) { window.toast && toast("📖", "אין עדיין שאלות בשבילך", "סמנו באזור האישי אילו ספרים קראתם."); return; } SND.init(); SND.fx.magic(); begin(); };
  };
  const readKeys = () => ["fire", "sand", "salt"].filter(k => window.hasRead ? hasRead(k) : true);
  const canB = k => k === "start" || readKeys().includes(k);
  if (!readKeys().length) book = "start"; else if (book !== "all" && !canB(book)) book = "all";
  const shuffle = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const pool = () => {
    const ord = { easy: ["easy", "medium", "hard"], medium: ["medium", "easy", "hard"], hard: ["hard", "medium", "easy"] }[level];
    const inBook = QBANK.filter(q => book === "all" ? readKeys().includes(q[0]) : q[0] === book && canB(book));
    return ord.flatMap(l => shuffle(inBook.filter(q => q[1] === l))).slice(0, N).map(q => [q[2], q[3]]);
  };
  const begin = () => { $("#v-quiz .ovhero").scrollIntoView({ behavior: "smooth", block: "start" }); MUS.play("ov"); const P = window.getPerks ? getPerks() : {}; st = { P, per: PER + (P.qtime || 0), qs: shuffle(pool()), i: 0, score: 0, right: 0, streak: 0, best: 0, hint: 1 + (P.hints || 0), hintUsed: false, second: P.second || 0 }; ask(); };
  const ask = () => {
    OV.set("think", st.i === 0 ? "נתחיל. האבנים כבר זוהרות..." : pickL(L_ASK), st.i / st.qs.length);
    const [q, opts] = st.qs[st.i], correct = opts[0], sh = shuffle(opts); let left = st.per, done = false;
    qc.innerHTML = `<div class="qmeta"><span>שאלה ${st.i + 1} מתוך ${st.qs.length}</span><span>${st.streak > 1 ? `<b class="streak">רצף ×${st.streak}</b> · ` : ""}ניקוד: ${st.score}</span></div><div class="qbar"><i id="qt" style="width:100%"></i></div>
     <div class="q">${esc(q)}</div><div class="ans">${sh.map(o => `<button>${esc(o)}</button>`).join("")}</div>
     <div class="qtools"><button class="btn ghost" id="qhint" ${st.hint ? "" : "disabled"}>✦ רמז מהאבנים${st.hint > 1 ? ` (${st.hint})` : ""}</button>${muteBtn()}${musBtn()}</div><p id="qfb" style="min-height:28px;margin-top:12px"></p>`;
    $("#qhint").onclick = () => { if (!st.hint || done) return; st.hint--; st.hintUsed = true; $("#qhint").disabled = true; SND.fx.magic(); OV.set("think", "האבנים לוחשות... שתיים מהתשובות שקריות.", null); qc.querySelectorAll(".ans button").forEach(b => b.dataset.w = b.textContent === correct ? "" : "1"); shuffle([...qc.querySelectorAll('.ans button[data-w="1"]')]).slice(0, 2).forEach(b => { b.disabled = true; b.classList.add("gone"); }); };
    const btns = [...qc.querySelectorAll(".ans button")];
    const end = picked => {
      if (done) return;
      if (picked && picked.textContent !== correct && st.second > 0) { st.second--; picked.classList.add("bad"); picked.disabled = true; SND.fx.bad(); $("#qfb").textContent = "⚓ היתרון שלך הציל אותך – יש לך עוד ניסיון אחד."; return; }
      done = true; clearInterval(timer);
      btns.forEach((b, i) => { if (sh[i] === correct) b.classList.add("ok"); else if (b === picked) b.classList.add("bad"); b.disabled = true; });
      const ok = picked && picked.textContent === correct;
      OV.set(ok ? "happy" : picked ? "sad" : "timeout", ok ? pickL(L_OK) : picked ? pickL(L_BAD) : "הזמן אזל... גם החול אינו מחכה לאיש.", (st.i + 1) / st.qs.length);
      if (ok) { st.streak++; st.best = Math.max(st.best, st.streak); const bonus = st.streak > 1 ? Math.round(Math.min(st.streak - 1, 5) * 25 * (st.P.streak || 1)) : 0, pts = 100 + Math.round(left) * 5 + bonus; st.score += pts; st.right++; SND.fx.ok(); $("#qfb").textContent = `"האבנים לא משקרות." +${pts}${bonus ? ` (כולל בונוס רצף ${bonus})` : ""}`; }
      else { st.streak = 0; SND.fx.bad(); vib(60); }
      if (!ok) $("#qfb").textContent = picked ? `"לא זה מה שהאבנים הראו." התשובה: ${correct}` : `"הזמן אזל..." התשובה: ${correct}`;
      setTimeout(() => { st.i++; st.i < st.qs.length ? ask() : over(); }, 1700);
    };
    btns.forEach(b => b.onclick = () => end(b));
    timer = setInterval(() => { left -= .1; const el = $("#qt"); if (el) { el.style.width = Math.max(0, left / st.per * 100) + "%"; el.classList.toggle("hurry", left < 5); } if (left < 5 && Math.abs(left - Math.round(left)) < .05) SND.fx.tick(); if (left <= 0) end(null); }, 100);
  };
  const over = async () => {
    st.right >= 6 ? SND.fx.win() : SND.fx.lose();
    const key = (book === "all" ? "" : book + "_") + level;
    await saveScore("quiz", key, st.score, "high");
    const { rows } = await loadBoard("quiz", key, "high");
    window.addXP && addXP(st.right * 10 + (st.right === st.qs.length ? 50 : 0), "חידון ליידי אוב");
    award("quiz_first"); if (st.right === st.qs.length) { award("quiz_perfect"); if (!st.hintUsed) award("quiz_nohint"); }
    if (st.best >= 5) award("quiz_streak"); if (addSet("quiz_lv", level).length >= 3) award("quiz_levels");
    if (book !== "all" && book !== "start" && addSet("quiz_bk", book).length >= 3) award("quiz_books");
    const beat = rows.length ? Math.round(rows.filter(r => r.value < st.score).length / rows.length * 100) : 0;
    const proph = gx(prophecy(st.score, st.right, st.qs.length));
    OV.set("final", "קרב/י אליי... יש לי נבואה בשבילך.", 1);
    const verdict = st.right >= 9 ? "האבנים זוהרות בזהב. את/ה רואה את מה שנסתר מאחרים." : st.right >= 6 ? "את/ה בדרך הנכונה. הבחירות שלך – רובן נכונות." : "\"חייך תלויים בבחירות שלך.\" כדאי לחזור לספרים...";
    qc.innerHTML = `<div class="eyebrow" style="color:#c9a8ff">הנבואה הושלמה · ${QBOOKS[book]} · רמה ${LV[level]}</div><h3 style="font-size:46px;color:#e8d8ff">${st.score} נקודות</h3>
     <p class="lead" style="color:#e8d8ff">${st.right} תשובות נכונות מתוך ${st.qs.length}. ${gx(verdict)}</p>
     ${rows.length > 1 ? `<p>התוצאה שלך גבוהה מ־${beat}% מהתוצאות בטבלה.</p>` : ""}
     <div class="proph"><div class="k">הנבואה של ליידי אוב</div><p id="prophtxt"></p></div>
     <p>הרצף הארוך ביותר: ${st.best}</p>
     <button class="btn fire" id="qagain">עוד נבואה</button> <button class="btn ghost" id="qshare">העתקת התוצאה</button>`;
    $("#qshare").onclick = e => copyText(`🔮 ${gx("קיבלתי")} ${st.score} נקודות בחידון של ליידי אוב (${st.right}/${st.qs.length}, ${QBOOKS[book]}, רמה ${LV[level]}). הנבואה שלי: "${proph}" – עולם אחר מאת דניאל רימון`, e.currentTarget);
    { const el = $("#prophtxt"); let i = 0; const tm = setInterval(() => { if (!el.isConnected) return clearInterval(tm); el.textContent = proph.slice(0, ++i); if (i >= proph.length) clearInterval(tm); }, 35); }
    setTimeout(() => OV.set("final", "זו הנבואה שלך. זכור/זכרי אותה.", 1), 2600);
    $("#qagain").onclick = menu;
    qboard();
  };
  menu(); qboard();
  document.addEventListener("store-ready", qboard);
};

window.refreshPortal && refreshPortal();
const h = location.hash.slice(1);
if (h === "fire") initFire();
if (h === "quiz") initQuiz();
}
