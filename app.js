{
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
window.$ = $; window.esc = esc;

/* ---------- אחסון מקומי ---------- */
/* תצוגת מבקר אנונימי (לבעלים): נתונים זמניים בלשונית בלבד, בלי מאגר – עד סגירת העמוד */
const ANON = (() => { try { return sessionStorage.getItem("aw_anon") === "1"; } catch (e) { return false; } })();
window.ANON = ANON;
const LS = ANON ? {
  get(k, d) { try { const v = sessionStorage.getItem("aw_anon_" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { sessionStorage.setItem("aw_anon_" + k, JSON.stringify(v)); } catch (e) {} }
} : {
  get(k, d) { try { const v = localStorage.getItem("aw_" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("aw_" + k, JSON.stringify(v)); } catch (e) {} }
};
window.setAnon = on => { try { if (on) sessionStorage.setItem("aw_anon", "1"); else Object.keys(sessionStorage).filter(k => k.startsWith("aw_anon")).forEach(k => sessionStorage.removeItem(k)); } catch (e) {} location.hash = "#portal"; location.reload(); };
window.LS = LS;
let PLAYER = LS.get("player", null);
window.getPlayer = () => PLAYER;
/* התאמת מגדר: "את/ה", "לוחם/ת", "חזור/חזרי" */
window.gx = str => {
  const g = PLAYER && PLAYER.gender; if (g !== "m" && g !== "f") return str;
  const unfinal = w => w.replace(/[םןךףץ]$/, c => ({ "ם": "מ", "ן": "נ", "ך": "כ", "ף": "פ", "ץ": "צ" }[c]));
  return String(str).replace(/([^\s\/]+)\/([^\s\/.,!?:;"]+)([.,!?:;"]*)/g, (all, a, b, p) => {
    if (/^ש?את$/.test(a) && b === "ה") return (g === "m" ? a + "ה" : a) + p;
    if (b.length <= 2) return (g === "m" ? a : unfinal(a) + b) + p;
    return (g === "m" ? a : b) + p;
  });
};

/* ---------- מאגר משותף (db) עם נפילה לאחסון מקומי ---------- */
const Store = { db: null, uid: null, ready: false };
window.Store = Store;
(async () => {
  try {
    if (ANON || !window.claude || !claude.use) return;
    const [db, user] = await Promise.all([claude.use("db"), claude.use("user")]);
    if (!db || !user) return;
    Store.db = db; Store.uid = await user.id(); Store.ready = !!Store.uid;
    if (PLAYER && Store.ready) saveSignup(PLAYER);
    document.dispatchEvent(new Event("store-ready"));
  } catch (e) {}
})();
async function saveSignup(p) {
  if (!Store.ready) return;
  try { await Store.db.doc("signups/" + Store.uid).set({ name: p.name, age: p.age, gender: p.gender || "x", at: p.at }); } catch (e) {}
}
/* שיאים: game = "fire"|"quiz", level, value; better = "low"|"high" */
window.saveScore = async (game, level, value, better) => {
  const name = window.getAccount && getAccount() ? getAccount().nick : PLAYER ? PLAYER.name : "אורח";
  const loc = LS.get("lb_" + game, []);
  loc.push({ name, level, value, at: Date.now(), me: true });
  LS.set("lb_" + game, loc.slice(-200));
  if (!Store.ready) return;
  try {
    const ref = Store.db.doc(game + "/" + Store.uid);
    const snap = await ref.get();
    const cur = snap.exists ? snap.data() : {};
    const old = cur[level];
    const isBetter = old == null || (better === "low" ? value < old : value > old);
    if (isBetter) await ref.set(Object.assign({}, cur, { name, [level]: value }));
  } catch (e) {}
};
window.loadBoard = async (game, level, better) => {
  let rows = LS.get("lb_" + game, []).filter(r => r.level === level).map(r => ({ name: r.name, value: r.value, me: r.me && PLAYER && r.name === PLAYER.name }));
  let shared = false;
  if (Store.ready) {
    try {
      const q = await Store.db.collection(game).get();
      const s = q.docs.map(d => ({ id: d.id, name: d.data().name, value: d.data()[level], me: d.id === Store.uid })).filter(r => typeof r.value === "number");
      if (s.length) { rows = s; shared = true; }
    } catch (e) {}
  }
  rows.sort((a, b) => better === "low" ? a.value - b.value : b.value - a.value);
  return { rows: rows.slice(0, 10), shared };
};

/* ---------- שמיים: גחלים, עלי מלח וברקים אדומים ---------- */
{
  const c = $("#sky"), x = c.getContext("2d"); let W, H, P = [], stars = [];
  const fit = () => { W = c.width = innerWidth; H = c.height = innerHeight; stars = Array.from({ length: 140 }, () => [Math.random() * W, Math.random() * H * .7, Math.random() * 1.4 + .2, Math.random()]); };
  fit(); addEventListener("resize", fit);
  const spawn = () => ({ x: Math.random() * W, y: H + 10, vy: -(.3 + Math.random() * .9), vx: (Math.random() - .5) * .4, r: Math.random() * 2.2 + .6, leaf: Math.random() < .18, a: Math.random() * 6, life: 1 });
  for (let i = 0; i < 60; i++) { const p = spawn(); p.y = Math.random() * H; P.push(p); }
  let bolt = null, next = performance.now() + 7000;
  const red = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const frame = t => {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#081022"); g.addColorStop(.6, "#0a0f1c"); g.addColorStop(1, "#140b0c");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (const s of stars) { x.globalAlpha = .4 + .4 * Math.sin(t / 900 + s[3] * 9); x.fillStyle = "#cfd8ff"; x.fillRect(s[0], s[1], s[2], s[2]); }
    x.globalAlpha = 1;
    x.fillStyle = "rgba(255,240,210,.85)"; x.beginPath(); x.arc(W * .12, H * .16, 34, 0, 7); x.fill();
    x.fillStyle = "rgba(255,240,210,.08)"; x.beginPath(); x.arc(W * .12, H * .16, 80, 0, 7); x.fill();
    for (const p of P) {
      p.y += p.vy; p.x += p.vx + Math.sin(t / 1200 + p.a) * .2; p.a += .01;
      if (p.leaf) { x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = "rgba(190,40,40,.55)"; x.beginPath(); x.ellipse(0, 0, 5, 2.2, 0, 0, 7); x.fill(); x.restore(); }
      else { x.fillStyle = `rgba(255,${120 + (p.r * 30 | 0)},40,${.35 + .4 * Math.sin(t / 300 + p.a)})`; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); }
      if (p.y < -20) Object.assign(p, spawn());
    }
    if (!red && t > next) { bolt = { t, pts: makeBolt() }; next = t + 9000 + Math.random() * 12000; $("#flash").classList.add("on"); setTimeout(() => $("#flash").classList.remove("on"), 160); }
    if (bolt && t - bolt.t < 350) {
      x.strokeStyle = `rgba(255,60,70,${1 - (t - bolt.t) / 350})`; x.lineWidth = 2.5; x.shadowColor = "#ff2030"; x.shadowBlur = 18;
      x.beginPath(); bolt.pts.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke(); x.shadowBlur = 0;
    }
    if (!red) requestAnimationFrame(frame);
  };
  const makeBolt = () => { let px = W * (.4 + Math.random() * .55), py = 0; const a = [[px, py]]; while (py < H * .55) { px += (Math.random() - .5) * 60; py += 20 + Math.random() * 30; a.push([px, py]); } return a; };
  requestAnimationFrame(frame);
}

/* ---------- ספירה לאחור למבצע ---------- */
{
  const end = new Date(CONFIG.saleEnd).getTime(), cd = $("#cd"), sale = $("#sale");
  if (CONFIG.saleUrl && CONFIG.saleUrl.startsWith("https://")) { sale.href = CONFIG.saleUrl; sale.target = "_blank"; sale.rel = "noopener"; }
  const tick = () => {
    const ms = end - Date.now();
    if (ms <= 0) { sale.classList.add("hide"); document.body.classList.add("nosale"); document.documentElement.style.setProperty("--saleH", "0px"); return; }
    const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    cd.innerHTML = [[d, "ימים"], [h, "שעות"], [m, "דק'"], [s, "שנ'"]].map(([v, l]) => `<span>${String(v).padStart(2, "0")}<small>${l}</small></span>`).join("");
  };
  tick(); setInterval(tick, 1000);
}

/* ---------- חלון ---------- */
const modal = $("#modal");
window.openModal = html => { $("#mbody").innerHTML = html; modal.classList.remove("hide"); $("#mx").focus(); };
const closeModal = () => modal.classList.add("hide");
$("#mx").onclick = closeModal;
modal.onclick = e => { if (e.target === modal) closeModal(); };
addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
document.addEventListener("click", e => {
  const z = e.target.closest("[data-zoom]");
  if (z) openModal(`<img class="zoomimg" src="${esc(z.dataset.zoom)}" alt="${esc(z.alt || "")}">`);
});

/* ---------- דיוקן מצויר ---------- */
const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const LOOKS = {
  "קלריס רודניק": { hair: "#141010", eye: "#8a8f98", patch: 1, short: 1, f: 1 }, "זאב רודניק": { hair: "#2a1d14", eye: "#6a5a3a", scar: 1 },
  "חיים רודניק": { hair: "#3a2414", eye: "#5a6a8a" }, "לוטם רודניק": { hair: "#c9b27a", eye: "#6a7a8a", scar: 1, short: 1 },
  "אתגר הינדל": { hair: "#3a2a1a", eye: "#7a5a2a", beard: 1, cigar: 1 }, "דובה מילק": { hair: "#5a4a3a", eye: "#6a7a5a", beard: 1 },
  "אושר חן": { hair: "#c8c8d0", eye: "#7a9a8a", f: 1, long: 1 }, "מאיר קאי": { hair: "#3a2a1a", eye: "#d08a3a" },
  "ריבלין": { bald: 1, eye: "#a07a2a", scar: 1 }, "אורפז": { hair: "#2a1a10", eye: "#c9c04a", f: 1, long: 1 },
  "דוריאן": { hair: "#1a120c", eye: "#5a4a3a", long: 0, beard: 1 }, "שי דבראל": { hair: "#d8d8d8", eye: "#e8e8f0", blind: 1, beard: 1 },
  "סימון קאי": { hair: "#e8d08a", eye: "#6a8aa0", f: 1, short: 1 }, "ליסה חמד": { hair: "#3a2414", eye: "#7a5a3a", f: 1, long: 1, curly: 1 },
  "אמיר": { hair: "#120c08", eye: "#5a3a1a", curly: 1 }, "הוד כוכב": { hair: "#0c0c0c", eye: "#4a4a5a", mustache: 1 },
  "קונלי": { hair: "#5a3a1a", eye: "#7a8a5a" }, "הרוח הסוערת": { hood: 1, eye: "#ff4040" }, "נילי מילק": { hair: "#6a3a1a", eye: "#7a9a5a", f: 1, long: 1 }
};
const FEM = /^(קלריס|קלרה|לריאן|חני|מרינה|אופל|דינור|צוף|נילי|אושר|אליאן|סימון|ליסה|מאיר-|לילית|נירית|סימונה|סיגל|עדי|לילך|דליה|מירה|סימה|טליה|נתנאלה|לידר|מריסה|דינה|אדווה|נוגה|ברוריה|שרה|תהילה|נלי|ויקטוריה|לידן|גאולה|לונה|לילה|שרונה|מרגלית|בתי|זהורית|נרקיס|דניה|ברכה|טלין|נאמנה|עתירה|אלמה|ברית|אלית|מיקה|שלומית|טאיה|אליענה|ליטל|ברין|יורית|תגל|ילין|יראת|ארמינה|יופיה|יהלומית|שילת|ברטה|שרי|לירי|רימונה|יהודית|טלי|קורני|אלינה|תמי|גיטל|אוקסנה|ארבל|אידה|טינה|טבת|אשירה|ליזה|אמירה|ספיר|אמת|ורד|צלילית|טיאל|מיכל|נטע|מרי|גילת|סביון|תיקי|סיוונה|רימונה|שמחה|שמש|לילן|אלין|נימה|מיטל|לימור|ליאורה)/;
window.portrait = (name, color) => {
  const h = hash(name), L = LOOKS[name] || {}, f = L.f ?? FEM.test(name);
  const hair = L.hair || ["#1d1510", "#3a2414", "#6b4a26", "#a07a3c", "#2a1a10", "#7a2a14"][h % 6];
  const eye = L.eye || ["#c9a33a", "#7fbf6a", "#7a8fb0", "#c9772b", "#9a7fd0"][(h >> 3) % 5];
  const long = L.long ?? (f && !L.short), skin = ["#c79a78", "#b8866a", "#d4a88a", "#a87458"][(h >> 6) % 4], c = color || "#3b4a6b", id = "p" + h;
  return `<svg viewBox="0 0 150 190" role="img" aria-label="דיוקן מאויר של ${esc(name)}"><defs><radialGradient id="${id}" cx="50%" cy="28%"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="#05070d"/></radialGradient>
  <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="${skin}"/><stop offset="1" stop-color="#7a5040"/></linearGradient></defs>
  <rect width="150" height="190" fill="url(#${id})"/>
  ${Array.from({ length: 6 }, (_, i) => `<circle cx="${(h >> i) % 150}" cy="${(h >> (i + 3)) % 120}" r="1" fill="#ffb15c" opacity=".6"/>`).join("")}
  ${long ? `<path d="M38 74 Q30 150 22 190 L128 190 Q120 150 112 74Z" fill="${hair}"/>` : ""}
  <path d="M14 190 Q20 136 75 128 Q130 136 136 190Z" fill="#1a1420"/><path d="M52 132 L75 160 L98 132" fill="none" stroke="${c}" stroke-width="3" opacity=".8"/>
  <rect x="64" y="108" width="22" height="24" fill="url(#${id}s)"/>
  <ellipse cx="75" cy="80" rx="29" ry="36" fill="url(#${id}s)"/>
  ${L.hood ? `<path d="M30 190 Q28 60 75 30 Q122 60 120 190 Q108 120 75 112 Q42 120 30 190Z" fill="#0a0a12"/><ellipse cx="75" cy="84" rx="30" ry="36" fill="#05050a"/>` : L.bald ? "" : `<path d="M45 76 Q44 36 75 38 Q107 36 105 76 Q98 54 75 54 Q52 54 45 76Z" fill="${hair}"/>${L.curly ? `<g fill="${hair}">${[40, 52, 64, 86, 98, 110].map((x, i) => `<circle cx="${x}" cy="${46 + (i % 2) * 6}" r="9"/>`).join("")}</g>` : ""}`}
  ${L.blind ? `<ellipse cx="63" cy="82" rx="5" ry="3" fill="#e8e8ee"/><ellipse cx="87" cy="82" rx="5" ry="3" fill="#e8e8ee"/>` : `<ellipse cx="63" cy="82" rx="4.5" ry="3.4" fill="#f4eee4"/><circle cx="63" cy="82" r="2.6" fill="${eye}"/><ellipse cx="87" cy="82" rx="4.5" ry="3.4" fill="#f4eee4"/><circle cx="87" cy="82" r="2.6" fill="${eye}"/>`}
  ${L.hood ? `<circle cx="64" cy="84" r="3" fill="${eye}"/><circle cx="86" cy="84" r="3" fill="${eye}"/>` : ""}
  <path d="M57 74 Q63 71 69 74 M81 74 Q87 71 93 74" stroke="${hair}" stroke-width="2" fill="none"/>
  ${L.patch ? `<ellipse cx="63" cy="82" rx="8" ry="7" fill="#111"/><path d="M47 70 L104 64" stroke="#111" stroke-width="2"/>` : ""}
  ${L.scar ? `<path d="M88 74 L95 100" stroke="#8a3a3a" stroke-width="2"/>` : ""}
  ${L.beard ? `<path d="M50 92 Q52 122 75 124 Q98 122 100 92 Q92 108 75 108 Q58 108 50 92Z" fill="${hair}" opacity=".9"/>` : ""}
  ${L.mustache ? `<path d="M64 97 Q75 92 86 97 Q75 99 64 97Z" fill="${hair}"/>` : ""}
  <path d="M67 101 Q75 ${f ? 105 : 104} 83 101" stroke="#6a3a2a" stroke-width="2" fill="none"/>
  ${L.cigar ? `<rect x="80" y="100" width="20" height="4" fill="#5a3a1a"/><circle cx="101" cy="102" r="2" fill="#ff7a2a"/>` : ""}
  <rect x="3" y="3" width="144" height="184" fill="none" stroke="#8a7550" stroke-width="2" rx="8"/>
  <text x="75" y="180" text-anchor="middle" font-family="Kishuf" font-size="15" fill="#e8c27a">${esc(name.split(" ")[0])}</text></svg>`;
};

/* ---------- פרטי שחקן לפני משחק ---------- */
window.setPlayer = p => { PLAYER = p; LS.set("player", p); saveSignup(p); const w = $("#whoami"); if (w) w.textContent = "✦ " + p.name; };
window.playerBlock = () => PLAYER
  ? `<div class="pblock pchip">${gx("משחק/ת")} בתור <b>${esc(PLAYER.name)}</b> <button type="button" class="pchg">החלפה</button></div>`
  : playerForm();
const playerForm = () => `<form class="pblock pform" onsubmit="return false"><div class="prow">
   <label>שם<input class="pn" maxlength="30" autocomplete="nickname" placeholder="השם בטבלת השיאים" value="${esc(PLAYER?.name || "")}"></label>
   <label>גיל<input class="pa" type="number" min="6" max="120" inputmode="numeric" value="${PLAYER?.age || ""}"></label></div>
   <div class="pg">${[["m", "זכר"], ["f", "נקבה"], ["x", "אחר"]].map(([v, l]) => `<label><input type="radio" name="pg" value="${v}" ${(PLAYER?.gender || "x") === v ? "checked" : ""}> ${l}</label>`).join("")}</div>
   <div class="perr" role="alert"></div></form>`;
document.addEventListener("click", e => { const b = e.target.closest(".pchg"); if (b) b.closest(".pblock").outerHTML = playerForm(); });
window.ensurePlayer = root => {
  const f = root.querySelector(".pform"); if (!f) return !!PLAYER;
  const name = f.querySelector(".pn").value.trim(), age = +f.querySelector(".pa").value, gender = (f.querySelector("input[name=pg]:checked") || {}).value || "x";
  const err = !name ? "נא לכתוב שם" : !(age >= 6 && age <= 120) ? "נא לכתוב גיל" : "";
  f.querySelector(".perr").textContent = err; if (err) return false;
  setPlayer({ name, age, gender, at: new Date().toISOString() }); return true;
};

/* ---------- רינדור עמודים ---------- */
const head = (eyebrow, title, lead) => `<div class="sect-h"><div><div class="eyebrow">${eyebrow}</div><h2>${title}</h2>${lead ? `<p class="lead">${lead}</p>` : ""}</div></div>`;
const R = {};

const prBook = r => { const m = BOOKS.filter(b => b.img && r.book.includes(b.title)); return r.book === "הסדרה" ? BOOKS.filter(b => b.img).slice(-1)[0] : m[m.length - 1]; };
const prCovers = r => { const b = prBook(r); return b ? `<span class="prc"><img src="${b.img}" alt="${esc(b.title)}" title="${esc(b.title)}"></span>` : ""; };
/* ערבוב: לא שתי ביקורות על אותו ספר ברצף (גם במעבר של הלולאה) */
const mixPraise = () => {
  const g = {}; PRAISE.forEach(r => { const k = (prBook(r) || {}).title || r.book; (g[k] = g[k] || []).push(r); });
  const out = []; let last = null;
  while (out.length < PRAISE.length) {
    const ks = Object.keys(g).filter(k => g[k].length && k !== last).sort((x, y) => g[y].length - g[x].length);
    const k = ks.length ? ks[0] : Object.keys(g).find(k => g[k].length);
    out.push(g[k].shift()); last = k;
  }
  return out;
};
/* אייקונים מעוצבים לכרטיסי העמוד הראשי – קו זהב, בסגנון סמלי היחידות */
const TICON = {
  fire: `<path d="M32 6c3 8 12 12 12 24a12 12 0 0 1-24 0c0-6 3-9 5-12 0 5 2 8 5 9-2-7 0-15 2-21z"/><path d="M32 30c2 3 5 5 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9z"/><path d="M20 50h24M24 50l-2 8h20l-2-8"/>`,
  quiz: `<circle cx="32" cy="27" r="16"/><path d="M24 22a9 9 0 0 1 7-6"/><path d="M18 52h28l-4-9H22z"/><circle cx="12" cy="56" r="2.5"/><circle cx="52" cy="56" r="2.5"/><path d="M29 30l3-6 3 6-3 3z"/>`,
  books: `<path d="M8 14c8-3 17-3 24 3 7-6 16-6 24-3v36c-8-3-17-3-24 3-7-6-16-6-24-3z"/><path d="M32 17v36"/><path d="M14 22c5-1 9 0 12 2M14 30c5-1 9 0 12 2M38 24c3-2 7-3 12-2M38 32c3-2 7-3 12-2"/>`,
  author: `<path d="M50 8C32 12 20 28 16 50l6-3c2-10 8-18 14-22-5 6-9 13-11 21 14-6 24-20 25-38z"/><path d="M16 50l-4 8"/><path d="M30 58h24"/>`,
  map: `<path d="M8 16l14-6 20 6 14-6v38l-14 6-20-6-14 6z"/><path d="M22 10v38M42 16v38"/><path d="M32 22c-5 0-8 4-8 8 0 6 8 13 8 13s8-7 8-13c0-4-3-8-8-8z"/><circle cx="32" cy="30" r="2.5"/>`,
  trees: `<rect x="24" y="6" width="16" height="9" rx="2"/><rect x="6" y="30" width="16" height="9" rx="2"/><rect x="42" y="30" width="16" height="9" rx="2"/><rect x="24" y="49" width="16" height="9" rx="2"/><path d="M32 15v8M14 23h36M14 23v7M50 23v7M14 39v4h18v6"/>`,
  chars: `<circle cx="32" cy="20" r="9"/><path d="M16 56c0-10 7-17 16-17s16 7 16 17"/><circle cx="12" cy="26" r="6"/><path d="M2 52c0-7 4-12 10-12"/><circle cx="52" cy="26" r="6"/><path d="M62 52c0-7-4-12-10-12"/>`,
  army: `<path d="M32 8l18 6v14c0 13-8 22-18 28-10-6-18-15-18-28V14z"/><path d="M14 24c-5 0-9-3-11-7 4 0 8 1 11 3M50 24c5 0 9-3 11-7-4 0-8 1-11 3"/><path d="M32 22l3 7h7l-6 4 2 7-6-4-6 4 2-7-6-4h7z"/>`,
  rebels: `<path d="M32 8l20 34H12z"/><path d="M32 56L12 22h40z"/><path d="M10 60h44"/>`,
  creatures: `<path d="M14 8c4 14 4 30-2 48M28 6c3 16 3 32-2 50M42 8c3 14 3 28-2 46"/><path d="M52 12c2 10 1 20-3 28"/>`,
  kibbutz: `<path d="M18 58V22h14v36"/><path d="M14 22h22l-11-12z"/><path d="M21 30h8M21 38h8"/><path d="M36 58V40l10-8 10 8v18"/><path d="M4 58h58"/><path d="M43 58v-8h6v8"/>`,
  storm: `<path d="M18 34a10 10 0 0 1 2-20 14 14 0 0 1 26 2 9 9 0 0 1 0 18z"/><path d="M34 36l-8 12h8l-6 12 14-16h-8l6-8z"/><path d="M16 42l-3 6M48 42l-3 6M22 50l-2 4"/>`
};
const TCOL = { fire: "#ff7a2a", quiz: "#a77bff", books: "#e8c27a", author: "#e8c27a", map: "#5fb7a8", trees: "#c9a46a", chars: "#e8c27a", army: "#6aa7ff", rebels: "#4f8dff", creatures: "#c25a4a", kibbutz: "#8fbf6a", storm: "#ff5a5a" };
const ticon = h => `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${TICON[h] || ""}</svg>`;
R.portal = () => { const D = window.dailyInfo ? dailyInfo() : null, BC = window.badgeCount ? badgeCount() : [0, 13], unl = LS.get("storm_unlock", false); return `<div class="band"><div class="wrap">
 <div class="hero"><div>
  <div class="eyebrow">ברוכים הבאים לעולם אחר</div>
  <h1>סדרת עולם אחר</h1>
  <p class="lead">סדרת מדע בדיוני ודיסטופיה ישראלית מאת דניאל רימון. בישראל של העתיד, מדינה שמקדשת את הכוח, נער אחד גדל בקיבוץ שמסתיר ממנו סוד. כשהוא מגלה אותו, הוא נאלץ לברוח: אל החומות של תל־אביב, אל יער עצי המלח, ואל הלילה שבו הרוח מראה את כוחה. ארבעה ספרים ועולם שלם שמחכה לכם.</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"><a class="btn fire" href="#games">למשחקים</a><a class="btn ghost" href="#books">הכירו את הספרים</a></div>
 </div><div class="books3"><img src="img/book_salt.webp" alt="העיר ביער עצי המלח"><img src="img/book_sand.webp" alt="החול זוכר"><img src="img/book_fire.webp" alt="טקס האש"></div></div>
 <section class="play">
  ${(() => { const d = new Date(), day = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), QL = (() => { const r = window.ACC_READ ? ACC_READ() : null; if (!r) return QUOTES; const ok = BOOKS.filter(b => r[b.id]).map(b => b.title).concat(["ליל הסער"]); const f = QUOTES.filter(q => ok.includes(q.book)); return f.length ? f : QUOTES; })(), Q = QL[(day + d.getFullYear()) % QL.length], B = BOOKS.find(b => b.title === Q.book);
   return `<figure class="pcard pquote"><div class="eyebrow">✦ הציטוט היומי</div><blockquote>"${esc(Q.q)}"</blockquote><figcaption>${B && B.img ? `<img src="${B.img}" alt="">` : `<img src="img/card_storm.webp" alt="">`}<span><b>${esc(Q.by)}</b>מתוך "${esc(Q.book)}"</span></figcaption></figure>`; })()}
  <a class="pcard pgame" href="#fire" style="--bg:url(img/fire_game.jpg)"><div class="eyebrow">🔥 משחק</div><h3>טקס האש</h3><p>${D ? `האתגר של היום: ${esc(D.name)}. ` : ""}30 מתקנים, ארבעה מחוזות ושעון חול שלא מחכה לאף אחד.</p><span class="btn fire">לטקס האש</span></a>
  <a class="pcard pgame" href="#quiz" style="--bg:url(img/ladyov.jpg)"><div class="eyebrow">🔮 משחק</div><h3>חידון ליידי אוב</h3><p>שאלות לפי הספרים שקראתם, שלוש רמות, ונבואה אישית מהאבנים בסוף.</p><span class="btn fire">לשאול את האבנים</span></a>
  <a class="pcard pgame" href="#quest" style="--bg:url(img/quest_forest.jpg)"><div class="eyebrow">🗺 משחק הרפתקה</div><h3>מסע אל ליל הסער</h3><p>עלילה חדשה בעולם של הספרים: דמויות, חידות וחפצים בין תל־אביב, תל־סתיו והקיבוצים.</p><span class="btn fire">לצאת למסע</span></a>
 </section>
 <section class="praise"><div class="ph"><div><h2>מה הקוראים אומרים</h2><p class="lead" style="margin:0">ע-ברית: "טקס האש" ★ 4.6 · "החול זוכר" ★ 4.5 · <a href="https://blinker.co.il/%D7%92%D7%9C%D7%99%D7%9C-%D7%9E%D7%A2%D7%A8%D7%91%D7%99/%D7%A4%D7%A0%D7%90%D7%99-%D7%92%D7%9C%D7%99%D7%9C-%D7%9E%D7%A2%D7%A8%D7%91%D7%99/%D7%94%D7%9E%D7%9C%D7%A6%D7%AA-%D7%94%D7%A9%D7%91%D7%95%D7%A2-%D7%A1%D7%93%D7%A8%D7%AA-%D7%94%D7%A1%D7%A4%D7%A8%D7%99%D7%9D-%D7%A2%D7%95%D7%9C%D7%9D-%D7%90%D7%97%D7%A8-%D7%A9%D7%9C-%D7%93%D7%A0/382290/" target="_blank" rel="noopener">המלצת השבוע בבלינקר</a></p></div><div class="stars big">★★★★★</div></div>
  <div class="pr-row"><div class="pr-track" style="--n:${PRAISE.length}">${(L => L.concat(L))(mixPraise()).map((r, i) => `<figure class="pr"${i >= PRAISE.length ? ' aria-hidden="true"' : ""}><blockquote>${esc(r.q)}</blockquote><figcaption>${prCovers(r)}${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.by)}</a>` : esc(r.by)}<span>על "${esc(r.book)}" · ${esc(r.src)}</span></figcaption></figure>`).join("")}</div></div>
  <p style="margin-top:12px"><a class="btn fire" href="#books">לרכישת הספרים</a></p></section>
 <section class="stormteaser"><img src="img/parade_mask.jpg" alt="מסכת מצעד האסיף" loading="lazy"><div><div class="eyebrow" style="color:#ff8a8a">הספר הרביעי · ההזמנה המוקדמת פתוחה</div><h2>ליל הסער מתקרב</h2><p class="lead">לפני הסערה יוצא בתל־סתיו מצעד האסיף: גלימות שחורות, מסכות גולגולת מעוטרות בעלים אדומים, ועגלה אחת שאסור לחשוף את מה שבתוכה.</p><p class="note" style="color:#ffd0c8">🎁 במזמינים מראש: סט מדבקות וסימנייה ממתכת. צפוי לצאת בתחילת 2027.</p><div class="acts" style="display:flex;flex-wrap:wrap;gap:10px"><a class="btn fire" href="${CONFIG.links.storm.grow}" target="_blank" rel="noopener">להזמנה מוקדמת</a><a class="btn ghost" href="#storm">למצעד ולהכנות לליל הסער</a></div></div></section>
 <section class="updboard"><div class="ph2"><h2>לוח עדכונים</h2><a class="more" href="#updates">לכל העדכונים ←</a></div><div class="updgrid small" data-updlist="4" data-short>${window.updList ? updList(4, false, true) : ""}</div></section>
 <section class="buybar" style="--bg:url(img/p_oldmarket.jpg)"><div class="bbin"><div class="bbcov">${BOOKS.filter(b => b.img).map(b => `<img src="${b.img}" alt="${esc(b.title)}">`).join("")}</div>
  <div><div class="eyebrow">סדרת עולם אחר</div><h2>כל הספרים במקום אחד</h2><p>ספרים מודפסים, ספרים דיגיטליים ב־ע-ברית, ו"ליל הסער" בהזמנה מוקדמת. בדצמבר – הפונט "כישוף" במתנה.</p>
  <div class="bbbtn"><a class="btn fire" href="${CONFIG.saleUrl}" target="_blank" rel="noopener">לרכישה ב־GROW</a><a class="btn ghost" href="#books">לכל הספרים</a></div></div></div></section>
 </div></div></div>`; };
document.addEventListener("click", e => { if (e.target.closest("[data-daily]")) LS.set("fire_mode_next", "daily"); });

const linkBtn = (url, label) => url && url.startsWith("https://") ? `<a class="btn ${label === "ע-ברית" ? "ghost" : "fire"}" href="${esc(url)}" target="_blank" rel="noopener">לרכישה ב${label}</a>` : `<span class="btn ghost off">${label} – בקרוב</span>`;
R.books = () => `<div class="band"><div class="wrap">${head("סדרת עולם אחר", "ארבעת הספרים", "לחצו על כריכה כדי לפתוח את התקציר.")}
 ${BOOKS.map(b => { const L = CONFIG.links[b.id] || {}; return `<article class="book${b.soon ? "" : ""}" id="bk-${b.id}">
  ${b.soon ? `<img class="cov" data-open="${b.id}" src="img/card_storm.webp" alt="ליל הסער – בהפקה">` : `<img class="cov" data-open="${b.id}" src="${b.img}" alt="כריכת ${esc(b.title)}">`}
  <div><div class="eyebrow">ספר ${b.n} · ${esc(b.year)}</div><h3 style="font-size:clamp(32px,4vw,46px);color:var(--gold)">${esc(b.title)}</h3>
   ${b.rating ? `<div class="stars">★ ${b.rating.v} · ${b.rating.n} דירוגים ב${b.rating.src}</div>` : ""}
   <div class="syn"><p>${esc(b.blurb)}</p></div>
   <button class="btn ghost" data-open="${b.id}" style="margin-top:8px">התקציר</button>
   ${PRAISE.filter(r => r.book.includes(b.title)).slice(0, 4).map(r => `<div class="quote">"${esc(r.q)}"<cite>– ${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.by)}</a>` : esc(r.by)} · ${esc(r.src)}</cite></div>`).join("")}
   ${b.card && !b.soon ? `<img class="emb" src="${b.card}" alt="קלף הסמל של ${esc(b.title)}" data-zoom="${b.card}" loading="lazy">` : ""}
   <div class="acts">${b.soon ? (L.grow || L.evrit ? `<a class="btn fire" href="${esc(L.grow || L.evrit)}" target="_blank" rel="noopener">להזמנה מוקדמת</a><span class="note" style="display:block;width:100%;margin-top:6px">🎁 במזמינים מראש: סט מדבקות וסימנייה ממתכת · צפוי לצאת בתחילת 2027</span>` : `<span class="btn ghost off">הזמנה מוקדמת – בקרוב</span>`) : linkBtn(L.grow, "GROW") + linkBtn(L.evrit, "ע-ברית")}</div>
  </div></article>`; }).join("")}
 <p class="lead" style="margin-top:20px">בכל רכישה בחודש דצמבר – הפונט "כישוף" במתנה.</p></div></div>`;

/* ----- מפה ----- */
R.map = () => `<div class="band"><div class="wrap">${head("מפת ישראל החדשה", "בחרו עיר", "ארבעה מחוזות, ארבע ערים – ועיר אחת שלעולם אינה נמצאת במקום אחד.")}
 <div class="mapwrap"><div>${ilMap()}</div><div id="cityinfo" class="card citycard"></div></div>
 
 <div id="tazone"></div><div id="cityplaces"></div><div id="citykib"></div>
</div></div>`;
/* עצירת הריחוף כשמצביעים על תל־משווה, כדי שיהיה קל ללחוץ */
document.addEventListener("pointerover", e => { const d = e.target.closest && e.target.closest(".drift"); if (d) d.ownerSVGElement.pauseAnimations(); });
document.addEventListener("pointerout", e => { const d = e.target.closest && e.target.closest(".drift"); if (d && !d.contains(e.relatedTarget)) d.ownerSVGElement.unpauseAnimations(); });
function ilMap() {
  const pins = { aviv: [120, 300], horef: [210, 95], stav: [250, 330], kaits: [175, 560], mashve: [300, 190] };
  return `<svg id="ilmap" viewBox="0 0 380 700" role="img" aria-label="מפת מדינת ישראל החדשה">
  <defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#2a3756" stroke-width="1"/></pattern>
  <linearGradient id="sea" x1="0" x2="1"><stop offset="0" stop-color="#0b2a4a"/><stop offset="1" stop-color="#0d1a30"/></linearGradient></defs>
  <rect width="380" height="700" fill="url(#sea)"/>
  ${Array.from({ length: 18 }, (_, i) => `<path d="M${10 + (i % 3) * 25} ${40 + i * 36} q6 -5 12 0 q6 5 12 0" stroke="#3b6a9a" fill="none" opacity=".6"/>`).join("")}
  <text x="40" y="380" fill="#5a8fc4" font-family="Kishuf" font-size="22" transform="rotate(-90 40 380)">הים התיכון</text>
  <path class="dist" d="M150 30 L290 20 L300 160 L200 200 L120 215 L135 120Z" fill="#cfd8e3" opacity=".22"/>
  <path class="dist" d="M120 215 L200 200 L210 420 L100 420 L95 320Z" fill="#3b7fc4" opacity=".28"/>
  <path class="dist" d="M200 200 L300 160 L330 330 L300 460 L210 420Z" fill="#4f9a5c" opacity=".3"/>
  <path class="dist" d="M100 420 L210 420 L300 460 L210 680 L180 680 Z" fill="#e0b43c" opacity=".25"/>
  <path d="M150 30 L290 20 L300 160 L330 330 L300 460 L210 680 L180 680 L100 420 L95 320 L120 215 L135 120Z" fill="url(#hatch)" stroke="#8a7550" stroke-width="2.5"/>
  ${[["מחוז צפון", 205, 140], ["מחוז מערב", 150, 390], ["מחוז מזרח", 268, 260], ["מחוז דרום", 200, 470]].map(([t, a, b]) => `<text x="${a}" y="${b}" text-anchor="middle" fill="#a9b0c2" font-size="12">${t}</text>`).join("")}
  ${[...CITIES].sort((a, b) => (a.id === "mashve") - (b.id === "mashve")).map(c => { const [px, py] = pins[c.id]; const fl = c.id === "mashve";
    /* תל־משווה מרחפת ומטיילת לאט מעל כל המפה */
    const route = [[300, 190], [250, 70], [170, 120], [120, 250], [160, 370], [255, 420], [240, 540], [195, 640], [140, 480], [230, 300], [300, 190]];
    const drift = fl ? `<animateTransform attributeName="transform" type="translate" dur="80s" repeatCount="indefinite" calcMode="spline" keyTimes="${route.map((_, i) => (i / (route.length - 1)).toFixed(3)).join(";")}" keySplines="${Array(route.length - 1).fill(".45 0 .55 1").join(";")}" values="${route.map(([x, y]) => `${x - px} ${y - py}`).join(";")}"/>` : "";
    return `${fl ? `<g class="drift">${drift}` : ""}<g class="city${fl ? " float" : ""}" data-city="${c.id}" tabindex="0" role="button" aria-label="${c.name}">
     ${fl ? `<ellipse cx="${px}" cy="${py + 16}" rx="44" ry="12" fill="#e9e4ff" opacity=".35"/><ellipse cx="${px - 20}" cy="${py + 12}" rx="22" ry="9" fill="#fff" opacity=".3"/>` : ""}
     <circle class="pin" cx="${px}" cy="${py}" r="13" fill="${c.color}" stroke="#0a0f1c" stroke-width="3"/>
     <text x="${px}" y="${py - 20}" text-anchor="middle" font-family="Kishuf" font-size="21" fill="#efe6d2" stroke="#070b14" stroke-width="3" paint-order="stroke">${c.name}</text></g>${fl ? "</g>" : ""}`; }).join("")}
  </svg>`;
}

/* ----- איורי ערים שאין להן תמונה ----- */
const CITY_ART = {
  horef: () => `<svg viewBox="0 0 640 400" role="img" aria-label="איור: תל־חורף על ההר המושלג"><defs><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1630"/><stop offset="1" stop-color="#4a5a80"/></linearGradient><linearGradient id="hm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7ff"/><stop offset="1" stop-color="#8a98b8"/></linearGradient></defs>
   <rect width="640" height="400" fill="url(#hs)"/><circle cx="520" cy="70" r="28" fill="#f2ecdc"/>
   <path d="M0 400 L0 300 L120 210 L200 250 L330 70 L470 230 L540 190 L640 270 L640 400Z" fill="#2a3656"/>
   <path d="M150 400 L330 70 L520 400Z" fill="url(#hm)"/><path d="M330 70 L300 125 L320 118 L335 140 L350 115 L362 128Z" fill="#fff"/>
   ${Array.from({ length: 34 }, (_, i) => { const r = Math.floor(i / 7), c = i % 7, w = 40 - r * 5, x = 230 + c * (w + 4) - r * 6 + (r % 2) * 10, y = 330 - r * 38; return x < 450 - r * 20 && x > 200 + r * 22 ? `<g><rect x="${x}" y="${y}" width="${w}" height="30" fill="#e8eef8" stroke="#7a8aa8"/><path d="M${x - 3} ${y} L${x + w / 2} ${y - 14} L${x + w + 3} ${y}Z" fill="#c9d4e8"/><rect x="${x + w / 2 - 4}" y="${y + 10}" width="8" height="10" fill="#ffd27a" opacity=".85"/></g>` : ""; }).join("")}
   ${Array.from({ length: 70 }, (_, i) => `<circle cx="${(i * 97) % 640}" cy="${(i * 53) % 400}" r="${1 + (i % 3)}" fill="#fff" opacity=".7"><animate attributeName="cy" values="${(i * 53) % 400};${(i * 53) % 400 + 400}" dur="${6 + (i % 5)}s" repeatCount="indefinite"/></circle>`).join("")}</svg>`,
  kaits: () => `<svg viewBox="0 0 640 400" role="img" aria-label="איור: תל־קיץ במנהרות מתחת לאדמה"><defs><radialGradient id="kg"><stop offset="0" stop-color="#5affd8" stop-opacity=".9"/><stop offset="1" stop-color="#5affd8" stop-opacity="0"/></radialGradient><radialGradient id="kl"><stop offset="0" stop-color="#ffc35a"/><stop offset="1" stop-color="#ffc35a" stop-opacity="0"/></radialGradient></defs>
   <rect width="640" height="400" fill="#1a1008"/><rect width="640" height="110" fill="#2a1a3a"/><path d="M0 110 L70 60 L130 90 L200 40 L270 95 L350 50 L420 100 L520 55 L640 105 L640 120 L0 120Z" fill="#c9a050"/>
   <rect x="470" y="50" width="18" height="60" fill="#3a2a1a"/><rect x="500" y="35" width="18" height="75" fill="#3a2a1a"/><path d="M478 50 q10 -30 -6 -50 M508 35 q12 -25 -4 -35" stroke="#7a6a6a" stroke-width="10" fill="none" opacity=".5"/>
   <path d="M0 120 L640 120 L640 400 L0 400Z" fill="#3a2410"/>
   ${[[60, 170, 220], [300, 240, 300], [120, 320, 260], [430, 170, 180]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="54" rx="27" fill="#120a04"/>`).join("")}
   <rect x="270" y="120" width="34" height="230" fill="#120a04"/><rect x="420" y="190" width="28" height="70" fill="#120a04"/>
   ${[[90, 215], [160, 212], [330, 285], [380, 288], [150, 364], [470, 214], [520, 216], [200, 362], [560, 214]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="22" fill="url(#kg)"><animate attributeName="opacity" values=".5;1;.5" dur="${2 + i % 3}s" repeatCount="indefinite"/></circle><path d="M${x - 5} ${y + 8} q5 -14 10 0Z" fill="#9affea"/>`).join("")}
   ${[[230, 190], [450, 300], [100, 345], [600, 190]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="url(#kl)"/><rect x="${x - 3}" y="${y}" width="6" height="12" fill="#5a4020"/>`).join("")}
   <text x="320" y="392" text-anchor="middle" font-size="13" fill="#c9a050" opacity=".8">פטריות "אש הפיה" ומנורות שמן במנהרות</text></svg>`,
  mashve: () => `<svg viewBox="0 0 640 400" role="img" aria-label="איור: תל־משווה המרחפת מעל העננים"><defs><linearGradient id="ms" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140a2a"/><stop offset="1" stop-color="#6a4a9a"/></linearGradient><radialGradient id="mg"><stop offset="0" stop-color="#c9a0ff" stop-opacity=".6"/><stop offset="1" stop-color="#c9a0ff" stop-opacity="0"/></radialGradient></defs>
   <rect width="640" height="400" fill="url(#ms)"/><circle cx="320" cy="200" r="230" fill="url(#mg)"/>
   <g><animateTransform attributeName="transform" type="translate" values="0 0;0 -10;0 0" dur="6s" repeatCount="indefinite"/>
   <path d="M150 210 L490 210 L420 300 L360 340 L300 345 L230 310Z" fill="#3a2a4a"/><path d="M150 210 L490 210 L470 222 L170 222Z" fill="#8a6ac2"/>
   ${[[180, 150, 40], [230, 110, 50], [290, 70, 60], [360, 100, 50], [420, 140, 45]].map(([x, h, w]) => `<rect x="${x}" y="${210 - h}" width="${w}" height="${h}" fill="#d8ccf0" stroke="#7a5ab0"/>${Array.from({ length: Math.floor(h / 20) }, (_, k) => `<rect x="${x + 8}" y="${215 - h + k * 20}" width="${w - 16}" height="7" fill="#ffd27a" opacity=".7"/>`).join("")}`).join("")}
   <path d="M290 70 L320 30 L350 70Z" fill="#a88ae0"/>${[[160, 196], [470, 196]].map(([x, y]) => `<rect x="${x}" y="${y}" width="22" height="10" fill="#555"/><rect x="${x + 18}" y="${y + 2}" width="26" height="4" fill="#777"/>`).join("")}
   ${[200, 260, 330, 400].map(x => `<rect x="${x}" y="222" width="34" height="8" fill="#4a7ac8" transform="skewX(-20)"/>`).join("")}</g>
   ${[[60, 340, 120], [250, 370, 160], [470, 345, 130], [600, 380, 110]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .28}" fill="#efe6ff" opacity=".55"/>`).join("")}</svg>`
};

/* ----- איורי מקומות (סגנון חריטה) ----- */
const PA = (() => {
  const sky = (c1, c2) => `<defs><linearGradient id="sk${c1.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="400" height="250" fill="url(#sk${c1.slice(1)})"/>`;
  const moon = (x = 330, y = 50) => `<circle cx="${x}" cy="${y}" r="18" fill="#f3ead2" opacity=".9"/>`;
  const hatch = (y) => Array.from({ length: 14 }, (_, i) => `<path d="M${i * 30} ${y} l18 -8" stroke="#000" opacity=".25"/>`).join("");
  const win = (x, y, w, h, n, m) => Array.from({ length: n * m }, (_, i) => `<rect x="${x + (i % n) * (w / n) + 3}" y="${y + Math.floor(i / n) * (h / m) + 3}" width="${w / n - 6}" height="${h / m - 7}" fill="#ffcf6a" opacity="${.5 + (i * 37 % 5) / 10}"/>`).join("");
  const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-8 0 Q-6 -40 -14 -70 L14 -70 Q6 -40 8 0Z" fill="#e8e2d6"/><ellipse cx="0" cy="-82" rx="42" ry="24" fill="#b2262e"/><ellipse cx="-22" cy="-70" rx="22" ry="14" fill="#8a1a22"/><ellipse cx="24" cy="-72" rx="22" ry="14" fill="#c9343c"/></g>`;
  const S = {
    cemetery: () => sky("#1a2238", "#4a3a4a") + moon() + `<path d="M0 250 Q200 120 400 250Z" fill="#2a3a2a"/>` + Array.from({ length: 22 }, (_, i) => { const x = 60 + (i % 11) * 26 + (Math.floor(i / 11) * 13), y = 200 - Math.floor(i / 11) * 22 - Math.abs(5.5 - i % 11) * 4; return `<path d="M${x} ${y} v-16 q6 -8 12 0 v16Z" fill="#9a9a8a" stroke="#222"/>`; }).join("") + `<path d="M190 82 l12 21 h-24Z M190 110 l12 -21 h-24Z" fill="none" stroke="#ddd" stroke-width="2.5"/>`,
    tower: () => sky("#2a3a5a", "#d99a5a") + `<rect x="180" y="40" width="40" height="200" fill="#5a4a3a" stroke="#222"/><rect x="168" y="30" width="64" height="20" fill="#3a2a1a"/>${win(186, 60, 28, 150, 1, 6)}<path d="M200 30 l0 -20" stroke="#222" stroke-width="2"/><path d="M200 12 l16 5 l-16 5" fill="#3b7fc4"/>` + `<rect x="0" y="215" width="400" height="35" fill="#3a2a1a"/>${hatch(240)}<circle cx="150" cy="42" r="3" fill="#ffcf6a"/><circle cx="250" cy="42" r="3" fill="#ffcf6a"/>`,
    market: () => sky("#3a1a1a", "#9a4a2a") + Array.from({ length: 5 }, (_, i) => `<g><rect x="${20 + i * 76}" y="150" width="66" height="60" fill="#5a3a2a" stroke="#222"/><path d="M${14 + i * 76} 150 l39 -30 l39 30Z" fill="${["#c94a3a", "#e8c27a", "#7a3a5a", "#c94a3a", "#3a6a5a"][i]}" stroke="#222"/><rect x="${30 + i * 76}" y="175" width="46" height="18" fill="#a85a4a"/></g>`).join("") + `<rect x="130" y="70" width="140" height="40" fill="#2a1a10" stroke="#e8c27a"/><text x="200" y="97" text-anchor="middle" font-family="Kishuf" font-size="20" fill="#e8c27a">סלתה ושמנה</text><rect y="210" width="400" height="40" fill="#2a1a10"/>`,
    forge: () => sky("#1a1a24", "#3a2a2a") + `<rect x="100" y="70" width="200" height="150" fill="#6a6a72" stroke="#222"/>` + Array.from({ length: 24 }, (_, i) => `<path d="M${110 + (i % 6) * 32} ${82 + Math.floor(i / 6) * 34} l14 12 l-14 12 l-14 -12Z" fill="none" stroke="#2a2a30" stroke-width="2"/>`).join("") + `<rect x="170" y="150" width="60" height="70" fill="#ff7a2a"/><rect x="176" y="156" width="48" height="64" fill="#ffb15c"/><rect x="120" y="40" width="160" height="30" fill="#3a3a42"/><text x="200" y="62" text-anchor="middle" font-family="Kishuf" font-size="20" fill="#ff9a4a">אש וברזל</text><rect y="220" width="400" height="30" fill="#2a2018"/>`,
    mansion: () => sky("#0f1a30", "#3a4a6a") + moon(70, 45) + `<rect x="80" y="80" width="240" height="140" fill="#8a6a3a" stroke="#222"/>${win(95, 95, 210, 110, 7, 3)}<path d="M70 80 L200 30 L330 80Z" fill="#5a3a1a" stroke="#222"/><rect x="40" y="200" width="320" height="10" fill="#b87333"/>` + Array.from({ length: 17 }, (_, i) => `<rect x="${40 + i * 20}" y="170" width="4" height="40" fill="#b87333"/>`).join("") + `<rect y="210" width="400" height="40" fill="#1e2e1e"/>`,
    school: () => sky("#3a6a9a", "#a8c8e0") + `<rect x="60" y="90" width="280" height="130" fill="#e8e2d6" stroke="#556"/>${win(75, 105, 250, 70, 8, 2)}<path d="M50 90 L200 40 L350 90Z" fill="#3b5a8a"/><rect x="180" y="170" width="40" height="50" fill="#3b5a8a"/><text x="200" y="75" text-anchor="middle" font-family="Kishuf" font-size="20" fill="#fff">עליון א'</text><rect y="220" width="400" height="30" fill="#5a8a4a"/>` + Array.from({ length: 6 }, (_, i) => `<circle cx="${30 + i * 70}" cy="215" r="14" fill="#3a6a3a"/>`).join(""),
    gate: () => sky("#2a2a3a", "#c98a4a") + `<rect x="0" y="80" width="400" height="140" fill="#7a6a5a"/>` + Array.from({ length: 20 }, (_, i) => `<rect x="${i * 20}" y="70" width="12" height="12" fill="#7a6a5a"/>`).join("") + `<path d="M120 220 v-90 a40 40 0 0 1 80 0 v90Z" fill="#e0b43c" stroke="#5a4a1a" stroke-width="4"/><path d="M230 220 v-70 a30 30 0 0 1 60 0 v70Z" fill="#f2f2ee" stroke="#888" stroke-width="4"/><rect y="220" width="400" height="30" fill="#3a2a1a"/>`,
    port: () => sky("#4a5a7a", "#e0a06a") + `<rect y="160" width="400" height="90" fill="#2a5a7a"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 40} ${190 + (i % 2) * 10} q10 -5 20 0" stroke="#9ac" fill="none"/>`).join("")}<rect x="230" y="90" width="150" height="80" fill="#6a5a4a" stroke="#222"/><text x="305" y="135" text-anchor="middle" font-family="Kishuf" font-size="18" fill="#e8c27a">מס־כסף</text><rect x="250" y="40" width="22" height="50" fill="#555"/><path d="M261 40 q-10 -20 6 -36" stroke="#888" stroke-width="12" opacity=".5" fill="none"/><path d="M40 180 h120 l-14 20 h-92Z" fill="#3a2a1a"/><path d="M100 180 v-70 M100 115 l40 40 h-40Z" stroke="#222" fill="#efe3c6"/>`,
    harbor: () => sky("#1a2a4a", "#5a7aa0") + moon() + `<rect y="150" width="400" height="100" fill="#123a5a"/><rect x="0" y="140" width="160" height="20" fill="#5a4a3a"/>` + [80, 220, 320].map(x => `<path d="M${x - 40} 175 h80 l-12 16 h-56Z" fill="#2a2a2a"/><path d="M${x} 175 v-60 M${x} 120 l30 40 h-30Z" stroke="#222" fill="#ddd"/>`).join("") + `<path d="M140 120 l20 -10 l20 10 l-20 10Z" fill="#3b7fc4"/><text x="60" y="130" font-family="Kishuf" font-size="16" fill="#e8c27a">נופים</text>`,
    oldport: () => sky("#5a6a7a", "#c9b08a") + `<rect y="150" width="400" height="100" fill="#3a5a6a"/>` + [60, 140, 300].map((x, i) => `<rect x="${x}" y="${100 + i * 10}" width="50" height="${70 - i * 10}" fill="#8a7a6a" stroke="#222" transform="rotate(${i * 4 - 4} ${x} 150)"/>`).join("") + Array.from({ length: 6 }, (_, i) => `<path d="M${190 + i * 18} 150 l9 -16 l9 16Z" fill="${["#c94a3a", "#e8c27a", "#3a6a5a"][i % 3]}"/>`).join("") + `<path d="M0 200 q100 -10 200 0 t200 0" stroke="#9ac" fill="none"/>`,
    fortune: () => sky("#140a24", "#3a1a4a") + moon(60, 50) + `<g transform="rotate(-6 200 180)"><rect x="150" y="90" width="100" height="130" fill="#4a3a3a" stroke="#222"/><path d="M140 90 L200 50 L260 90Z" fill="#2a1a2a"/><rect x="180" y="160" width="40" height="60" fill="#ffcf6a"/><rect x="130" y="100" width="140" height="22" fill="#2a1a3a" stroke="#b48aff"/><text x="200" y="116" text-anchor="middle" font-family="Kishuf" font-size="14" fill="#d8c0ff">ליידי אוב</text></g><rect y="210" width="400" height="40" fill="#1a1020"/>` + Array.from({ length: 5 }, (_, i) => `<circle cx="${100 + i * 50}" cy="${40 + (i % 2) * 20}" r="2" fill="#d8c0ff"/>`).join(""),
    slums: () => sky("#3a3a44", "#6a6a70") + Array.from({ length: 12 }, (_, i) => `<rect x="${(i % 6) * 68 + (i > 5 ? 30 : 0)}" y="${i > 5 ? 150 : 110}" width="60" height="${i > 5 ? 100 : 60}" fill="${["#7a7a7a", "#6a6a6a", "#8a8a82"][i % 3]}" stroke="#333"/><rect x="${(i % 6) * 68 + 20 + (i > 5 ? 30 : 0)}" y="${i > 5 ? 170 : 125}" width="14" height="14" fill="#c9b27a" opacity=".6"/>`).join(""),
    firsttree: () => sky("#2a0a10", "#a83a2a") + `<path d="M170 250 Q160 120 140 0 L260 0 Q240 120 230 250Z" fill="#e8e2d6"/>` + Array.from({ length: 9 }, (_, i) => `<path d="M${176 + i * 6} 250 Q${170 + i * 7} 120 ${150 + i * 12} 0" stroke="#9a9488" fill="none"/>`).join("") + Array.from({ length: 6 }, (_, i) => `<rect x="${150 + (i % 2) * 70}" y="${40 + i * 32}" width="40" height="22" fill="#6a4a2a" stroke="#222"/><rect x="${156 + (i % 2) * 70}" y="${46 + i * 32}" width="10" height="8" fill="#ffcf6a"/>`).join("") + `<ellipse cx="80" cy="20" rx="90" ry="40" fill="#b2262e"/><ellipse cx="330" cy="30" rx="90" ry="40" fill="#8a1a22"/>`,
    treecity: () => sky("#3a1a1a", "#d97a4a") + tree(80, 240, 1.6) + tree(320, 240, 1.4) + tree(200, 250, 2.2) + `<rect x="170" y="120" width="60" height="30" fill="#6a4a2a" stroke="#222"/><text x="200" y="140" text-anchor="middle" font-size="11" fill="#ffe0b0">היכל המשפט</text>`,
    temple2: () => sky("#1a1028", "#4a2a3a") + `<path d="M0 250 L120 120 L200 70 L280 120 L400 250Z" fill="#3a3040"/><rect x="160" y="40" width="80" height="50" fill="#d8d0c0" stroke="#222"/><circle cx="200" cy="40" r="26" fill="#d8d0c0" stroke="#222"/><rect x="140" y="20" width="8" height="70" fill="#d8d0c0"/><rect x="252" y="20" width="8" height="70" fill="#d8d0c0"/>` + Array.from({ length: 10 }, (_, i) => `<rect x="${196 - i * 4}" y="${95 + i * 15}" width="${8 + i * 8}" height="4" fill="#bbb"/>`).join("") + `<path d="M220 0 l-14 30 l10 0 l-12 30" stroke="#ff3040" stroke-width="3" fill="none"/>`,
    train: () => sky("#4a5a6a", "#c9a07a") + `<rect y="190" width="400" height="60" fill="#5a4a3a"/><path d="M0 205 H400 M0 215 H400" stroke="#222" stroke-width="3"/><rect x="60" y="150" width="70" height="45" fill="#2a2a2a"/><rect x="40" y="165" width="30" height="30" fill="#3a3a3a"/><rect x="70" y="130" width="14" height="22" fill="#2a2a2a"/><circle cx="80" cy="118" r="10" fill="#bbb" opacity=".6"/><circle cx="96" cy="100" r="14" fill="#ccc" opacity=".5"/><rect x="140" y="160" width="80" height="35" fill="#7a2a2a"/><rect x="230" y="160" width="80" height="35" fill="#7a2a2a"/>` + Array.from({ length: 6 }, (_, i) => `<circle cx="${70 + i * 45}" cy="198" r="8" fill="#111"/>`).join("") + `<rect x="300" y="110" width="80" height="50" fill="#8a7a6a"/><path d="M295 110 l45 -20 l45 20Z" fill="#5a3a2a"/>`,
    saltfields: () => sky("#6a8aaa", "#e8d8c0") + `<path d="M0 120 H400 V250 H0Z" fill="#c9b8a0"/>` + Array.from({ length: 8 }, (_, i) => `<rect x="${30 + (i % 4) * 88}" y="${135 + Math.floor(i / 4) * 55}" width="78" height="45" fill="${i % 3 ? "#9ad0d8" : "#f2f2f2"}" stroke="#8a7a6a" stroke-width="3"/>`).join("") + tree(30, 125, .6) + tree(370, 125, .7),
    river: () => sky("#2a1a1a", "#8a3a2a") + `<path d="M0 160 Q120 130 200 170 T400 150 V250 H0Z" fill="#7a1a1e"/>` + Array.from({ length: 24 }, (_, i) => `<ellipse cx="${(i * 53) % 400}" cy="${175 + (i * 17) % 60}" rx="5" ry="2" fill="#e04040" transform="rotate(${i * 30} ${(i * 53) % 400} ${175 + (i * 17) % 60})"/>`).join("") + tree(60, 170, 1.1) + tree(340, 160, 1),
    camp: () => sky("#3a4a5a", "#c9a06a") + `<rect y="140" width="400" height="110" fill="#a08a6a"/>` + Array.from({ length: 15 }, (_, i) => `<path d="M${20 + (i % 5) * 40} ${170 + Math.floor(i / 5) * 25} l15 -18 l15 18Z" fill="#e8dcc0" stroke="#5a4a3a"/>`).join("") + [270, 340].map(x => `<circle cx="${x}" cy="200" r="26" fill="none" stroke="#fff" stroke-width="2"/><path d="M${x - 20} 196 h40 M${x} 196 v-6 M${x - 26} 188 h52" stroke="#333" stroke-width="5"/>`).join("") + `<path d="M260 150 v-50" stroke="#555" stroke-width="3"/><path d="M260 100 l22 7 l-22 7" fill="#fff"/>`,
    inn: () => sky("#2a1a2a", "#c96a3a") + `<rect y="190" width="400" height="60" fill="#5a3a1a"/>` + Array.from({ length: 8 }, (_, i) => `<path d="M${i * 50} 200 q25 -14 50 0" stroke="#7a1a1a" stroke-width="6" fill="none"/>`).join("") + `<rect x="230" y="110" width="140" height="85" fill="#7a5a3a" stroke="#222"/>${win(240, 125, 120, 30, 4, 1)}<path d="M220 110 l80 -40 l80 40Z" fill="#4a2a1a"/><rect x="60" y="120" width="90" height="75" fill="#a8341e" stroke="#222"/><path d="M50 120 l55 -35 l55 35Z" fill="#6a1a10"/><path d="M105 85 v-40 M85 55 l40 20 M85 75 l40 -20" stroke="#ddd" stroke-width="5"/>`
  };
  return k => S[k] ? `<svg viewBox="0 0 400 250" role="img" aria-hidden="true" class="pa">${S[k]()}</svg>` : "";
})();
function showCity(id) {
  const c = CITIES.find(x => x.id === id); if (!c) return;
  document.querySelectorAll("#ilmap .city").forEach(g => g.classList.toggle("on", g.dataset.city === id));
  $("#cityinfo").innerHTML = `<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><img class="flag" src="${c.flag}" alt="דגל ${c.name}" data-zoom="${c.sketch}" title="לחצו לסמל מהספר"><div><h3 style="font-size:40px;color:var(--gold)">${c.name}</h3><div class="tag">${c.nick} · ${c.district}${c.kib ? ` · ${c.kib} קיבוצים` : ""}</div></div></div>
   <p>${esc(c.text)}</p><ul>${c.facts.map(f => `<li>${esc(f)}</li>`).join("")}</ul>
   ${c.maps ? `<div class="ftabs mtab">${c.maps.map((m, i) => `<button data-map="${m[0]}" class="${i ? "" : "on"}">${m[1]}</button>`).join("")}</div><img id="citymap" class="citymap" src="${c.maps[0][0]}" alt="מפת ${c.name}" data-zoom="${c.maps[0][0]}">` : ""}
`;
  $("#cityplaces").innerHTML = `${c.places.length ? `<h3 style="margin:30px 0 4px;font-size:34px">מקומות ב${c.name}</h3><div class="places wideplaces">${c.places.map(p => `<figure>${p.img ? `<img src="${p.img}" alt="${esc(p.name)}" data-zoom="${p.img}" loading="lazy">` : PA(p.art)}<figcaption><b>${esc(p.name)}</b>${p.q ? `<span class="tag">חומת ${esc(p.q)}</span><br>` : ""}${esc(p.t)}${p.alt ? `<br><button class="sk" data-zoom="${p.alt}">${p.altl || 'האיור מתוך "החול זוכר"'}</button>` : ""}</figcaption></figure>`).join("")}</div>` : ""}`;
  const KD = KIBBUTZ.districts.find(d => d.c === c.name), KS = KD ? KIBBUTZ.known.filter(k => k.img && k.d && k.d.startsWith(KD.n)) : [];
  $("#citykib").innerHTML = KD ? `<h3 style="margin:30px 0 10px;font-size:34px">הקיבוצים ב${esc(KD.n)}</h3><div class="card kd"><div class="kdh">${c.flag ? `<img src="${c.flag}" alt="">` : ""}<div><h3>${esc(KD.n)}</h3><div class="tag">סביב ${esc(KD.c)} · ${KD.k} קיבוצים</div></div></div><p><b>טקס האש במחוז:</b> ${esc(KD.ceremony)}</p>
    ${KS.length ? `<div class="places">${KS.map(k => `<figure><img src="${k.img}" alt="${esc(k.n)}" data-zoom="${k.img}" loading="lazy"><figcaption><b>${esc(k.n)}</b>${esc(k.t)}</figcaption></figure>`).join("")}</div>` : ""}</div>` : "";
  $("#tazone").innerHTML = id === "aviv" ? `<div style="height:30px"></div>${head("תל־אביב", "תשע החומות", "לחצו על שם חומה במפה.")}
   <div class="split"><div><div class="ftabs" id="tav"><button data-v="tamap" class="on">איור</button><button data-v="taphoto">צילום אוויר</button></div><div class="ta" id="ta"><img id="taimg" src="img/tamap.jpg" alt="מפת חומות תל־אביב" data-zoom="img/tamap.jpg">${TA_QUARTERS.map((q, i) => `<button data-q="${i}" style="left:${q.x}%;top:${q.y}%;background:${q.c}">${q.n}</button>`).join("")}</div></div>
   <div class="card qinfo" id="qinfo"><h3>בחרו חומה</h3><p>כל אזור בעיר מוקף בחומת אבן גבוהה משלו, ולכל אחד ייעוד אחר.</p><ul class="qlist">${TA_QUARTERS.map((q, i) => `<li><button class="ql" data-qi="${i}"><i style="background:${q.c}"></i>חומת ${q.n}</button></li>`).join("")}</ul></div></div>` : "";
}
document.addEventListener("click", e => {
  const g = e.target.closest("#ilmap .city"); if (g) showCity(g.dataset.city);
  const mb = e.target.closest(".mtab button"); if (mb) { const im = $("#citymap"); im.src = im.dataset.zoom = mb.dataset.map; mb.parentNode.querySelectorAll("button").forEach(b => b.classList.toggle("on", b === mb)); }
  const tv = e.target.closest("#tav button"); if (tv) { const im = $("#taimg"); im.src = im.dataset.zoom = "img/" + tv.dataset.v + ".jpg"; im.alt = tv.dataset.v === "taphoto" ? "צילום אוויר של תל־אביב וחומותיה" : "מפת חומות תל־אביב"; document.querySelectorAll("#tav button").forEach(b => b.classList.toggle("on", b === tv)); }
  const ql = e.target.closest(".ql"); if (ql) { document.querySelector(`#ta button[data-q="${ql.dataset.qi}"]`)?.click(); return; }
  const q = e.target.closest("#ta button"); if (q) { const Q = TA_QUARTERS[+q.dataset.q]; document.querySelectorAll("#ta button").forEach(b => b.classList.toggle("on", b === q)); $("#qinfo").innerHTML = `<h3 style="color:${Q.c}">חומת ${esc(Q.n)}</h3><p>${esc(Q.t)}</p><ul class="qlist">${TA_QUARTERS.map((x, i) => `<li><button class="ql${x === Q ? " on" : ""}" data-qi="${i}"><i style="background:${x.c}"></i>חומת ${x.n}</button></li>`).join("")}</ul>`; }
});
document.addEventListener("keydown", e => { const g = e.target.closest?.("#ilmap .city"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); showCity(g.dataset.city); } });

/* ----- אילנות יוחסין ----- */
const famColor = { zahav1x: "", rodnik: "#7a2a2a", zahav1: "#8a6a1a", zahav2: "#8a6a1a", hindel: "#2a5a7a", kai: "#3a6a3a", klein: "#5a3a7a", kochav: "#2a3a8a", gritlin: "#6a4a2a", milk: "#4a6a2a", ravidut: "#5a5a6a" };
let curFam = "rodnik", treeMode = "book";
R.trees = () => `<div class="band"><div class="wrap">${head("משפחות האליטה", "אילנות היוחסין", "האילנות כפי שהם מופיעים בנספחי הספרים. לחצו על שם כדי לפתוח את הכרטיס של הדמות.")}
 <div class="ftabs" id="ftabs">${TREES.filter(f => f.id !== "zahav2").map(f => `<button data-f="${f.id}">${f.id === "zahav1" ? "זהב" : f.title.replace("משפחת ", "")}</button>`).join("")}</div>
 <div class="ftabs" id="tmode"><button data-m="book" class="on">כמו בספר</button><button data-m="float">שמות מרחפים</button></div>
 <div id="treebox"></div></div></div>`;
function drawTree(id) {
  curFam = id; const T = TREES.find(x => x.id === id), f = FAM.fams.find(x => x.id === id);
  document.querySelectorAll("#ftabs button").forEach(b => b.classList.toggle("on", b.dataset.f === id));
  document.querySelectorAll("#tmode button").forEach(b => b.classList.toggle("on", b.dataset.m === treeMode));
  const sur = T.title.replace("ראשוני ", "").replace("משפחת ", "").replace(" הנשיאותית", "").trim();
  if (id === "zahav2") id = "zahav1";
  if (id === "zahav1") { curFam = "zahav1"; document.querySelectorAll("#ftabs button").forEach(b => b.classList.toggle("on", b.dataset.f === "zahav1")); document.querySelectorAll("#tmode button").forEach(b => b.classList.toggle("on", b.dataset.m === treeMode));
    if (treeMode !== "book") { $("#treebox").innerHTML = `<div class="ztrees">${["zahav1", "zahav2"].map(z => treeHtml(z)).join("")}</div>`;
      requestAnimationFrame(() => { const zs = document.querySelectorAll(".ztrees .tree"); if (zs.length < 2 || getComputedStyle(zs[0].parentNode).gridTemplateColumns.split(" ").length < 2) return; const g1 = zs[0].querySelectorAll(".gen")[1], g2 = zs[1].querySelector(".gen"); if (!g1 || !g2) return; zs[1].style.setProperty("--zoff", Math.max(0, g1.getBoundingClientRect().top - g2.getBoundingClientRect().top) + "px"); });
      return; }
    const seg = z => { const h = treeHtml(z), st = h.indexOf('<div class="bp-scroll">') + 23; return h.slice(st, h.indexOf('<p class="legend">')).replace(/<\/div>\s*$/, ""); };
    $("#treebox").innerHTML = `<div class="bookpage"><div class="eyebrow" style="margin-bottom:6px">משפחת זהב</div><div class="bp-scroll"><div class="zstack">${seg("zahav1")}${seg("zahav2")}</div></div><p class="legend">✦ ניצוץ זהוב – דמות עם תיאור מתוך הספרים. במסך צר אפשר לגלול את האילן הצידה.</p></div>`; return; }
  $("#treebox").innerHTML = treeHtml(id);
}
function treeHtml(id) {
  const T = TREES.find(x => x.id === id), f = FAM.fams.find(x => x.id === id);
  const sur = T.title.replace("ראשוני ", "").replace("משפחת ", "").replace(" הנשיאותית", "").trim();
  if (treeMode === "book") {
    return `<div class="bookpage"><div class="eyebrow" style="margin-bottom:6px">${esc(T.title)}</div><div class="bp-scroll"><div class="bp" style="aspect-ratio:${T.ar}"><img src="img/tree_${id}.jpg?v=3" alt="אילן היוחסין של ${esc(T.title)} כפי שהוא מופיע בספר">
     ${T.spots.map((s, i) => `<button data-fam="${id}" class="spot${BIOS[s.t] ? " has" : ""}${(window.PORTRAITS || {})[s.t] ? " pic" : ""}" data-nm="${esc(s.t)}" style="left:${s.l}%;top:${s.tp}%;width:${s.w}%;height:${s.h}%;animation-delay:${-(i % 7) * .6}s" aria-label="${esc(s.t)}"></button>`).join("")}</div></div>
     <p class="legend">✦ ניצוץ זהוב – דמות עם תיאור מתוך הספרים. במסך צר אפשר לגלול את האילן הצידה.</p></div>`;
  } else {
    return `<div class="tree"><div class="ttl"><h3>${esc(T.title)}</h3>${T.motto ? `<div class="motto">"${esc(T.motto)}"</div>` : ""}</div>
     ${f.gens.map((g, i) => `<div class="gen">${g.map((n, j) => `<button data-fam="${id}" class="nm${BIOS[n] ? " has" : ""}${n.includes(sur) ? "" : " out"}" data-nm="${esc(n)}" style="animation-delay:${-((i * 7 + j * 3) % 12) * .5}s">${esc(n)}</button>`).join("")}</div>`).join("")}</div>`;
  }
}
function showPerson(n, fam) {
  const T = TREES.find(x => x.id === (fam || curFam)); const c = FAM.cnt[n] || [0, 0];
  const books = [n === "אלישע בארדין" && "טקס האש", c[0] && "החול זוכר", c[1] && "העיר ביער עצי המלח", c[2] && "ליל הסער"].filter(Boolean);
  const pic = (window.PORTRAITS || {})[n];
  openModal(`<div class="who${pic ? "" : " nopic"}">${pic ? `<img src="${esc(pic)}" alt="${esc(n)}" data-zoom="${esc((window.PORTRAITS_FULL || {})[n] || pic)}" style="width:150px;border-radius:12px;border:2px solid #8a7550;cursor:zoom-in">` : ""}<div><div class="eyebrow">${esc(T.title)}</div><h3 style="font-size:40px;color:var(--gold)">${esc(n)}</h3>
   <p>${esc(BIOS[n] || "דמות מאילן היוחסין של " + T.title + ". הסיפור שלה עוד יתגלה בין דפי הספרים.")}</p>
   ${books.length ? `<div class="tag">מוזכר/ת בספרים: ${books.join(" · ")}</div>` : ""}</div></div>`);
}
document.addEventListener("click", e => {
  const t = e.target.closest("#ftabs button"); if (t) drawTree(t.dataset.f);
  const m = e.target.closest("#tmode button"); if (m) { treeMode = m.dataset.m; drawTree(curFam); }
  const n = e.target.closest(".nm,.spot"); if (n) showPerson(n.dataset.nm, n.dataset.fam);
});

/* ----- דמויות ----- */
R.chars = () => `<div class="band"><div class="wrap">${head("מי הוא מי", "דמויות מרכזיות", "דמויות שלא תמצאו באילנות היוחסין – אבל בלעדיהן אין סיפור. בני משפחות האליטה מחכים באילנות היוחסין.")}
 <div class="chars">${MAIN_CHARS.map(c => `<div class="card char${(c.img || PORTRAITS[c.n]) ? "" : " nopic"}">${(c.img || PORTRAITS[c.n]) ? `<img src="${c.img || PORTRAITS[c.n]}" alt="${esc(c.n)}" data-zoom="${c.img ? "img/ladyov.jpg" : (PORTRAITS_FULL[c.n] || PORTRAITS[c.n])}" style="width:86px;height:108px;object-fit:cover;border-radius:10px;border:1px solid #8a7550;cursor:zoom-in">` : ""}<div><h3>${esc(c.n)}</h3><div class="role">${esc(c.role)}</div><p style="font-size:15px">${esc(c.t)}</p></div></div>`).join("")}</div>
 <p style="margin-top:20px"><a class="btn ghost" href="#trees">לאילנות היוחסין</a></p></div></div>`;

R.army = () => `<div class="band"><div class="wrap">${head("צבא ישראלי חזק", "היחידות של צי\"ח", "לכל יחידה דגל, סמל ומימרה. הסמלים מתוך נספחי הספרים.")}
 <div class="units">${UNITS.map(u => `<div class="card unit"><img class="${u.flag ? "cflag" : ""}" src="${u.flag || "img/" + u.img + ".jpg"}" alt="דגל יחידת ${esc(u.n)}" data-zoom="${u.flag || "img/" + u.img + ".jpg"}" loading="lazy">${u.flag ? `<button class="sk" data-zoom="img/${u.img}.jpg">הסמל כפי שמופיע בספר</button>` : ""}<h3 style="margin-top:12px">יחידת ${esc(u.n)}</h3><div class="m">"${esc(u.m)}"</div><p style="font-size:15px">${esc(u.t)}</p></div>`).join("")}</div></div></div>`;

R.rebels = () => `<div class="band"><div class="wrap"><figure class="wide"><img src="img/rebel_boat_art.jpg" alt="סירת המגינים חוצה את הנהר ביער עצי המלח" data-zoom="img/rebel_boat_art.jpg"><figcaption>סירת המגינים חוצה את הנהר ביער עצי המלח</figcaption></figure>${head("הצד השני", "המגינים – פלגי המורדים", "המורדים, המתמרדים נגד הממשל, קוראים לעצמם \"המגינים\". הם מחולקים לארבעה פלגים, וכל פלג נוקט שיטה אחרת להפיכה. \"פקודת רבת הפלגים\" מחברת ביניהם.")}
 <div class="split"><div><div class="flags2"><figure><img src="img/flag_state.webp" alt="דגל מדינת ישראל החדשה" data-zoom="img/flag_state.webp"><figcaption>דגל מדינת ישראל החדשה</figcaption></figure><figure><img src="img/flag_defenders.webp" alt="דגל המגינים" data-zoom="img/flag_defenders.webp"><figcaption>דגל המגינים</figcaption></figure></div><button class="sk" data-zoom="img/f_flags.jpg">הדגלים כפי שהם מופיעים בספר</button></div><div class="grid" style="grid-template-columns:1fr">
 ${FACTIONS.map(f => `<div class="card"><h3>${esc(f.n)}</h3><div class="tag">בהנהגת ${esc(f.lead)} · ${esc(f.where)}</div><p>${esc(f.t)}</p></div>`).join("")}</div></div>
 <p class="lead" style="margin-top:18px">סמל המורדים: מגן דוד במרכז וארבעה קווים אלכסוניים כחולים בפינות.</p></div></div>`;

R.creatures = () => `<div class="band"><div class="wrap">${head("מי עוד מסתובב כאן", "יצורי העולם האחר", "חלקם ממלאים את היערות. חלקם רק לוחשים בין העולמות.")}
 <div class="grid">${CREATURES.map(c => `<div class="card">${c.img ? `<div class="art${c.light ? " light" : ""}${c.img2 ? " duo" : ""}"><img src="${c.img}" alt="${esc(c.n)}" data-zoom="${c.img}" loading="lazy">${c.img2 ? `<img src="${c.img2}" alt="הדגל השחור" data-zoom="${c.img2}" loading="lazy">` : ""}</div>` : ""}<h3>${esc(c.n)}</h3>${c.tag ? `<div class="tag">${esc(c.tag)}</div>` : ""}<p>${esc(c.t)}</p></div>`).join("")}</div></div></div>`;

R.elements = () => `<div class="band"><div class="wrap">${head("מה שאין בעולם שלנו", "פלאי העולם האחר", "")}
 <div class="split"><div class="grid" style="grid-template-columns:1fr">${ELEMENTS.map(x => `<div class="card"><h3>${esc(x.n)}</h3><p>${esc(x.t)}</p></div>`).join("")}</div>
 <div><img src="img/book_salt.webp" alt="העיר ביער עצי המלח" style="max-width:360px;margin:auto;filter:drop-shadow(0 20px 30px #000)"><p class="lead" style="text-align:center">יער עצי המלח, כפי שהוא מופיע על כריכת הספר השלישי</p></div></div>
 <h3 style="margin:40px 0 14px;font-size:38px">כלי נשק וחפצים</h3><p class="lead">האיורים מתוך הספרים.</p>
 <div class="grid">${ARMORY.map(w => `<div class="card"><div class="art${w.light ? " light" : ""}"><img src="${w.img}" alt="${esc(w.n)}" data-zoom="${w.img}" loading="lazy"></div><h3>${esc(w.n)}</h3><p>${esc(w.t)}</p></div>`).join("")}</div></div></div>`;

R.kibbutz = () => `<div class="band"><div class="wrap">${head("84 קיבוצים", "הקיבוצים לפי מחוזות", esc(KIBBUTZ.intro))}
 <div class="grid">${KIBBUTZ.districts.map(d => `<div class="card"><h3>${d.n}</h3><div class="tag">סביב ${d.c} · ${d.k} קיבוצים</div><p><b>טקס האש במחוז:</b> ${esc(d.ceremony)}</p></div>`).join("")}</div>
 <h3 style="margin:34px 0 14px;font-size:36px">קיבוצים מתוך הספרים</h3>
 <div class="places">${KIBBUTZ.known.map(k => `<figure>${k.img ? `<img src="${k.img}" alt="מפת ${esc(k.n)}" data-zoom="${k.img}" loading="lazy">` : ""}<figcaption><b>${esc(k.n)}</b>${k.d ? `<span class="tag">${esc(k.d)}</span><br>` : ""}${esc(k.t)}</figcaption></figure>`).join("")}
  <figure><div class="art" style="background:#000;border-radius:0"><img src="img/i_fire_tower.jpg" alt="מתקן טקס האש" data-zoom="img/i_fire_tower.jpg" loading="lazy"></div><figcaption><b>מתקן טקס האש</b>אתגר מכשולים גבוה עשוי עץ, איור מתוך "העיר ביער עצי המלח".</figcaption></figure>
  <figure><img src="img/kibbutz.jpg" alt="קיבוץ מוקף חומה ביער" data-zoom="img/kibbutz.jpg" loading="lazy"><figcaption><b>מראות מהקיבוצים</b>קיבוץ מוקף חומה בלב היער.</figcaption></figure>
  <figure><img src="img/factory.jpg" alt="מבנה שמור עם ארובות" data-zoom="img/factory.jpg" loading="lazy"><figcaption><b>מראות מהקיבוצים</b>שערים שמורים, מגדלי שמירה וארובות עשן.</figcaption></figure></div></div></div>`;

R.religion = () => `<div class="band"><div class="wrap">${head("היהדות החדשה", "הרוח", esc(RELIGION.intro))}
 <div class="split"><div class="grid" style="grid-template-columns:1fr">${RELIGION.blocks.map(b => `<div class="card"><h3>${b.h}</h3><p>${esc(b.t)}</p></div>`).join("")}</div>
 <div><figure style="margin:0 0 18px"><img src="img/card_torch.webp" alt="כוח, אומץ, ביטחון, אמונה" data-zoom="img/card_torch.webp" style="max-width:300px;margin:auto"><figcaption class="lead" style="text-align:center">ערכי המדינה</figcaption></figure><figure style="margin:0 0 18px"><img src="img/kolruach.jpg" alt="מקדש קול־רוח" data-zoom="img/kolruach.jpg" style="border-radius:12px"><figcaption class="lead">מקדש קול־רוח, ביתה של הרוח הסוערת</figcaption></figure><figure style="margin:0"><img src="img/temple.jpg" alt="המקדש הצף" data-zoom="img/temple.jpg" style="border-radius:12px"><figcaption class="lead">המקדש הצף, תל־אביב</figcaption></figure>
 <figure style="margin:18px 0 0"><img src="img/kmap_stav.jpg" alt="מפת תל־סתיו ומקדש קול־רוח" data-zoom="img/kmap_stav.jpg" style="border-radius:12px"><figcaption class="lead">מקדש קול־רוח בפינה העליונה של מפת תל־סתיו</figcaption></figure></div></div></div></div>`;

/* הפרס: קטע מ"ליל הסער" – נפתח אחרי המסע + 4 מחוזות בטקס האש ברמה קשה */
const HARD_DS = ["west", "north", "east", "south"], DSN = { west: "מערב", north: "צפון", east: "מזרח", south: "דרום" };
window.stormProgress = () => { const q = LS.get("quest", null), hd = LS.get("fire_hd", []); return { quest: !!(q && q.fin), ds: HARD_DS.filter(d => hd.includes(d)) }; };
window.checkStormUnlock = () => { if (LS.get("storm_unlock", false)) return false; const P = stormProgress(); if (P.quest && P.ds.length >= 4) { LS.set("storm_unlock", true); const sx = document.getElementById("stormx"); if (sx) sx.innerHTML = stormExcerpt(); window.toast && toast("🎁", "הפרס נפתח!", "קטע בלעדי מ\"ליל הסער\" מחכה לך"); return true; } return false; };
const stormReq = () => { const P = stormProgress(); return `<ul class="xreq"><li class="${P.quest ? "ok" : ""}">${P.quest ? "✓" : "○"} ${gx("להשלים")} את המסע אל ליל הסער</li><li class="${P.ds.length >= 4 ? "ok" : ""}">${P.ds.length >= 4 ? "✓" : "○"} ${gx("לסיים")} את טקס האש ברמה קשה בכל ארבעת המחוזות (${P.ds.length}/4${P.ds.length ? ": " + P.ds.map(d => DSN[d]).join(", ") : ""})</li></ul>`; };
window.stormExcerpt = () => LS.get("storm_unlock", false)
  ? `<div class="eyebrow" style="color:#ffd27a">קטע בלעדי · פרס על המסע ועל טקס האש</div><h3>מתוך "ליל הסער": תאיר, בת השליטים</h3><button type="button" class="btn fire xtog" aria-expanded="false" aria-controls="xtext_storm">📖 לקריאת הקטע</button><div class="xtext" id="xtext_storm" hidden>${[].concat(STORM_EXCERPT).map(p => `<p>${esc(p)}</p>`).join("")}</div>${CONFIG.goldCode ? `<p>קוד ההנחה שלך: <b class="code">${esc(CONFIG.goldCode)}</b> · <a href="${CONFIG.links.storm.grow || CONFIG.saleUrl}" target="_blank" rel="noopener">לרכישה</a></p>` : ""}`
  : `<div class="eyebrow" style="color:#ff8a8a">🔒 קטע נעול</div><h3>קטע בלעדי מ"ליל הסער"</h3><p>${gx("כדי לפתוח קטע שעוד לא ראה אור צריך:")}</p>${stormReq()}<a class="btn fire" href="#quest">${gx("למסע")}</a> <a class="btn ghost" href="#fire">${gx("לטקס האש")}</a>`;
R.storm = () => `<div class="band"><div class="wrap">
 <div class="split" style="align-items:center"><div><div class="eyebrow" style="color:#ff8a8a">התפללו לרוח</div><h1>ליל הסער מתקרב</h1></div><img class="emb2" src="img/card_storm.webp" alt="" aria-hidden="true"></div>
 <p class="lead" style="color:#e8cfcf">${esc(STORM.what)}</p>
 <div class="split" style="margin-top:26px"><div><h3 style="color:#ffb1a8;margin-bottom:12px">ההיסטוריה של ליל הסער</h3><ul class="timeline">${STORM.history.map(h => `<li>${esc(h)}</li>`).join("")}</ul></div>
 <div class="quote" style="font-size:19px;border-color:#e0303a">בלילה הזה<br>הקורבן הוא אות לכוח,<br>הקרבה היא אות לאומץ,<br>מוות הוא אות לביטחון,<br>והזבח הוא אות לאמונה.<cite>– מתוך "ליל הסער"</cite></div></div>
 <section class="parade"><div class="eyebrow" style="color:#ff8a8a">תל־סתיו · לפני הסערה</div><h2 style="color:#ffd0c8">מצעד האסיף</h2>
  <div class="split" style="align-items:center"><div><p class="lead" style="color:#e8cfcf">${esc(PARADE.intro)}</p>
  <div class="quote" style="border-color:#e0303a">${esc(PARADE.cry)}<cite>– ירין מנאור, "העיר ביער עצי המלח"</cite></div></div>
  <figure class="pmask"><img src="img/parade_mask.jpg" alt="צועד במצעד האסיף, עוטה מסכת גולגולת מעוטרת בעלים אדומים, מציץ מאחורי גזע עץ מלח" data-zoom="img/parade_mask.jpg"><figcaption>מסכת מצעד האסיף</figcaption></figure></div>
  <div class="split" style="margin-top:22px;align-items:start"><div><h3 style="color:#ffb1a8;margin-bottom:12px">סדר הטור</h3><ol class="pcol">${PARADE.order.map((o, i) => `<li><b>${esc(o[0])}</b><span>${esc(o[1])}</span></li>`).join("")}</ol></div>
  <div><h3 style="color:#ffb1a8;margin-bottom:12px">חוקי המצעד</h3><ul class="prules">${PARADE.rules.map(r => `<li>${esc(r)}</li>`).join("")}</ul>
  <div class="card" style="margin-top:16px"><h3>המסכות</h3><p>${esc(PARADE.look)}</p></div>
  <div class="card" style="margin-top:12px"><h3>אל המקדש</h3><p>${esc(PARADE.end)}</p></div>
  <div class="card" style="margin-top:12px;border-color:#7a1d22"><h3 style="color:#ff8a8a">צד אפל</h3><p>${esc(PARADE.dark)}</p></div></div></div></section>
 <h3 style="color:#ffb1a8;margin:34px 0 14px;font-size:36px">כיצד מתגוננים</h3>
 <div class="grid">${STORM.defend.map(d => `<div class="card"><h3>${d.h}</h3><p>${esc(d.t)}</p></div>`).join("")}</div>
 <div class="card excerpt" id="stormx" style="margin-top:34px">${stormExcerpt()}</div>
 <div style="text-align:center;margin-top:44px"><div class="eyebrow" style="color:#ff8a8a">הספר הרביעי בסדרה</div><h2 style="color:#ffd0c8">ההזמנה המוקדמת של "ליל הסער" פתוחה</h2><p class="lead" style="color:#e8cfcf;margin:8px auto 0;max-width:640px">הספר צפוי לצאת בתחילת 2027. כל מי שמזמין מראש מקבל גם סט מדבקות וסימנייה ממתכת.</p>
 <a class="cover4" href="${CONFIG.links.storm.grow || CONFIG.links.storm.evrit || "#books"}" target="_blank" rel="noopener"><img src="img/card_storm.webp" alt="ליל הסער מתקרב" style="max-width:300px;margin:20px auto;filter:drop-shadow(0 0 30px rgba(224,48,58,.6))"><span class="btn fire">לרכישה מוקדמת</span></a></div>
 </div></div>`;


/* ---------- המיזמים שלי ---------- */
const PROJ = [
  { id: "talks", n: "הרצאות ופאנלים", sub: "בכנסים ובמפגשים", img: "img/aurot.webp",
    t: "הרצאות ופאנלים בכנסים ובמפגשים של קהילות הספרות, הפנטזיה והמדע הבדיוני: על פורטלים לעולמות אחרים, על בניית עולמות וסדרות, ועל ייצוג בספרות.",
    role: "מרצה ומשתתף בפאנלים.",
    tabs: [
      { k: "eps", n: "צפייה", textFirst: 1, listN: "הרצאות ופאנלים", intro: `<h3>הרצאות ופאנלים</h3><p>בחרו הרצאה או פאנל מהרשימה כדי לקרוא עליהם ולצפות בהם כאן באתר.</p>`, eps: [
        { n: "אל תוך מחילת הארנב", kind: "הרצאה · כנס אייקון 2026", yt: "G6JR6VSZ5-s",
          a: "הרצאה שהתקיימה בכנס אייקון 2026, שנושאו היה \"פלאות\".",
          t: "מאורת הארנב של אליס, ארון הבגדים של נרניה והמנהרה של סטודיו ג'יבלי – כולנו מכירים את הרגע שבו הגיבור חוצה את הגבול לעולם האחר. ההרצאה יוצאת למסע ויזואלי ופסיכולוגי בעקבות הפורטלים המרתקים בספרות ובקולנוע: מה קורה לחוקי הפיזיקה, לצבע ולנפש ברגע המעבר – ולמה כדי למצוא את עצמנו, אנחנו קודם צריכים ללכת לאיבוד בממד אחר.",
          g: ["דניאל רימון – מרצה על תרבות הקולנוע, הספרות והמדיה, סופר סדרת \"עולם אחר\" ומייסד \"אורות הצפון\""] },
        { n: "סדרות וטרילוגיות בספרי פנטזיה", kind: "פאנל · אורות הצפון", yt: "FcjUOsEwPCU",
          a: "פאנל של קבוצת אורות הצפון: שלושה סופרי פנטזיה ומדע בדיוני ישראלים בשיחה פתוחה על מאחורי הקלעים של כתיבת סדרות.",
          t: "איך סיפור אחד הופך לטרילוגיה סוחפת, ואיך בוראים עולם שקוראים לא רוצים לצאת ממנו? בניית עולם – חוקים, תרבויות והיסטוריה; ארכיטקטורה של סדרה – שמירה על מתח וקצב לאורך כמה כרכים; והמשברים, רגעי ה\"אאורקה\" והדינמיקה של כתיבת פנטזיה ומד\"ב בישראל.",
          g: ["דניאל רימון – מחבר סדרת \"עולם אחר\"", "אביטל קופר־כהן – מחברת סדרת \"העולם האסור\"", "הילה קופרמן – מחברת סדרת \"בספק\""] },
        { n: "א־מיניות בספרות הפנטזיה", kind: "פאנל · לכבוד יום הנראות", yt: "uWlX9EJJ9-8",
          a: "פאנל של אורות הצפון לכבוד יום הנראות הא־מינית, שמבקש לפתוח דלת לשיח ולייצוג שעדיין לא מקבלים מספיק מקום.",
          t: "ייצוג של דמויות א־מיניות וא־רומנטיות בספרות הפנטזיה בישראל ובעולם: למה חשוב להציג דמויות מהקהילה ואיך זה משפיע על קוראים וקוראות, האתגרים של דמויות כאלה בתוך העלילה, המחסור בייצוג בתרבות הישראלית ואחריות היוצרים – כולל חשיפה ראשונה של דמות א־מינית בספר פנטזיה חדש, ושאלות מהקהל.",
          g: ["דניאל רימון – מחבר סדרת \"עולם אחר\"", "נעמה בר שירה – מחברת \"מלאכיות עליון\" ו\"איזבלה מלכת ירושלים\", זוכת פרס גפן 2024", "ד\"ר נדב אלמוג – בעל תואר שני בספרות אנגלית, מלווה סופרים ובקיא בספרות פנטזיה בינלאומית"] }
      ] }
    ] },
  { id: "mapatz", n: "המפץ הקטן", sub: "פודקאסט מבית אורות הצפון", img: "img/aurot.webp", banner: "img/pj_mapatz.jpg",
    t: "פודקאסט העוסק בספרות פנטזיה ומדע בדיוני, בהנחיית אורי מאיר ואביטל קופר־כהן. בכל פרק מתארחים סופרים, יוצרים, מרצים ואנשי מקצוע לשיחות על עולמות בדיוניים, יצירות ספרותיות, רעיונות מדעיים, פילוסופיה והתרבות הספקולטיבית. הפרויקט נולד מתוך הרצון של קהילת אורות הצפון ליצור תוכן תרבותי עצמאי ולהנגיש ידע, השראה ושיחות מעמיקות לקהל חובבי הז'אנר. הפודקאסט מופק ללא מטרות רווח וכמתנה לקהילה ולקהל הרחב.",
    role: "צילום, עריכת וידאו ופוסט־פרודקשן של פרקי הפודקאסט, לרבות בניית רצף השיחה, שיפור הקצב והפקת גרסאות מותאמות להפצה דיגיטלית.",
    tabs: [
      { k: "about", n: "אודות", html: () => `
        <h3>על הפודקאסט</h3>
        <p>"המפץ הקטן" הוא פודקאסט של קהילת אורות הצפון, שנותן לחובבי פנטזיה ומדע בדיוני מקום להעמיק בספרות הספקולטיבית, להכיר רעיונות ויוצרים חדשים ולנהל שיחות על מה שמחבר את הקהילה.</p>
        <p>הרעיון נולד כבר במפגש הראשון של הקהילה: ליצור תוכן שיישאר גם אחרי האירועים ויגיע גם למי שלא יכול להשתתף בהם. כעבור יותר משנה הוא יצא לדרך כיוזמה עצמאית, ללא מטרות רווח – מתנה לקהל של אורות הצפון.</p>
        <h3>הקונספט</h3>
        <p>בהנחיית אורי מאיר ואביטל קופר־כהן, שגם בוחרים את הנושאים ומכינים את המפגשים. בכל פרק מתארחים סופרים, אנשי אקדמיה, מרצים ויוצרים – מתוך הקהילה ומחוצה לה.</p>
        <p>השיחות חורגות מדיון בספרים: פילוסופיה ומדע, ז'אנרים ומגמות, בניית עולמות ותהליכי כתיבה, חברה וזהות בספרות, והיצירה הישראלית בתחום.</p>
        <h3>ההפקה</h3>
        <p>כל מפגש מצולם ומוקלט (כ־45 דקות) ונערך לפרק ממוקד של 20–30 דקות: הסרת הפסקות, חיבור חלקי השיחה ושיפור הקצב. לצד הפרקים המלאים נוצרים טיזרים ורילסים לרשתות החברתיות.</p>` },
      { k: "s1", n: "עונה ראשונה", intro: `<h3>עונה ראשונה</h3><p>העונה הראשונה צולמה בספריית אורנית והציגה את הפורמט ואת הרעיון המרכזי של הפודקאסט. היא כוללת שיחות עם אורחים בנושאים מגוונים מעולמות הפנטזיה והמדע הבדיוני, וזמינה להאזנה ולצפייה בספוטיפיי וביוטיוב. בחרו פרק מהרשימה – אפשר לצפות בו או להאזין לו כאן באתר.</p><div class="pjlinks"><a class="btn ghost" href="https://open.spotify.com/show/5waW8i4zSTuFiGcIq9wiZX" target="_blank" rel="noopener">🎧 לפודקאסט בספוטיפיי</a><a class="btn ghost" href="https://www.youtube.com/playlist?list=PLC5UwXvKgHrNTfiGOOwusc5B3UqccGQnu" target="_blank" rel="noopener">▶ לפלייליסט ביוטיוב</a></div>`, eps: [
        { n: "פרק 1 – פנטזיה 2000", yt: "vNPOPRyC_Qg", sp: "0UyVklQyqhklMezimRssbg", t: "על הירחון המיתולוגי \"פנטזיה 2000\", שראה אור כשהאינטרנט עוד היה בחיתוליו: זיכרונות ילדות מהמגזין, ההיסטוריה שלו, איך נראות החוברות היום, אייזק אסימוב ו\"איש המאתיים\", האיורים – והחלומות על שנת 2000.", g: ["אורי מאיר – עורך ספרותי ומתרגם ספרי פראצ'ט לעברית", "אביטל קופר־כהן – סופרת ילדים ונוער, מחברת סדרת \"העולם האסור\""] },
        { n: "פרק 2 – טולקין", yt: "4vKkTocIN5o", sp: "2TccW0fsVirAiFCjDQrZnH", t: "מי באמת היה טולקין, ואיך נוצר עולם שכמעט כולנו מרגישים בו בבית? על ספריו, אתגרי התרגום לעברית ותרגום השירים ב\"שר הטבעות\", \"הסילמריליון\", הלגנדריום של הארץ התיכונה – ואיך נולד \"ההוביט\".", g: ["אורי מאיר", "אביטל קופר־כהן"] },
        { n: "פרק 3 – דיסטופיה", yt: "nwnivaOW4iQ", sp: "75cntCvVIyRtFaV4MBywK6", t: "בין חלום לסיוט: מה ההבדל בין אוטופיה לדיסטופיה? דיסטופיה כאקטיביזם וכתקווה, \"המעניק\", דיסטופיה בישראל, קונלי וזהותו בסדרת \"עולם אחר\", משטרים ומעמדות – והשאלה אם התנ\"ך הוא טקסט דיסטופי.", g: ["דניאל רימון – סופר סדרת \"עולם אחר\"", "אורי מאיר", "אביטל קופר־כהן"] },
        { n: "פרק 4 – משחקי תפקידים", yt: "5YSxlBHyjdc", sp: "4oESNQ54C109TbAEDs9oKM", t: "מהו משחק תפקידים שולחני, ואיך מתחילים? הדגמה חיה, מבנה המשחק, המדריך לשליט המבוך, תולדות \"מבוכים ודרקונים\" והמהדורות השונות – והאיזון בין משחק דרמטי למשחק אסטרטגי.", g: ["יולי גרינשפון – מנחת משחקי תפקידים לצעירים ולמבוגרים", "מראיין: אורי מאיר"] },
        { n: "פרק 5 – טעויות פנטסטיות", yt: "31yiqw4R8Vc", sp: "4hqOOr8yLlpDHPy7Kz2CWr", t: "הטעויות שסופרי פנטזיה עושים בספר הראשון: בניית עולם, עקביות, איזון דמויות וקצב עלילה, היכרות עם שוק הספרים, תחקיר בכתיבת פנטזיה – ותחזיות המדע הבדיוני מול המציאות.", g: ["ד\"ר נדב אלמוג", "מראיינת: אביטל קופר־כהן"] },
        { n: "פרק 6 – פנטזיה יהודית", yt: "IJUQTJNO9xE", sp: "7d5vlQ1h0EQetWa4fWYHAZ", t: "מהי פנטזיה יהודית, לאן היא נעלמה וממה היא מתעוררת שוב? מקורות השראה מהמיסטיקה והמסורת, מוטיב הנבואה, \"חרשתא\", \"הלב הקבור\", קטע מ\"מלאך\" – ומה בין ידיעה לנבואה.", g: ["עינת שמשוני – סופרת", "מראיין: אורי מאיר"] },
        { n: "פרק 7 – ספרות YA", yt: "cHHOBNC-VbA", sp: "3YD0wMtZODZRiS0efvOyfV", t: "מה מיוחד בספרות לנוער בוגר שמלהיבה גם מבוגרים בכל העולם? שלושת צירי ההתבגרות של הדמויות, פנטזיה YA כתופעה גלובלית, מתח רומנטי ובניית מארג דמויות – וקטע מתוך \"נסיכה בספק\".", g: ["הילה קופרמן – סופרת סדרת \"בספק\"", "מראיין: אורי מאיר"] },
        { n: "פרק 8 – מדע בדיוני ופיזיקה", yt: "rctPY_T_Hw0", sp: "29Zhl9TJd8Yxg9kFUh1ust", t: "המפגש בין פיזיקה לרומנטיקה: יחסות, קוונטים ותורת המיתרים, למה יקומים מקבילים מציתים את הדמיון, \"דלתות מסתובבות\" – והרומן \"מיתרים פתוחים\".", g: ["תמר דה לה זרדה – סופרת", "מראיינת: אביטל קופר־כהן"] },
        { n: "פרק 9 – פנטזיה וטראומה", yt: "JdJID1XIi5Q", sp: "6zHHu8IqNhb1eagu2XJTRW", t: "החיבור בין גיבורי הפנטזיה לעולם הפוסט־טראומה: טראומה היסטורית יהודית, הקרבה עצמית של הגיבור, השירות בלבנון – והקריאה ב\"שר הטבעות\" במוצב הבופור.", g: ["נדב גולדהגן – מחבר \"ארגז החול\"", "מראיינת: אביטל קופר־כהן"] },
        { n: "פרק 10 – מה קורה בספריות", yt: "Q-LORIQspMw", sp: "2LDwjUHxLbGZSAJeDAfHNV", t: "מצב ספרי הפנטזיה והמד\"ב בספריות: מה מבקשים הקוראים, איך מתפלגים תתי־הז'אנרים, פנטזיה ישראלית מול מתורגמת, קריאה לפי דורות – וסיכום העונה הראשונה.", g: ["אלמוג טרטוט – מייסדת ספריית הלוונדר, ספרנית ומרצה", "מראיינת: אביטל קופר־כהן"] }
      ] },
      { k: "s2", n: "עונה שנייה", intro: `<h3>עונה שנייה</h3><p>בעונה השנייה הפרויקט ממשיך להתפתח, עם פרקים חדשים, אורחים נוספים ונושאים מגוונים. הצילומים מתקיימים בשיתוף ספריית יקנעם, והעונה מרחיבה את שיתוף הפעולה בין אורות הצפון לבין מוסדות תרבות וקבוצות סופרים נוספות.</p><div class="pjsoon">העונה השנייה תעלה החל מינואר 2027.</div>`, eps: [
        { n: "פרק 1 – פנטזיה 2000 חוזרת", yt: "V5nMShi8Dmk", t: "פרק הבכורה של העונה: שיחה עם גיא חסון, מסופרי המדע הבדיוני והפנטזיה הראשונים בעברית, על \"פנטזיה 2000\" – המיזם ההתנדבותי שבזכותו במידה רבה כולנו כאן היום – ועל היצירה שלו לאורך השנים.", g: ["גיא חסון – סופר מדע בדיוני ופנטזיה", "מנחים: אביטל קופר־כהן ואורי מאיר"] }
      ] }
    ] },
  { id: "headstart", n: "הדרך לאור עוברת בהדסטארט", sub: "פרויקט תוכן מבית אורות הצפון", img: "img/aurot.webp", banner: "img/pj_headstart.jpg",
    t: "שלושה פאנלים מצולמים על הדרך של סופרים ויוצרים להוציא לאור את היצירה שלהם בעזרת מימון המונים בהדסטארט: לפני הקמפיין, בזמן הקמפיין ואחריו. יוצרים שכבר עברו את התהליך משתפים מה עבד, מה לא, ואיך הופכים חלום לספר מודפס.",
    role: "יוזם הפרויקט, פיתוח הרעיון והפורמט, הנחיית הפאנלים והובלת התוכן.",
    tabs: [
      { k: "about", n: "אודות", html: () => `
        <h3>על הפרויקט</h3>
        <p>"הדרך לאור עוברת בהדסטארט" הוא פרויקט תוכן מצולם של אורות הצפון על אחד השלבים המאתגרים בחייו של סופר עצמאי: הוצאת ספר לאור במימון המונים.</p>
        <p>פלטפורמות כמו Headstart מאפשרות ליוצרים לגייס תמיכה וליצור קשר עם הקוראים עוד לפני שהספר רואה אור – אבל הצלחה דורשת תכנון, התמדה, ניהול קהילה ויכולת לספר את סיפור הספר. הפרויקט מנגיש את הידע הזה דרך שיחות עם מי שכבר עשו את הדרך.</p>
        <h3>הקונספט</h3>
        <p>שלושה פאנלים מצולמים – לפני הקמפיין, במהלכו ואחריו – עם סופרים ויוצרים שמשתפים מה עבד, מה לא, ומה היו רוצים לדעת מראש: איך בונים קהילה סביב ספר, מתכננים תקציב ומתמודדים כשהתמיכה מתעכבת. לא מדריך תיאורטי, אלא ידע מעשי מנקודות מבט שונות.</p>
        <p>הפרויקט זכה לתמיכת Headstart ולקידום בשיתוף טקסטורה, ונועד לשמש מאגר ידע מתמשך לקהילת היוצרים העצמאיים בישראל.</p>` },
      { k: "eps", n: "צפייה בפרקים", eps: [
        { n: "זירה 1 – טרום הדסטארט", t: "היכרות עם עולם מימון ההמונים והצעדים הראשונים בדרך להפיכת כתב יד לספר. איך בוחרים לצאת לקמפיין, איך מתכוננים אליו ומה צריך להכין לפני שמתחילים לבקש תמיכה מהקהל.", g: ["עינת א. שמשוני – סופרת ילדים ומבוגרים, הוציאה ארבעה ספרים באמצעות מימון המונים ומלווה סופרים בתהליך.", "הילה קופרמן – סופרת וממייסדות קהילת אורות הצפון, הוציאה לאור את ספרה הראשון בסדרת \"בספק\" באמצעות הדסטארט.", "עדי איצקוביץ – מוציאה לאור, עורכת ספרותית ומלווה סופרים בתהליכי הוצאה לאור ומימון המונים."], yt: "UkjrK4R2Df4", q: "הדרך לאור עוברת בהדסטארט טרום הדסטארט" },
        { n: "זירה 2 – הדסטארט", t: "מאחורי הקלעים של קמפיין פעיל: שיווק, רשתות חברתיות, יצירת חשיפה, גיוס תומכים, ניהול ציפיות וההתמודדות עם האתגרים שמגיעים לאורך הדרך.", g: ["עופי כהן־גל – סופרת שהוציאה את ספר הביכורים שלה באמצעות הדסטארט והגיעה ליעד הגיוס בתוך חמישה ימים.", "ליחן שירן – סופרת שהוציאה לאור את ספר הביכורים שלה באמצעות הדסטארט.", "ענבל מרקוביץ – סופרת שהייתה בעיצומו של קמפיין הדסטארט לקראת הוצאת ספר הביכורים שלה."], yt: "WAJUgcz8XNM", q: "הדרך לאור עוברת בהדסטארט זירה 2" },
        { n: "זירה 3 – פוסט הדסטארט", t: "מה קורה אחרי שהקמפיין מסתיים? תהליך ההפקה, העבודה מול אנשי מקצוע, ההדפסה, התשורות והמשלוחים, והאחריות שמגיעה עם ההבטחה להפוך רעיון לספר שמגיע אל הקוראים.", g: ["אביטל קופר־כהן – סופרת וממייסדות אורות הצפון, הוציאה לאור את סדרת \"העולם האסור\" והשלימה בהצלחה קמפיין מימון המונים.", "גילעד ראובן – סופר צעיר וחבר אורות הצפון, שגייס בהצלחה מימון לספר הביכורים שלו \"הפעימה השביעית\".", "חנה צוקרוב – סופרת וחברת אורות הצפון, פרסמה שלושה ספרים והתנסתה גם בקמפיינים שלא הגיעו ליעד הגיוס.", "דני אור – אורח מיוחד, בעל ניסיון רב בהדסטארט וכיום יועץ, שהצטרף לשיחה כדי לחלוק תובנות על הפלטפורמה והחידושים בה."], yt: "b6_7Y1aGucM", q: "הדרך לאור עוברת בהדסטארט פוסט הדסטארט" }
      ] }
    ] },
  { id: "sichot", n: "שיחות סופרים", sub: "סדרת תוכן מבית אורות הצפון", img: "img/aurot.webp", banner: "img/pj_sichot.jpg",
    t: "סדרת מפגשים וראיונות מצולמים העוסקת בעולם הכתיבה, הספרות, הפנטזיה והמדע הבדיוני. בכל פרק נפגשים סופרים מקהילת אורות הצפון עם יוצרים ואנשי מקצוע מתחומי הספרות וההוצאה לאור לשיחה על נושאים מקצועיים, תהליכי יצירה, שיווק, עיצוב, עריכה ובניית קהילות. הפרויקט הוא מיזם חברתי לשיתוף ידע, יצירת קשרים מקצועיים וקידום קהילת הכותבים בישראל, והוא פתוח להשתתפות של סופרים ואנשי מקצוע גם מחוץ לקהילה.",
    role: "יוזם ומפיק הסדרה, פיתוח הקונספט והפורמט, בניית התוכן, איתור וחיבור משתתפים, תיאום והובלת ההפקה, צילום, עריכת וידאו ופוסט־פרודקשן.",
    tabs: [
      { k: "about", n: "אודות", html: () => `
        <h3>על הסדרה</h3>
        <p>"שיחות סופרים" היא סדרת מפגשים מצולמים של אורות הצפון על עולם הכתיבה, הספרות, הפנטזיה והמדע הבדיוני. הרעיון פשוט: ידע מקצועי לא צריך להישאר אצל אדם אחד.</p>
        <p>בכל פרק נפגשים סופר או סופרת מהקהילה עם איש מקצוע מבחוץ – עורכים, מעצבים, אנשי הוצאה לאור ויוצרים – לשיחה ממוקדת בנושא אחד, במקום הרצאה חד־צדדית. הסדרה פתוחה גם ליוצרים מחוץ לקהילה.</p>
        <h3>הערך הקהילתי</h3>
        <p>במקום שכל סופר ילמד הכול מחדש, הסדרה הופכת ניסיון של אחרים למשאב משותף – ובונה תשתית תוכן מתמשכת לאורות הצפון.</p>` },
      { k: "eps", n: "צפייה בפרקים", eps: [
        { n: "פרק 1 – אתר טקסטורה", g: ["משתתפים: אורי מאיר וצביקה גיא."], t: "שיחה על אתר טקסטורה, שנבנה כאינדקס וכפורטל מידע עבור סופרים, כותבים ואנשי תוכן. הפרק עוסק בחשיבות של מאגרי מידע מקצועיים ובכלים שמסייעים ליוצרים למצוא שירותים ומשאבים.", yt: "WVXVEj1jWrc", q: "שיחות סופרים אתר טקסטורה" },
        { n: "פרק 2 – בונים קהילה", g: ["משתתפים: תמר דה לה זרדה, ליחן שירן, רות בידרמן ונטלי בירקן."], t: "מפגש עם מייסדות קהילת \"מודיעין יוצרת\", העוסק בהקמת קהילה ספרותית, הפעילות שלה, מטרותיה והתרומה של קהילה להתפתחות האישית והמקצועית של סופרים.", yt: "OEDY0guIOuM", q: "שיחות סופרים בונים קהילה" },
        { n: "פרק 3 – כריכה שיווקית", g: ["משתתפים: דניאל רימון ודותן כהן."], t: "שיחה על תפקידה של הכריכה ככלי שיווקי, ההבדלים בין עיצוב כריכות פנטזיה ומדע בדיוני, העבודה בין סופר למעצב, והשפעת הבינה המלאכותית על עולם האיור ועיצוב הכריכות.", yt: "7z_wpHWSv9U", q: "שיחות סופרים כריכה שיווקית" },
        { n: "פרק 4 – עריכה ספרותית", g: ["משתתפים: ענבל מרקוביץ וזוהר בן יאיר מהוצאת ינאי."], t: "שיחה על תהליך העריכה הספרותית, חשיבותו בדרך להוצאת ספר לאור, האתגרים בתקשורת בין סופר לעורך, בעיות שעולות במהלך העבודה והשאלה מתי כתב היד באמת מוכן.", yt: "VFeLYoUDib8", q: "שיחות סופרים עריכה ספרותית" }
      ] }
    ] }
];
PROJ.push(PROJ.shift()); window.PROJ = PROJ;

/* ---------- כתבות מהעיתון + הקראה ---------- */
const ARTICLES = [{ id: "galileo275", title: "תגידו גבינה!", pub: "גליליאו צעיר · גיליון 275 · דצמבר 2026", cover: "img/press_galileo_cover.jpg", pages: ["img/press_galileo_20.jpg", "img/press_galileo_21.jpg", "img/press_galileo_22.jpg", "img/press_galileo_23.jpg"],
  about: "כתבה פרי עטי שהתפרסמה בגיליון דצמבר של גליליאו צעיר, מגזין ירחוני לילדים ולנוער, ועוסקת בהתפתחות הצילום. מסע בעקבות הדרך שבה הפכה המצאת הצילום מטכנולוגיה מסורבלת ומורכבת לכלי נגיש שנמצא כמעט בכל כיס, לצד הצצה למדע שמאחורי העדשה: איך מצלמה לוכדת אור והופכת אותו לתמונה?",
  lead: "היום לכל אחד מאיתנו יש מצלמה בכף היד, אבל איך הכול התחיל? כשבני האדם גילו שאפשר לצייר בעזרת אור!",
  body: [
    "עצמו את העיניים, ספרו עד שלוש ופקחו אותן. מה אתם רואים? אולי את החדר שלכם, את הכלב הרץ בחצר או את השקיעה מבעד החלון. עכשיו דמיינו שהייתם רוצים לשמור את הרגע הזה לנצח, אבל אין לכם טלפון או מצלמה. איך הייתם עושים את זה?",
    "במשך אלפי שנים זו הייתה אחת השאלות שהעסיקו אנשים. הם רצו לשמור רגעים מהחיים, אבל יכלו רק לצייר אותם. עד שלפני כמאתיים שנה קרה משהו מדהים: בני האדם גילו שאפשר \"לכתוב\" או \"לצייר\" בעזרת אור. כך נולד הצילום.",
    ["h", "קסם בתוך חדר חשוך"],
    "לפני שהמציאו את המצלמה יצרו מתקן פשוט אך מופלא שנקרא קמרה אובסקורה (בעברית: החדר החשוך). דמיינו חדר סגור לחלוטין, שבאחד מקירותיו יש חור קטן מאוד. קרני האור מבחוץ חודרות דרך החור ומקרינות על הקיר שממול תמונה של העולם שבחוץ. אבל הפתעה: התמונה מופיעה הפוכה!",
    "מדוע? כי קרני האור נעות בקווים ישרים. האור המגיע מראש העץ למשל עובר דרך החור ופוגע בתחתית הקיר של החדר, ואילו האור מהאדמה העובר דרך החור מגיע לחלק העליון של הקיר.",
    "כבר לפני מאות שנים השתמשו אומנים בשיטה הזאת כדי לצייר נופים בדיוק רב. הם עוד לא ידעו איך לשמור את התמונה, אבל הרעיון כבר היה שם. הם רק לא ידעו כיצד לממש אותו.",
    ["h", "האיש שחיכה שעות"],
    "לפני מאתיים שנה הצליח ממציא צרפתי בשם ז'וזף ניספור נייפס לעשות דבר שאיש לא עשה לפניו. הוא הציב קמרה אובסקורה מול חלון ביתו ומרח על לוח מתכת חומר מיוחד שהתקשה כשהאור פגע בו. ואז... הוא פשוט חיכה. לא דקה. לא שעה. שעות ארוכות!",
    "רק לאחר זמן רב התקבלה התמונה הראשונה שנשמרה. אם תביטו בה היום, היא תיראה לכם מטושטשת ופשוטה מאוד, אבל באותו רגע היא שינתה את ההיסטוריה: בפעם הראשונה הצליח אדם ללכוד רגע אמיתי בעזרת אור בלבד, ללא מגע יד!",
    "במשך הזמן פותחה שיטתו של ממציא הצילום ושונתה מאוד ואפשרה לקבל תמונות חדות על לוחות מתכת.",
    ["h", "למה אף אחד לא חייך?"],
    "המצלמה פועלת בדומה לעין שלנו: עדשת המצלמה מרכזת את קרני האור בדומה לקרנית ולעדשה שבעין. הצמצם קובע כמה אור ייכנס, כמו האישון שלנו המתרחב בחושך ומצטמצם באור. החיישן או סרט הצילום קולטים את התמונה, כמו המוח שלנו שמפרש את מה שאנחנו רואים.",
    "אם ראיתם פעם תמונות ישנות בשחור־לבן, אולי שמתם לב שכמעט תמיד המצולמים נראים בהן רציניים מאוד ואף אחד אינו מחייך. זה לא מפני שהם לא אהבו לצחוק או מפני שהצלמים לא ידעו לבקש \"סיי צ'יז\". אלא מאחר שבראשית ימי הצילום היה צריך לשבת כמעט בלי לזוז במשך דקות ארוכות כדי שהתמונה תצליח. אפילו מצמוץ קטן היה עלול לטשטש את הפנים. נסו לדמיין ילד בן ארבע שמבקשים ממנו לשבת בלי לזוז במשך חמש דקות...",
    ["h", "מצלמה לכל ילד"],
    "שנים רבות יכלו רק אנשים עשירים או צלמים מקצועיים להרשות לעצמם לקנות מצלמה. ואז הגיע יזם אמריקני בשם ג'ורג' איסטמן והקים את חברת הצילום קודאק בסוף המאה ה־19. בהתחלה מכרה החברה אביזרי צילום בטכניקה הישנה והמסורבלת, אבל איסטמן עבד על פיתוח שיטה יעילה יותר. כך יצרה בשנת 1885 החברה את סרט הצילום הגמיש הראשון. בסרט זה החומר הרגיש לאור נמצא על נייר.",
    "בשנת 1888 רשם איסטמן פטנט על המצלמה שמתאימה לסרט הזה והחל למכור אותה תמורת 25 דולר בלבד, כולל גליל ראשון שאפשר לצלם בו מאה תמונות, ואותו היו שולחים למטה החברה לפיתוח ולהדפסה.",
    "ברגע שהתהליך המסובך והיקר של פיתוח התמונות נעשה פשוט וזול – הצילום נהיה נגיש יותר, והמצלמה זכתה להצלחה מיידית. פתאום יכלה כמעט כל משפחה לצלם. ילדים צילמו את הכלב. הורים תיעדו ימי הולדת. אנשים חזרו מחופשה עם אלבום שלם. הצילום נעשה חלק מהחיים.",
    ["h", "העולם מקבל צבע"],
    "אך סרט הצילום שפיתח איסטמן היה בשחור־לבן, וכל התמונות הודפסו בשחור־לבן. בשנת 1935 הוצג לראשונה סרט הצילום הצבעוני, ולפתע היה אפשר ללכוד בתמונה את העולם כמו שאנחנו רואים אותו באמת.",
    "ואז, לאחר כמעט מאה שנות צילום על סרטים, הגיע עידן חדש: קודאק פיתחה את המצלמה הדיגיטלית הראשונה בעולם. במקום בסרט צילום, מצלמות השתמשו בחיישן דיגיטלי. החיישן הוא משטח זעיר ובו מיליוני נקודות קטנות, כל אחת מהן קולטת אור ויוצרת ממנו מידע, ואת המידע הזה המחשב מעבד. כיום כמעט בכל טלפון נייד יש מצלמה חזקה יותר ממצלמות מקצועיות רבות שהיו קיימות רק לפני שלושים שנה.",
    "אך המצלמה היא רק כלי להשגת התמונה. מה שעושה תמונה מיוחדת הוא האדם המצלם. הצלם בוחר את הרגע, את הזווית, את התאורה ואת הסיפור שהוא רוצה לספר בעזרת התמונה. לפעמים תמונה אחת מצליחה לרגש יותר מאלף מילים, ואולי דווקא אתם תצלמו את התמונה הבאה שתשנה את הדרך שאנשים רואים את העולם."
  ],
  box: { h: "עשו זאת בעצמכם! איך לבנות קמרה אובסקורה בבית?", need: "קופסת נעליים עם מכסה, נייר שחור, נייר אפייה, ריבוע קטן של נייר אלומיניום, דבק, מספריים וסיכה.",
    steps: ["מרפדים את פנים הקופסה בנייר שחור.", "חותכים חלון קטן באחד הצדדים ומדביקים עליו נייר אפייה.", "בצד שמולו יוצרים פתח קטן ומכסים אותו בנייר אלומיניום.", "בעזרת סיכה מחוררים חור זעיר במרכז נייר האלומיניום.", "סוגרים היטב את הקופסה.", "מכוונים את החור לעבר חלון מואר."],
    end: "אם הכול הצליח, אפשר לראות על נייר האפייה תמונה קטנה והפוכה של העולם שמחוץ לקופסה. ממש כך התחיל הסיפור של הצילום!" },
  bio: "דניאל רימון הוא סופר שכתב את סדרת הספרים \"עולם אחר\" (פנטזיה ומדע בדיוני), מרצה לתקשורת ולצילום ומייסד קבוצת \"אורות הצפון\". מאמין שאפשר להכיר אנשים דרך התמונות שהם מצלמים."  },
 { id: "fsf", title: "מה ההבדל בין פנטזיה למדע בדיוני?", pub: "מאמר שפורסם באינטרנט", pagesH: "המאמר כפי שפורסם", coverAlt: "איור: נער קורא ספר, ומהספר עולים טירה וחללית", cover: "img/press_fsf_cover.jpg", pages: ["img/press_fsf1.jpg", "img/press_fsf2.jpg"],
  about: "מאמר פרי עטי שפורסם באינטרנט ועוסק בשאלה שקוראים רבים שואלים מול מדף הספרים: מה בעצם מבדיל בין פנטזיה למדע בדיוני? המאמר מסביר שההבדל אינו בדרקונים או בחלליות, אלא בכוח שמניע את העולם, ובוחן יצירות כמו \"שר הטבעות\", \"הארי פוטר\", \"אני, רובוט\", \"חולית\" ו\"מלחמת הכוכבים\".",
  lead: "שני ז'אנרים, אינסוף עולמות והבדל אחד שמשנה הכול",
  body: ["לא מעט קוראים עומדים מול מדף הספרים בחנות, מביטים בשלט \"פנטזיה ומדע בדיוני\" ותוהים האם באמת יש הבדל בין השניים. הרי בשני הז'אנרים אפשר למצוא עולמות שלא קיימים, יצורים מופלאים, כוחות יוצאי דופן, גיבורים שנלחמים על עתיד האנושות והרפתקאות שחורגות מכל מה שאנחנו מכירים. לעיתים אפילו אותם קוראים שנהנים משני התחומים משתמשים במונחים בערבוביה, כאילו מדובר בשמות שונים לאותו סוג של ספר.", "אבל האמת היא שפנטזיה ומדע בדיוני אינם אותו ז'אנר. הם אמנם בני דודים קרובים, ולעיתים אף נפגשים באותה יצירה, אך כל אחד מהם מבוסס על תפיסת עולם שונה לחלוטין. ההבדל ביניהם אינו טמון בכמות הדרקונים, בחלליות או ברובוטים שמופיעים בסיפור, אלא בשאלה עמוקה הרבה יותר: מהו הכוח שמניע את העולם?", "זוהי אולי השאלה החשובה ביותר שכל קורא יכול לשאול את עצמו. האם הדברים הבלתי אפשריים שקורים בסיפור מתרחשים משום שהעולם פועל לפי חוקים קסומים, או משום שהמדע והטכנולוגיה הגיעו לרמה חדשה? ברגע שמבינים את ההבחנה הזאת, הגבול בין שני הז'אנרים הופך לברור הרבה יותר.", "אפשר לסכם זאת במשפט אחד: הפנטזיה שואלת \"מה היה קורה אילו קסם באמת היה קיים?\", ואילו המדע הבדיוני שואל \"מה היה קורה אילו המדע היה מתקדם הרבה מעבר למה שאנחנו מכירים היום?\"", "זה נשמע כמו הבדל קטן, אך למעשה מדובר בשתי דרכים שונות לחלוטין להסתכל על העולם. הפנטזיה היא במידה רבה היורשת של המיתולוגיות והאגדות. במשך אלפי שנים סיפרו בני האדם על אלים, שדים, מכשפות, פיות, מפלצות וחרבות קסומות. לפני שהמדע ידע להסביר ברקים, ליקויי חמה או רעידות אדמה, הסיפורים המיתולוגיים העניקו להם משמעות. גם כאשר הפנטזיה המודרנית נולדה במאה העשרים, היא לא זנחה את השורשים האלה. היא פשוט העניקה להם צורה חדשה.", "כאשר קוראים את שר הטבעות, איש אינו מחפש הסבר מדעי לכך שהקוסם גנדלף מסוגל להפעיל קסמים, או לכך שטבעת אחת מסוגלת להשחית את נפשו של כל מי שעונד אותה. הקסם אינו תופעת לוואי של טכנולוגיה מתקדמת, אלא כוח עתיק, מסתורי ועמוק, חלק בלתי נפרד מהבריאה עצמה. האלפים, הגמדים, האנטים והדרקונים אינם תוצאה של ניסוי גנטי: הם פשוט קיימים בעולם הזה, בדיוק כפי שבני אדם קיימים בעולם שלנו.", "גם בהארי פוטר אין ניסיון להסביר כיצד שרביט יודע לבצע לחש מסוים או מדוע אדם מסוגל להפוך לחתול באמצעות שיקוי. ישנם חוקים, יש לימודים, יש בתי ספר ומבחנים, אך כל אלה נועדו להסדיר את השימוש בקסם – לא להסביר אותו מבחינה מדעית. זהו בדיוק ההבדל החשוב: מערכת חוקים אינה הופכת קסם למדע.", "בשנים האחרונות נוהגים רבים להצביע על יצירות כמו הערפילאים כהוכחה לכך שפנטזיה יכולה להיות כמעט \"מדעית\". ואכן, סנדרסון בונה מערכות קסם מורכבות להפליא, המבוססות על כללים ברורים, מגבלות ומחירים. קוראים יכולים כמעט לחשב מה מסוגלת כל דמות לעשות ומהם גבולות הכוח שלה. ובכל זאת, מקורו של הכוח נשאר קסום. אין מעבדה שמייצרת אותו ואין נוסחה פיזיקלית שמסבירה אותו. לכן, גם כאשר הקסם נראה מסודר ומדויק, הוא עדיין נשאר פנטזיה.", "המדע הבדיוני, לעומת זאת, נולד מתוך הסקרנות האנושית. הוא אינו שואל מה יקרה אם יופיע קוסם, אלא מה יקרה אם בני האדם ימשיכו להתפתח. האם נצליח ליצור רובוטים שחושבים כמו בני אדם? האם נטוס בין כוכבים? האם נערוך שינויים גנטיים בעצמנו? האם נוכל להעלות את התודעה שלנו אל מחשב ולהמשיך לחיות גם לאחר שהגוף ימות? אלו השאלות שמעסיקות את המדע הבדיוני.", "כאשר קוראים את אני, רובוט, ברור שהמרכז אינו רובוטים בלבד. השאלה האמיתית היא מה יקרה לחברה כאשר מכונות יהפכו לחכמות מספיק כדי לקבל החלטות בעצמן. אסימוב אינו משתמש ברובוטים כקישוט עלילתי, אלא ככלי לבחינת שאלות מוסריות ופילוסופיות שנראות היום רלוונטיות מתמיד בעידן הבינה המלאכותית.", "גם חולית, שנחשב בעיני רבים לאחד מספרי המדע הבדיוני הגדולים בכל הזמנים, אינו עוסק רק בחלליות ובכוכבי לכת. זהו רומן על אקולוגיה, פוליטיקה, דת, אבולוציה ושליטה במשאבים. אמנם מופיעים בו אנשים בעלי יכולות כמעט על־אנושיות, אך מרבית הרעיונות מוסברים באמצעות אבולוציה, חינוך, גנטיקה ותהליכים חברתיים ולא באמצעות קסם.", "מעניין לגלות שלפעמים התוצאה הסופית יכולה להיות כמעט זהה. דמיינו אדם שמרחף באוויר. בפנטזיה, הוא כנראה הטיל על עצמו לחש. במדע בדיוני, הוא עשוי להשתמש בחליפת הנעה מתקדמת, בשדה כבידה מלאכותי או בשינוי גנטי שמאפשר לו לעשות זאת. בשני המקרים האדם עף, אבל הסיבה לכך שונה לחלוטין.", "זו גם הסיבה שמדע בדיוני אינו חייב להיות \"אפשרי\". רבים חושבים שכדי שספר ייחשב מדע בדיוני, כל הטכנולוגיות המופיעות בו חייבות להיות מבוססות על מדע קיים. בפועל, הז'אנר מעניק לעצמו חופש רב לדמיין טכנולוגיות שעדיין אינן קיימות ואולי לעולם לא יהיו קיימות. כל עוד העולם מנסה להסביר את התופעות באמצעות מדע, גם אם מדובר במדע ספקולטיבי, הוא עדיין שייך למדע הבדיוני.", "כאן נכנסות לתמונה גם היצירות שמסרבות לבחור צד.", "מעטות היצירות שעוררו דיון רב יותר מאשר מלחמת הכוכבים. מצד אחד, מדובר ביקום מלא חלליות, רובוטים, אימפריות גלקטיות וכלי נשק עתידניים. מצד שני, הכוח שמניע את גיבורי הסיפור – \"הכוח\" – הוא למעשה כוח רוחני ומיסטי, שאינו מוסבר באמצעים מדעיים. לכן חוקרי ספרות וקולנוע רבים מגדירים את \"מלחמת הכוכבים\" לא כמדע בדיוני טהור, אלא כ\"פנטזיית חלל\" – יצירה הלובשת את בגדיו של המדע הבדיוני, אך ליבה הוא פנטסטי.", "ככל שהז'אנרים התפתחו, הגבולות ביניהם הפכו גמישים יותר. סופרים מודרניים אינם חוששים לשלב טכנולוגיה עם קסם, מיתולוגיה עם בינה מלאכותית, דרקונים עם חלליות או מכשפות עם מחשבי־על. לעיתים הם אף משחקים בכוונה עם הציפיות של הקוראים, עד שקשה לקבוע היכן מסתיימת הפנטזיה ומתחיל המדע הבדיוני.", "את התופעה הזו היטיב לנסח סופר המדע הבדיוני ארתור ס' קלארק, שכתב את אחד המשפטים המצוטטים ביותר בתחום: \"כל טכנולוגיה מתקדמת במידה מספקת אינה ניתנת להבחנה מקסם\". המשפט הזה מסביר מדוע לעיתים קשה כל כך להבדיל בין הז'אנרים. אם נציג לאדם שחי לפני אלף שנה סמארטפון, לוויין או בינה מלאכותית, הוא כנראה יראה בהם כישוף. ההבדל הוא שהקורא המודרני יודע שמאחורי הטכנולוגיה עומדים מדע והנדסה, גם אם הם מורכבים מאוד.", "אולי דווקא משום כך שני הז'אנרים ממשיכים להיות רלוונטיים גם במאה ה־21. הפנטזיה מעניקה לנו מרחב לחלום על קסם, על גיבורים, על נבואות, על ממלכות עתיקות ועל המאבק הנצחי בין אור לחושך. המדע הבדיוני, לעומתה, מאפשר לנו לבחון את העתיד האפשרי של האנושות ולשאול כיצד תיראה החברה בעוד חמישים, מאה או אלף שנים. האחד מביט אל המיתוסים שמאחורינו, והשני אל האפשרויות שמולנו.", "ובסופו של דבר, אולי זו גם הסיבה שאין באמת צורך לבחור ביניהם. קורא אחד יכול להתרגש באותה מידה ממסע של קוסם המחפש חרב אגדית וממסע של אסטרונאוט המחפש כוכב חדש להתיישבות. שני הז'אנרים מעוררים את הדמיון, מרחיבים את גבולות המחשבה ומאפשרים לנו לשאול שאלות שלא תמיד אפשר לשאול בתוך המציאות היומיומית.", "הקסם והמדע אולי פועלים לפי חוקים שונים, אך שניהם מזכירים לנו את אותו הדבר בדיוק: הסיפורים הגדולים ביותר אינם אלה שמספרים לנו איך העולם נראה, אלא אלה שמאפשרים לנו לדמיין איך הוא יכול היה להיות."] },
 { id: "isr", title: "על הפריחה של הפנטזיה, המדע הבדיוני והדיסטופיה הישראלית", pub: "מאמר שפורסם באינטרנט", pagesH: "המאמר כפי שפורסם", coverAlt: "איור עיפרון של דרקון", cover: "img/press_isr_cover.jpg", pages: ["img/press_isr1.jpg", "img/press_isr2.jpg", "img/press_isr3.jpg"],
  about: "מאמר פרי עטי על הפריחה של הספרות הספקולטיבית בישראל: למה דווקא עכשיו יותר ויותר סופרים ישראלים כותבים פנטזיה, מדע בדיוני ודיסטופיה, מה שינו הקורונה והשנים שאחריה, מה אפשר ללמוד מרשימות הזכאות לפרס גפן, למה רבים בוחרים בהוצאה עצמית, ולאן הולכת הספרות הישראלית.",
  lead: "למה דווקא עכשיו?",
  body: ["יש משהו כמעט אירוני בכך שדווקא במדינה שבה המציאות מצליחה להפתיע כמעט מדי יום, יותר ויותר סופרים בוחרים לברוח אל עולמות שלא קיימים. או אולי זו בכלל לא בריחה. אולי זו הדרך היחידה להבין את המציאות.", "במשך שנים רבות נחשבו הפנטזיה והמדע הבדיוני בישראל לז'אנרים שוליים. בעוד שבארצות הברית ובבריטניה הם עמדו בראש רשימות רבי־המכר, בישראל הם נתפסו בעיקר כתחביב של קהל מצומצם.", "הספרות \"הרצינית\" עסקה במשפחה, צבא, טראומה, זהות ופוליטיקה. דרקונים, קסם או אימפריות עתידניות נתפסו כמשהו אחר – לא ממש ספרות, אלא בידור.", "אבל משהו השתנה. בעשור האחרון, ובעיקר מאז הקורונה, יותר ויותר סופרים ישראלים כותבים עולמות אחרים: ממלכות קסומות, ערים דיסטופיות, חברות טוטליטריות, טכנולוגיות שמחליפות בני אדם, וקסם שמתנגש בבינה מלאכותית. ולמרבה ההפתעה, גם הקוראים הגיעו. זו כבר אינה תופעה שולית. היא עדיין לא הזרם המרכזי של הספרות הישראלית, אבל היא צומחת, מתרחבת, ומייצרת לעצמה שפה, קהילה ושוק עצמאי.", ["h", "הקורונה שינתה את הדרך שבה אנחנו קוראים סיפורים"], "עד 2020 נדמה היה שהעולם יציב יחסית. ואז הוא נעצר. סגרים, בידודים, מגפה עולמית ואי־ודאות הפכו למציאות יומיומית. בתוך המציאות הזו, ספרות דיסטופית ומדע בדיוני הפסיקו להיראות כמו \"עתיד רחוק\" והתחילו להרגיש כמו אפשרות ממשית.", "מחקרים בינלאומיים על הרגלי קריאה בתקופת הקורונה הצביעו על עלייה בצריכת ספרות דיגיטלית וספרות ז'אנר (אין נתון ישראלי מרוכז רשמי בנושא זה: מדובר במגמות כלליות שדווחו בתעשיית הספרים העולמית ובדוחות שוק קריאה).", "המשמעות הייתה לא רק יותר קריאה, אלא שינוי בתודעה.", "הקורא החל לחפש סיפורים שמסבירים אי־ודאות, פחד, שליטה ואובדן שליטה. וזה בדיוק המקום שבו הפנטזיה והמדע הבדיוני חזקים.", ["h", "המהפכה השקטה של הספרות הספקולטיבית בישראל"], "המציאות הישראלית הפכה מורכבת עוד יותר; אם הקורונה פתחה את הדלת, השנים שלאחר מכן הרחיבו אותה.", "הקיטוב החברתי, המאבקים הפוליטיים, ההתפתחויות הטכנולוגיות, ובעיקר הטראומה הלאומית של 7 באוקטובר והמלחמה שבאה בעקבותיה, יצרו מציאות שבה נדמה כי המציאות עצמה הפכה לסיפור שקשה לעכל.", "דווקא בתקופות כאלה, סופרים רבים אינם מבקשים לכתוב ישירות על מהדורות החדשות. הם בונים עולם חדש. לא כדי לברוח, אלא כדי לשאול שאלות שקשה לשאול ישירות.", "אין כיום נתון רשמי שמספר כמה ספרי פנטזיה, מדע בדיוני ודיסטופיה ישראליים יוצאים לאור בכל שנה. גם הספרייה הלאומית אינה מסווגת את כלל הספרים לפי ז'אנר, ולכן קשה להציג מספר מדויק.", "אבל מי שפועל בתחום מרגיש את השינוי היטב. בכל שנה מצטרפים יוצרים חדשים. יותר הוצאות לאור מוכנות לפרסם ספרות ספקולטיבית, ובמקביל צומחים עשרות פרויקטים עצמאיים של סופרים שבוחרים להוציא את ספריהם בעצמם.", ["h", "כמה ספרי פנטזיה ומדע בדיוני יוצאים בישראל?"], "כאן מתחילה הבעיה המחקרית הגדולה: בישראל אין גוף רשמי שמסווג ספרים לפי ז'אנר. לכן אין מספר מדויק של ספרי פנטזיה, מדע בדיוני ודיסטופיה היוצאים מדי שנה.", "עם זאת, ניתן להסתמך על אינדיקציות עקיפות. פרס גפן, המוענק על ידי האגודה הישראלית למדע בדיוני ופנטזיה, כולל מדי שנה רשימת זכאות רחבה של יצירות מקור ותרגום.", "בשנת 2026, לדוגמה, פורסמה רשימה הכוללת עשרות יצירות זכאיות בקטגוריות שונות של ספרות ספקולטיבית, ומתוכן נבחרים מועמדים סופיים (פרס גפן, רשימות זכאות 2026, האגודה הישראלית למדע בדיוני ולפנטזיה). השנה היו זכאים 83 ספרי מקור ספקולטיביים שראו אור בשנת 2025, לעומת 33 ספרים שיצאו לאור והיו מועמדים בשנת 2025 לפרס גפן. מדובר בגידול של כ־151% בין השנים 2024–2025, והצפייה היא שבשנת 2026 המספר יוכפל גם כן.", "בהיעדר נתונים רשמיים, ניתן לשער הערכות בלבד:", "קצב הגדילה של ספרים היוצאים לאור בתחום הפנטזיה והמדע הבדיוני עומד על הכפלה של פי שלושה או ארבעה בשנה, וחלק ניכר מהיצירות הוא בהוצאה עצמית או בהוצאות קטנות (הערכה לא מאומתת). מספר גבוה יותר של ספרים מתורגמים בז'אנר יוצא מדי שנה דרך הוצאות מסחריות (הערכה חלקית על בסיס קטלוגי הוצאות).", "המשמעות אינה המספר המדויק אלא המגמה: השוק קטן, אך פעיל וצומח.", "הקהילה השתנתה. בעבר הייתה הפנטזיה בישראל נחלתם של מעטים. כיום מדובר בקהילה רחבה, פעילה ומגוונת.", "כנסים כמו אייקון, עולמות ומיתופיה מושכים מדי שנה אלפי משתתפים. קהילות קוראים ברשתות החברתיות מונות אלפי חברים. פודקאסטים, מועדוני קריאה, ערוצי ספרים ויוצרי תוכן מקדישים יותר ויותר מקום ליצירה ישראלית מקורית.", "דור שלם גדל על הארי פוטר, שר הטבעות, משחקי הכס, משחקי מחשב, אנימה וסדרות סטרימינג עתירות דמיון. עבורו, פנטזיה אינה ז'אנר נישתי, אלא דרך טבעית לספר סיפור.", ["h", "למה דווקא הוצאה עצמית?"], "אולי הנתון המעניין ביותר אינו כמה ספרים יוצאים לאור, אלא כיצד הם יוצאים.", "יותר ויותר סופרי פנטזיה ומדע בדיוני בישראל בוחרים בהוצאה עצמית, גם כאשר עומדות בפניהם אפשרויות אחרות.", "הסיבה הראשונה היא חופש יצירתי. ספר פנטזיה אינו רק סיפור. הוא עולם שלם: מפות, היסטוריה, תרבויות, שפות, קסם, איורים, ולעיתים גם סדרה של חמישה או שישה כרכים. לא כל הוצאה מסחרית מוכנה להתחייב למסע כזה.", "בהוצאה עצמית הסופר שומר על השליטה המלאה: הוא בוחר את העורך, המאייר, המעצב, איכות ההדפסה, קצב ההוצאה ואפילו את אסטרטגיית השיווק.", "הסיבה השנייה היא כלכלית. בעוד שההשקעה הראשונית גבוהה יותר, הצלחה מסחרית מותירה בידי היוצר חלק משמעותי יותר מההכנסות.", "והסיבה השלישית היא הקהילה. הרשתות החברתיות שינו לחלוטין את כללי המשחק. סופרים יכולים לבנות קהל עוד לפני שהספר יורד לדפוס, לחשוף תהליכי כתיבה, לנהל שיח עם הקוראים ולהפוך את הסדרה לחוויה משותפת.", ["h", "למה דווקא דיסטופיה?"], "הדיסטופיה היא הרבה יותר מסיפור על עתיד אפל. היא שואלת שאלה אחת פשוטה: מה יקרה אם נמשיך בדרך שבה אנחנו הולכים היום? זו אינה נבואה. זו מראה.", "ודווקא בישראל, מדינה שבה שאלות של ביטחון, זהות, דמוקרטיה וטכנולוגיה מלוות את החיים מדי יום, הדיסטופיה הופכת לכלי ספרותי עוצמתי במיוחד. הפנטזיה כבר מזמן אינה רק בריחה מהמציאות (יש הטוענים שפנטזיה היא אסקפיזם), אבל אולי בדיוק להפך: הדיסטופיה מאפשרת לדבר על דת, פוליטיקה, כוח, אמונה, גזענות, אהבה, הקרבה, אובדן ומשפחה מבלי להזכיר אף מפלגה, מדינה או אירוע היסטורי.", "בשנת 2026 ניתן לראות כי הפנטזיה והמדע הבדיוני הישראלי מתמקדים פחות בעולמות רחוקים של חלל וגלקסיות, ויותר בהרחבה של המציאות המקומית. אחד הצירים המרכזיים הוא הדיסטופיה הישראלית: סיפורים המציגים עתיד קרוב שבו החברה הישראלית מתמודדת עם עומס טכנולוגי, מערכות שליטה ומעקב, עירוניות צפופה ושינויים חברתיים ופוליטיים שמרגישים כמו המשך ישיר של ההווה.", "במקביל מתרחבת מאוד הפנטזיה היהודית־מיתולוגית, המבוססת על מקורות כמו קבלה, מדרשים ותנ\"ך, שמקבלים פרשנות חדשה והופכים למערכות קסם ולעולמות על־טבעיים מקומיים. לצד זאת, המדע הבדיוני הישראלי נע לכיוון ריאליסטי־טכנולוגי, עם עיסוק בבינה מלאכותית, ברובוטיקה, בזהות דיגיטלית ובהשפעת הטכנולוגיה על חיי היום־יום, לרוב בהקשר חברתי וביטחוני.", "נושאים נוספים שחוזרים ביצירות רבות הם שינויי אקלים, מחסור במשאבים והגירה, לצד היסטוריה חלופית של מדינת ישראל וגרסאות שונות של המציאות המקומית. בתוך כל אלה בולטת גם מגמה חדשה יחסית של חיפוש תקווה בתוך עולמות דיסטופיים: ניסיון לא רק להציג קריסה, אלא גם לבחון אפשרות של תיקון, קהילה וצמיחה מחודשת.", ["h", "העתיד של הספרות הישראלית"], "ייתכן שהשאלה כבר אינה האם יש מקום לפנטזיה ולמדע בדיוני בעברית. השאלה היא עד כמה רחוק הם עוד יגיעו. בכל שנה מצטרפים סופרים חדשים. קהילת הקוראים גדלה. ההוצאות מגלות פתיחות רבה יותר, וההוצאה העצמית מאפשרת ליוצרים להגשים חזונות שבעבר היו נשארים במגירה.", "ייתכן שבעוד עשור כבר לא נדבר על \"ספרות פנטזיה ישראלית\" כעל תופעה מיוחדת. פשוט נדבר על ספרות ישראלית.", "כי בסופו של דבר, ספרות טובה אינה נמדדת בשאלה אם יש בה קסם, דרקונים או חלליות. היא נמדדת ביכולת שלה לגרום לנו לשאול שאלות. ולפעמים, כדי להבין טוב יותר את העולם שבו אנחנו חיים, צריך קודם להמציא עולם אחר."] },
 { id: "beyond", cat: "aurot", title: "מעבר לספר: את הטיפים האלה תקראו שוב, ושוב, ושוב...", pub: "מדור \"מעבר לספר\" · אורות הצפון", byLine: "ראיינה: אנה ערו", gallery: [["img/press_beyond.jpg", "הכרזה של הראיון: דניאל רימון ליד עמדת עריכה, ותמונה של אנה ערו"]], pages: [],
  about: "ראיון שערכה הסופרת אנה ערו במדור \"מעבר לספר\" של קבוצת \"אורות הצפון\". בראיון אני מספר איך בניתי את עצמי ברשתות החברתיות, מה הקשר בין כתיבת ספר לבין ניהול חיים דיגיטליים, אילו תכנים כדאי לסופרים לשתף, ומה בעיניי ה\"מעבר לספר\" של כל יוצר.",
  lead: "דניאל רימון, מחבר סדרת \"עולם אחר\", נותן טיפים לסופרים על רשתות חברתיות, שיווק ובניית קהילה",
  body: ["את התשובות של הסופר דניאל רימון, מחבר סדרת \"עולם אחר\", קראתי - ואז קראתי שוב. ושוב.", "ובכל פעם מצאתי עוד נקודה שאותה אשתדל לזכור ולאמץ-", "בעשייה הדיגיטלית שלי בפרט, ובחיפוש ערך מוסף לכתיבה בכלל.", "את דניאל רימון יצא לי להכיר אחרי שהצטרפתי לקבוצת \"אורות הצפון\" -", "כאחד ממנהיגי הקבוצה, כזה שיודע המון על כמעט כל דבר, וכזה שעושה סרטונים מעולים.", "היום ב\"מעבר לספר\" דניאל נותן טיפים שהם מתנה לכל סופר.", ["h", "איך בנית את עצמך כאישיות סושיאל מדיה?"], "\"כשלמדתי קולנוע, ידעתי שאני רוצה להתמקד ביצירת אמנות, וזה גם מה שעשיתי אחרי הלימודים. בעיקר סרטים קצרים והפקות קטנות. אולי מדי פעם עשיתי גם סרטוני תדמית, אבל לא משהו שהיה קשור במיוחד לעולם הסושיאל.\"", "\"אחרי שהוצאתי את הספרים שלי לאור, הבנתי שאני לא יודע מספיק על שיווק ועל הרשתות החברתיות, אז החלטתי לקחת קורס בתל אביב. מאוד נהניתי ממנו, ושם גם הבנתי את הזיקה האדירה שיש לי לתחום, במיוחד בכל מה שקשור לצילום ולעריכה. פרויקט הגמר שלי היה בניית תוכנית אסטרטגית לקמפיין הדסטארט עבור הספר השני שלי, \"החול זוכר\". כמובן, שהקמפיין הזה צלח בסופו של דבר.\"", "\"במהלך הקורס למדתי טוב יותר כיצד לשווק את עצמי ואת הספרים שלי דרך הרשתות. זה משהו שהתפתח אצלי בצורה תהליכית, ועד היום אני ממשיך לשכלל ולדייק את הדרך שמתאימה לי ולספרים שלי.\"", "\"לא עבר הרבה זמן מסיום הקורס והתחלתי לקבל לקוחות שביקשו שאצור עבורם סרטונים לרשתות החברתיות. כך גם למדתי טוב יותר איך מותג רוצה שיצלמו ויערכו אותו, אילו מסרים הוא רוצה להעביר, איך לבנות את הפרופיל שלו וכיצד כל אלה משתלבים באסטרטגיה השיווקית שלו.\"", "\"במקביל למדתי גם כיצד לשווק את עצמי כצלם וכעורך. ידעתי מה מבדיל אותי מיתר הצלמים והעורכים בשוק. תמיד כיוונתי למותגים גדולים, לפוליטיקאים ולמוסדות. אני משתמש בציוד המתקדם ביותר, ובו בזמן גם למדתי עיצוב גרפי ובינה מלאכותית כדי להעשיר את הידע והיכולות שלי עוד יותר.\"", "\"היום אני מגיע עם יותר מעשור של ניסיון בתחום. התפקיד הבכיר ביותר שהגעתי אליו היה מנהל פוסט, שתפקידו, בגדול, הוא לנהל עורכים ומעצבים בהתאם ללוחות זמנים ולבריפים, לבדוק את עבודתם ולתת להם הערות והנחיות מתאימות.\"", ["h", "מה הקשר בין כתיבת ספר לבין ניהול חיים דיגיטליים?"], "\"במונחים של היום, זה קשר שחייב להתקיים. כשאני יוצר משהו ולא מכין את הקהל שלי לקראת המוצר הזה, הוא עלול להיות אדיש אליו או אפילו מופתע כשהמוצר יוצא לשוק.\"", "\"נוסיף על כך את העובדה ששוק הספרים הוא שוק סופר תחרותי. אם הסופר לא משתף את הקהל שלו בתהליך הכתיבה או בהפקת הספר, אני מאמין שייקח לקוראים יותר זמן להגיע אליו.\"", "\"אני רואה את זה בדוכנים: אם לא נעשית עבודת הכנה טובה ברשתות החברתיות, כנראה שהמכירות בכנסים יהיו נמוכות יותר. חשוב לאזן בין המרחב הפיזי למרחב הדיגיטלי ולא להישען רק על אחד מהם.\"", "\"ראיתי מה קורה כשאני לא מגיע לכנסים במשך תקופה והקהל לא פוגש אותי פיזית – יש צניחה במכירות. ראיתי בדיוק את אותו הדבר קורה גם כשאני נעלם לתקופה מהרשתות החברתיות.\"", "\"השילוב הזה חייב להתקיים, כי הקהל שלך צמא לתקשורת איתך ולמפגש במרחב המשותף. הוא רוצה להכיר אותך, לשמוע אותך ולהיות חלק מהדרך שלך, ולא רק להגיע לחנות ולקנות את הספר.\"", ["h", "אילו סוגי תכנים צריך להעלות סופר, והאם רק לפרסם את הספר שלי זה מספיק?"], "\"יכול להיות שהסופר כתב ספר מוצלח מאוד, אבל הקהל בכלל לא יודע את זה. גם אם אציב שלט חוצות ענק ואכריז על כך, זה לא בהכרח ישכנע מישהו לקנות אותו. חובת ההוכחה היא עליי כסופר. אני חייב למצוא דרכים לשכנע את הקוראים שלי שאני סופר מוצלח, שאני כותב על נושאים שמעניינים אותם ושבגדול, אני נמצא באותו ראש כמוהם.\"", "\"פגשתי לא פעם אנשים שאמרו לי מראש: \"אני לא אוהב דיסטופיות\", ופסלו כמעט באופן מיידי את הספרים שלי. אבל אחרי שיחה איתי, הם החליטו לקנות את הספר הראשון.\"", "\"למדתי מתחילת הדרך שאני לא רק מוכר את הספר, אלא גם את עצמי, את השם שלי. כרגע השם שלי מופיע על הכריכה בקטן, אבל אני מאמין שיבוא יום והמצב יהיה הפוך: השם שלי יהיה בגדול ושם הספר יהיה בקטן.\"", "\"תבינו, סופר טוב מוציא כמה ספרים לאורך הדרך, ויכול להיות שהם יהיו שונים זה מזה. מה שלא משתנה הוא שם הסופר שמופיע על הכריכה. לכן הסופר חייב לשתף ברשתות החברתיות גם על עצמו, על דעותיו המקצועיות בתחום הספרות, הכתיבה והקריאה, על תהליך הפקת הספר, ובסופו של דבר גם על סקירות והמלצות של קוראים.\"", "\"זה השילוש הקדוש: סופר – קוראים – ספר.\"", "\"אלה שלושה נושאים שחייבים להיות משולבים בעבודה של הסופר ברשתות. איך לחלק ביניהם את התוכן ואיך להציג אותו – זה כבר תלוי בסופר עצמו, אבל לדעתי, מדי חודש חובה להעלות תכנים שקשורים לשלושתם.\"", ["h", "מה היה הפוסט הכי מוצלח שלך?"], "\"אני חושב שהפוסטים הכי מוצלחים הם דווקא אלה שאין בהם אופי מכירתי. כפי שאמרתי, הקהל צמא להכיר את הסופר ואת דעותיו. הוא רוצה להזדהות או להתנגד. הוא רוצה תקשורת.\"", "\"כשאני כותב ביקורת על תחום מסוים בעולם הספרות, או מביע דעה שאני יודע שהיא מאוד אקטואלית על נושא שעולה מתוך הספרים שלי, אני רואה כיצד אני מקבל המון תשומת לב מהקוראים. הם אוהבים להדגיש שהם קראו את הספר שלי או שמעו עליו, ואז להוסיף את דעתם האישית.\"", "\"חשוב לזכור שהמטרה העיקרית של הרשתות היא לא מכירה, אלא ניהול שיח ובניית קהילה. המכירה היא תוצר לוואי שאנחנו, כמוכרים, צריכים לכוון אליו, אבל אסור לתת לקהל את ההרגשה הזו.\"", "\"הקהל שלנו צריך לדעת שאנחנו אנשים מובילי דעה, או בשפה פשוטה, \"משפיענים\", שלא רק כותבים ספר כי היה לנו סיפור טוב בראש, אלא גם כי אנחנו רוצים לשנות, להוסיף ולגוון משהו בתחום הדעת שלנו.\"", "\"אני חושב שהוספתי הרבה לז'אנר הדיסטופיה הישראלית, ואני באמת מאמין שהספרים שלי תרמו להתפתחות שלו. סופר שרוצה לכתוב דיסטופיה ישראלית אקטואלית חייב להכיר את היצירות שכבר נכתבו בתחום, ובכלל זה גם את הספרים שלי. אחרת, הוא עלול לחזור בטעות על רעיונות שכבר נכתבו בעבר מבלי לדעת את זה. בעיניי, זה חטא חמור מאוד לכל סופר, והקוראים יידעו לזהות את זה ויצביעו ברגליים.\"", "\"דרך מצוינת להישאר מעודכנים היא באמצעות הפוסטים האלה. לכן אני חושב שהפוסטים המוצלחים ביותר הם דווקא אלה שנוגעים לנושאים הבוערים שהספר מעלה.\"", "\"דוגמה לכך אפשר למצוא בספר החדש שלי, \"ליל הסער\", שעוסק בין היתר בקהילה הא-מינית. הצבת דמות כזו, שמדברת על בעיות קיימות בקהילה, היא לדעתי אבן דרך בספרות הפנטזיה הישראלית, אחרי שנים של מחיקה. דווקא הפוסטים שעוסקים בנושאים האלה קיבלו הרבה חשיפה לאחרונה.\"", ["h", "האם קרה שהורדת פוסט אחרי שהוא עלה, ולמה?"], "\"לא קרה לי שהסרתי פוסט, אבל כן קרה שערכתי פוסט מחדש כי הרגשתי שאולי יש משהו שהתעלמתי ממנו, או כי קיבלתי עצות לשיפור מהקהל.\"", "\"אני לא אדם שתופס מעצמו \"יודע הכול\". גם אני, כאיש שיווק שמתעסק בזה למחייתו, עושה טעויות. זה לא מדע מדויק, אין כאן מתכון בטוח ואין ספר הדרכה. יש דברים שלמדתי מהשטח, ושמתאימים יותר לדרך העבודה שלי.\"", "\"לדוגמה, כתבתי פעם פוסט באחת הקבוצות והוא היה מאוד ארוך. בגלל שהעליתי אותו מהטלפון, לא שמתי לב שיש רווחים גדולים בין הפסקאות, ושחלקים מסוימים מופיעים בגודל של כותרת. היו כמה אנשים שחשבו שהשתמשתי בכלי בינה מלאכותית כדי לכתוב את הפוסט.\"", "\"לא הייתי במקום של להוכיח את עצמי, אלא הקשבתי להערות שלהם ותיקנתי את הפוסט כדי שיהיה להם נוח יותר לקרוא אותו.\"", "\"יש לי סגנון כתיבה מיוחד, עם אופי אישי לצד אקדמי (אולי אפשר לראות את זה גם כאן), דבר שלפעמים מעורר אצל אנשים חשד ביקורתי. אני גם חושב שזה חשד טוב וחשוב, אבל לצד זה, תמיד נכון לא להניח הנחות שווא.\"", "\"אחרי הכול, אני מודה שכן קצת נפגעתי כשמישהו לא האמין לי שכתבתי משהו בעצמי. אני תמיד קשוב לקוראים ולקהל, ויודע שהם חלק בלתי נפרד מהתהליך שלי כיוצר וככותב.\"", ["h", "איזה טיפ אתה יכול לתת לסופרת שמחפשת את ה\"מעבר לספר\" שלה?"], "\"היום שוק הספרים נמצא באינפלציה של כותרים, וכדי להתבלט צריך לחקור, והרבה. כדאי לקרוא ספרים שיצאו בז'אנר שבו אתם כותבים, ללמוד שיווק, ואם לא יודעים איך לעשות את זה לבד, לפנות לאנשי מקצוע (כמוני) שיכולים לכוון ולעזור בתהליך, במיוחד בכל מה שקשור לצילום ולעריכה לרשתות החברתיות, דבר שהוא מאוד הכרחי היום.\"", "\"כדאי לשאול שאלות בקבוצות ייעודיות בפייסבוק ובאינסטגרם, ולהיות מעורבים בחיי הקהילה, למשל באמצעות הגעה לכנסים ולמפגשים.\"", "\"אני נכנסתי לשוק בלי הידע הזה, בתקופה שבה הכול הרגיש טרי וחדש. היום שוק הספרים העצמאיים נראה אחרת לגמרי מכפי שנראה לפני הקורונה.\"", "\"הסופר כבר לא יכול להיות רק סופר. הוא חייב להיות יותר מזה, כי הקהל מסתכל עליו ככזה. הוא לא רק מי שכתב משהו מעניין, אלא גם דמות ששווה להכיר.\"", "\"בעיניי, זה בדיוק ה\"מעבר לספר\": לבנות לעצמך זהות כיוצר, להביא את הידע, הדעות והניסיון שלך אל השיח, להיות חלק מהקהילה וליצור קשר אמיתי עם הקוראים. הספר הוא נקודת ההתחלה, אבל מערכת היחסים עם הקוראים לא צריכה להסתיים ברגע שהם סוגרים אותו. להפך, שם היא יכולה להתחיל.\"", ["h", "בין הדברים שלמדתי - פרט לכמה עובדות חדשות על הביוגרפיה של דניאל, שלא ידעתי-"], "זה כמה חשוב הקשר בין הסופר לקהילה שלו.", "יצא לי לקבל טעימה מזה בכמה ירידים, כשאנשים שניגשו לדוכן אמרו לי:", "\"היי, אני מכיר.ה אותך!\""] },
 { id: "story555", cat: "aurot", title: "איך מצאתי עולם אחר", pub: "סיפור555 · שרשרת \"סיפור\" · אפריל 2026", by: "אנה ערו", byLabel: "ראיינה", yt: "YvZI2ogBP-4", pages: [],
  sum: ["ראיון וידאו בערוץ הפודקאסטים הקהילתי \"סיפור555\", בשרשרת \"סיפור\", שבה כותבים מספרים את הסיפור האישי שלהם. את הראיון ערכה הסופרת אנה ערו, והוא שודר ב־26 באפריל 2026.",
   "בראיון, שאורכו כחצי שעה, אני מספר איך מצאתי את \"עולם אחר\": הדרך לכתיבת סדרת ספרי הפנטזיה והמדע הבדיוני לנוער ולמבוגרים, לצד העבודה שלי כצלם, כעורך וידאו וכמרצה."], thanks: "תודה לאנה ערו ולצוות סיפור555." },
 { id: "behind", cat: "aurot", title: "מאחורי הדפים: דניאל רימון", pub: "פינת \"מאחורי הדפים\" · אורות הצפון", byLine: "אורות הצפון", gallery: [["img/press_behind.jpg", "כרטיס הפינה מאחורי הדפים: דניאל רימון וספרי הסדרה, עם המשפט: אני לא רק כותב סיפור, אלא קודם מביים אותו בראש שלי"]], link: "https://www.facebook.com/share/v/1Ewszvp6GQ/", linkN: "לסרטון ולפוסט בפייסבוק", pages: [],
  about: "הראיון הראשון בפינה \"מאחורי הדפים\" של קבוצת \"אורות הצפון\": מה הביא אותי לכתיבה, מה גיליתי על עצמי דרך הכתיבה, איזה סופר השאיר בי חותם, ואיך הצילום ועריכת הווידאו מביאים השראה לכתיבה.",
  lead: "\"אני לא רק כותב סיפור, אלא קודם מביים אותו בראש שלי\"",
  body: ["אנחנו מכירים את הספרים שלהם, אבל מה מביא להם השראה? מה מעסיק אותם כשהם לא כותבים, מה התגלה להם רק עקב הכתיבה? ומי השאיר בהם חותם?", "פינה חדשה לסופרינו עולה אצלנו היום: \"מאחורי הדפים\"", "האורח הראשון שלנו דניאל רימון, ממייסדי קבוצתנו \"אורות הצפון\", בן 35, סופר סדרת \"עולם אחר\" (טקס האש, החול זוכר, העיר ביער עצי המלח, ליל הסער) גר בגרמניה, צלם ועורך וידאו לסושיאל ושיווק, מרצה על תרבות הקולנוע, ספרות ומדיה. יזם של פודקאסט \"המפץ הקטן\" ועוד פרוייקטים באורות הצפון.", ["h", "מה הרגע המכונן שהביא אותך לכתיבה?"], "בגיל 14 או 15 הסיפורים הראשונים שלי עסקו בעיקר בעולמות פנטזיה, והושפעו מאוד מהספרים של התקופה: הארי פוטר, נרניה, שר הטבעות. נשאבתי לתוך העולמות האלה בלי דרך חזרה. אבל הדרך שלי מכתיבת סיפורים לכתיבת ספרים הייתה קצת אחרת.", "הפקתי סרט קצר \"אסור לשחק באוכל\", שהוקרן לראשונה בשנת 2016, זכה בפרסים, נדד בפסטיבלים ברחבי העולם וזכה להיחשף לקהל רחב.", "היו בסרט תמות ורעיונות שמאוד רציתי להמשיך לחקור. במיוחד התחברתי לדמויות הרעות שלא ידעתי אם אני כועס עליהן, אוהב אותן או מפחד מהן.", "אחרי השירות הצבאי, התעסקתי הרבה בשאלה עד כמה העולם השתנה. הרגשתי כאילו נעלמתי לשלוש שנים וחזרתי למציאות אחרת לגמרי. העולם כולו התקדם בקצב מסחרר. כולם המשיכו הלאה, השתנו והתקדמו, ורק אני נשארתי קצת מאחור.", "מתוך התחושה הזאת נולדה אחת השאלות שהפכו לבסיס של הסדרה:", "מה אם העולם המוכר מעולם לא היה כפי שחשבתי?", "סדרת \"עולם אחר\" היא סדרת דיסטופיה המשלבת מדע בדיוני ופנטזיה, ומגוללת את סיפורה של מדינת ישראל בעולם מקביל, שבו המציאות התפתחה לכיוונים אחרים.", "לאורך הסדרה מלווה אותנו קונלי, חניך בקיבוץ עין נחלים, היוצא למסע בתוך מציאות של מלחמת אזרחים עקובה מדם, שבמרכזה מאבק על דמותה ועל זהותה של המדינה החדשה. ככל שהוא נחשף למאבקים הפוליטיים, האידיאולוגיים והחברתיים שמטלטלים את המדינה, הוא נאלץ להתמודד גם עם שאלות על זהותו האישית, על מקומו בעולם ועל הדברים שבהם הוא באמת מאמין.", "לצדם של שלל דמויות נוספות, הניצבות משני צדי המתרס, קונלי מוצא את עצמו בלב מאבק גדול ממנו. זהו סיפור על זהות, שייכות, בחירה ומחיר המאבק על העתיד – של מדינה ושל אדם.", ["h", "מה גילית על עצמך דרך הכתיבה שלא ידעת קודם?"], "התגלית המשמעותית ביותר הייתה ההבנה שאני אדם אקטיביסטי. דרך הכתיבה הבנתי שאני לא מסתפק בלספר סיפור ולבדר את הקוראים. אני רוצה לעורר בהם משהו. אני רוצה שהם יחשבו, יתווכחו, יטילו ספק ואולי אפילו יקומו מהכיסא ויעשו משהו עם מה שקראו.", "הכתיבה שלי היא במידה מסוימת קריאה לפעולה: אל תחכו שמישהו אחר ישנה את העולם בשבילכם. תפעלו, תיזמו, תיצרו ותנסו להפוך את המציאות למקום טוב יותר.", ["h", "מי הסופר שהשאיר בך חותם באופן שבו אתה מתבונן בעולם?"], "פיליפ פולמן, מחבר סדרת הספרים \"חומריו האפלים\", שמציע פרשנות אחרת לסיפור אדם וחווה, לנחש ולרעיון החטא הקדמון. והאהבה, הסקרנות והבחירה החופשית הופכות לדברים שמאפשרים לאנושות להתפתח ולהיות מי שהיא.", "למשל, גברת קולטר, דמות שמצליחה להיות כריזמטית, מאיימת, מתוחכמת, אכזרית ואפילו מעוררת הזדהות ברגעים מסוימים. אתה אף פעם לא באמת יודע מה היא מתכננת, ובכל זאת אתה לא מצליח להוריד ממנה את העיניים.", "פולמן השפיע עליי לא רק כסופר, אלא גם באופן שבו אני מסתכל על סיפורים.", "הוא לימד אותי שפנטזיה לא חייבת לברוח מהמציאות. להפך, לפעמים דווקא באמצעות עולם מומצא אפשר לדבר על המציאות בצורה הרבה יותר חדה, נוקבת ואמיצה.", ["h", "שאלה אישית - האם יש לך תחביבים נוספים או עבודה שמביאים השראה לכתיבה?"], "בנוסף להיותי סופר, אני גם צלם ועורך וידאו.", "החזקתי מצלמת וידאו לראשונה כשהייתי בן עשר. תזכרו שבשנת 2000 לא היו טלפונים חכמים, וילד שמסתובב עם מצלמת וידאו שעלתה כ-3,000 שקלים היה מחזה די נדיר.", "בהמשך למדתי קולנוע, ביימתי סרטים, צילמתי וערכתי פרויקטים שונים, זה המקצוע שמלווה אותי עד היום: עריכת וידאו לסושיאל ושיווק.", "מעבר לעולם המסכים, אני משחק כדורסל, שוחה בבריכה ויוצא להליכות בטבע.", "גם בכתיבה אני חושב על סצנות בצורה ויזואלית, אני לא רק כותב סיפור, אלא ממש מביים אותו בראש שלי.", "כשאני יושב בבית קפה, אני מתבונן באנשים שמסביבי, מקשיב לשיחות, בוחן את המקום ומדמיין סיפורים.", "אולי אחד האנשים שיושבים כאן הוא דמות בספר הבא שלי, אולי המבנה ממול יהפוך יום אחד לטירה בעולם פנטזיה.", "סופר לא באמת מפסיק לכתוב. הוא אוסף סיפורים, רעיונות, דמויות ורגעים קטנים מהעולם שסביבו, עד שיום אחד כל אלה מתחברים למשהו חדש.", "תודה! השארת לנו הרבה מחשבות, דניאל.", "מה מסקרן אתכם בראיון? ומה מעורר בכם השראה?"] },
 { id: "quest5", cat: "aurot", title: "השאלון הפנטסטי: דניאל רימון", pub: "פינת השאלון הפנטסטי · אורות הצפון", byLine: "אורות הצפון", link: "https://www.facebook.com/share/p/1E4m9oVQm4/", linkN: "לפוסט המקורי בפייסבוק", pages: [],
  about: "חמש שאלות על העולם, על בני האדם ועל הדמויות, בפינת השאלון הפנטסטי של קבוצת \"אורות הצפון\": מה הכי אנושי בעולם שיצרתי, איזו חולשה אנושית מעניינת אותי, מה מפחיד אותי בבני אדם, מה רציתי לחקור דרך הפנטזיה, ואיזו דמות הייתי מזמין לקפה.",
  lead: "חמש שאלות לסופר דניאל רימון",
  body: ["אנחנו בפינת השאלון הפנטסטי, והיום נכיר את הסופר דניאל רימון ואת תפיסת עולמו.", ["h", "1. מה הכי אנושי בעולם שיצרת?"], "הדבר הכי אנושי בעולם שיצרתי הוא תחושת התקווה שמובילה את הדמויות המרכזיות בדרך לשינוי העולם.", ["h", "2. איזו חולשה אנושית מעניינת אותך בספר?"], "בספר החדש אני חוקר את השאלה האנושית – אהבה או מלחמה, שבמהלכה הדמויות לומדות מה מבין השניים הוא חולשה ומה חוזק.", ["h", "3. מה מפחיד אותך בבני אדם – והתגנב לספר?"], "יש לבני אדם יצר הרע: החזק אוכל והחלש רעב. במיוחד כשמגיעים למצבי קיצון, יצר ההישרדות משתלט וכל תחושה אמפתית נעלמת.", ["h", "4. מה רצית לחקור דרך הפנטזיה?"], "רציתי לתת ביטוי מוקצן למצב שבו אנחנו חיים, ולמתוח ביקורת דרך אלמנטים פנטסטיים כדי לומר משהו אמיתי עלינו כחברה.", ["h", "5. איזו דמות בספר שלך היית מזמין לקפה או לטיול – ולמה?"], "הייתי מזמין את חיים רודניק לקפה. נדמה שהוא לא סומך על אף אחד חוץ מבת זוגו, ליסה חמד, והוא מחפש מישהו שיראה אותו מעבר לנכות שלו. הוא מתאמץ להוכיח את עצמו ונותן יותר מדי משקל למה שאנשים סביבו חושבים. אני חושב שהדברים שהוא הכי רוצה בעולם הם אהבה וחברות, וזה נחסך ממנו בחייו.", "תודה דניאל!", "בואו לפגוש את דניאל ואת הסופרים שלנו בשבוע הספר, במתחם שרונה בתל אביב, בדוכן \"אורות הצפון\"."] },
 { id: "rv_nadav", cat: "reviews", title: "טקס האש – הסקירה של נדב גולדהגן", pub: "פייסבוק · סקירה של קורא", byLine: "מאת: נדב גולדהגן", pages: [],
  about: "סקירה מלאה של \"טקס האש\", הספר הראשון בסדרה, שכתב נדב גולדהגן מקבוצת \"אורות הצפון\": על מה מסופר, מה חשב על הספר, מה אהב ומה פחות, ולמה לדעתו זה אחד הספרים הטובים שקרא בשנים האחרונות.",
  lead: "ספר ראשון בסדרת \"עולם אחר\" (פנטזיית מד\"ב דיסטופית)",
  body: ["גילוי נאות: את דניאל רימון הכרתי בעת הקמת \"אורות הצפון\" – ספרות מקור ספקולטיבית, וכיום אנו מנסים להביא יחד את תחום הספרות הספקולטיבית גם אלינו, לצפון, קרוב לבית.", ["h", "על מה מסופר"], "במדינת ישראל אחרת, נטולת משאבים ומצומצמת, ספק עתידנית, ספק ביקום אחר, מה שאנחנו מכירים אינו קיים עוד. המשטר הדמוקרטי קרס מזמן, וכיום יש בה משטר מונרכי/דיקטטורי המנוהל על ידי משפחות רבות עוצמה אשר ביצעו את ההפיכה. בעולם זה ישנן חמש ערים מרכזיות ועשרות קיבוצים, שבהם גדלים נערים ונערות שעתידים להצטרף לצי\"ח – \"צבא ישראלי חזק\" – הנלחם ללא הרף במורדים, שרידי המשטר הדמוקרטי הישן. בשבוע האחרון שלפני טקס האש, המציין את סיום לימודיו של חניך אחד, מתרחשת שרשרת אירועים ההופכת את תפיסת עולמו ואת כל מה שלמד בקיבוץ באשר למדינה ולאויביה.", ["h", "מה חשבתי על הספר"], "אני חייב לציין שהייתי מאוד סקפטי בהתחלה. דיסטופיה פחות מדברת אליי, והצגה של מדינת ישראל במציאות שבה אין דמוקרטיה אלא סוג של שלטון דיקטטורי יחיד עושה לי הרגשה לא טובה. עם זאת, ככל שהספר התקדם, הצורה שבה הוא נבנה מציגה שילוב מיוחד של סיפור עשוי היטב, עולם ייחודי ביותר, ירידה לפרטים ובנייה לוגית שאפשר לקבל, להבין ולהזדהות איתה.", ["h", "מה אהבתי"], "הסיפור בנוי בצורה מעולה ומסופר בצורה שמחברת אותך לעולם. אני חושב שדניאל מצליח להשיג פה איזון מיוחד ונכון בין סיפורו של הגיבור לבין הנגשת המציאות הזאת שנקראת \"ישראל החדשה\".", "הטוויסט בעלילה, ההפתעה המרכזית, מייצר הלם מוחלט. דניאל זורק פה רמזים לקראת מה שהולך לקרות, ובכל זאת, כשזה קרה קיבלתי \"אגרוף חזק בבטן\". קשה להפתיע אותי, וזה ראוי להערכה.", "האידיאולוגיות בסיפור נבנות בהדרגה תוך כדי הקריאה ומייצרות הבנה ברורה של שתי התפיסות: ישראל המונרכית/דיקטטורית והחזקה, הדוגלת באומץ, כוח וביטחון, לעומת ישראל המורדת, שאנחנו מכירים, הדוגלת בדמוקרטיה, שוויון ותקווה.", ["h", "מה פחות אהבתי"], "בסופו של דבר הטוויסט בעלילה הוא קשה, קשה מאוד לעיכול. אני לא חושב שכל אחד יכול לעמוד בזה; מדובר בטריגר רציני שלוקח את הספר לגילאי 18 ומעלה (לדעתי). אבל זוהי נקודת המפנה של הרעיון כולו, ואני לא חושב שדניאל היה יכול לחמוק מכך.", ["h", "לסיכום"], "ללא ספק אחד הספרים הטובים ביותר שקראתי בשנים האחרונות. אני שמח מאוד שיש כבר ספר שני, שאותו כבר התחלתי לקרוא (\"החול זוכר\"), וספר שלישי (\"העיר ביער עצי המלח\") שכבר יצאו לאור, ואם אני לא טועה, מתוכננים שלושה נוספים. רק תהיו מוכנים לטוויסט קשה בעלילה, שלא תגידו שלא הזהרתי."] },
 { id: "rv_reader1", cat: "reviews", title: "טקס האש – הסקירה של נטלי קטן", pub: "פייסבוק · סקירה של קוראת", byLine: "מאת: נטלי קטן", pages: [],
  about: "סקירה קצרה של נטלי קטן, שזו הייתה הפעם הראשונה שלה עם ספר מדע בדיוני ופנטזיה, וגילתה שהוא ממש מעניין.",
  lead: "\"חשבתי שאני לא ממש אתחבר, והתבדיתי\"",
  body: ["גילוי נאות: זו הפעם הראשונה שאני קוראת ספר מז'אנר המדע הבדיוני והפנטזיה. חשבתי שאני לא ממש אתחבר, והתבדיתי – מסתבר שהוא ממש מעניין.", "\"טקס האש\" הוא הספר הראשון בסדרת \"עולם אחר\", סדרה של ארבעה ספרים.", "קונלי הוא ילד שגדל בקיבוץ, בעל לב זהב ושטותניק לא קטן. בקיבוץ נהוג שכל חניך שמגיע לגיל 18 עובר מבחן חניכה לקראת עזיבת הקיבוץ והגיוס לצבא.", "באחד הימים המורדים תוקפים את הקיבוץ, ואין מי שיכול לעזור לאנשי הקיבוץ לעצור אותם. מה קורה לקונלי ולתושבי הקיבוץ לאחר המתקפה – תוכלו לגלות בזמן הקריאה.", "חייבת לציין שהכריכה מהממת ומושכת את העין.", "מחכה בקוצר רוח לקרוא את המשך הסדרה."] },
 { id: "rv_humanlib", cat: "reviews", title: "טקס האש – הסקירה של humanlibrary.il", pub: "אינסטגרם · @humanlibrary.il", byLine: "מאת: humanlibrary.il", cover: "img/press_humanlib.jpg", coverAlt: "צילום של humanlibrary.il: הספרים טקס האש והחול זוכר, סימנייה וקלפי הסמלים", link: "https://www.instagram.com/humanlibrary.il/", linkN: "לעמוד של humanlibrary.il", pages: [],
  about: "סקירה מלאה של \"טקס האש\" מאת humanlibrary.il: על העלילה, על הכתיבה ועל הדמויות, עם אזהרות תוכן והמלצה למי הספר מתאים ולמי פחות.",
  lead: "\"הוא התחיל בצורה מסוימת והמשיך בצורה אחרת לגמרי\"",
  body: ["מספר עמודים: 296. ז'אנר: דיסטופיה, מדע בדיוני.", "טריגרים: אלימות, דם, הומופוביה (לא ברוב הספר), ויש עוד טריגר שהוא ספוילר – מי שרוצה, שישאל בפרטי.", "יש לי הרבה מחשבות על הספר הזה, בעיקר כי הוא התחיל בצורה מסוימת והמשיך בצורה אחרת לגמרי.", ["h", "העלילה"], "קונלי, בן קיבוץ בישראל החדשה, כבר בן 18. בקיבוץ מחנכים את החניכים ומכינים אותם לגיוס לצי\"ח – הצבא החדש. הספר מתחיל שבוע לפני טקס האש של קונלי, הטקס שאם יעבור אותו, הוא יוכל לצאת מהקיבוץ ולהתגייס.", "לאחר תקיפה של המורדים על הקיבוץ, יחידה צבאית נשארת להגן על הקיבוץ, וקונלי נחשף בפעם הראשונה גם לצבא וגם למורדים, שנחשבים בוגדים במדינה.", "מי שמכיר את הז'אנר מבין שזה מתחיל די רגיל: מדינה חדשה בעתיד, עתיד שונה ממה שאנחנו מכירים, ונער שחי שם. כמו בכל ספר דיסטופיה, יש סודות ויש דברים שמסתירים. קונלי מגלה שהקיבוץ מסתיר משהו והוא לא יודע מה, והוא מתחבט כל הספר בשאלה אם המורדים באמת רעים כמו שאומרים, ובו בזמן מתכונן לטקס האש שלו.", ["h", "הכתיבה"], "הכתיבה די טובה. הדבר היחיד שקצת הפריע לי הוא שלפעמים הרגשתי שדוחפים מילים גבוהות שלא מתאימות לאווירה, אבל די מהר נכנסתי לעלילה, ולכן זה לא היה כזה קריטי.", "אף שזה ספר דיסטופיה, אני לא יודעת עד כמה אני ממליצה עליו לנוער צעיר, כי באיזשהו שלב יש תכנים די קשים של אלימות ומוות – מרגע גילוי הפלוט טוויסט, שאני חייבת לומר שהייתי בשוק ממנו.", ["h", "הדמויות"], "קונלי, הדמות הראשית, באמת מעניין, ובאופן מפתיע הוא לא בלתי נסבל כמו שהרבה פעמים יש לז'אנר להציע. ג'ונה, החבר הכי טוב של קונלי, הוא לדעתי הדמות הכי מעניינת בספר: דמות כל כך מורכבת, שלא הולכת באופן עיוור אחרי קונלי, ויש לו בעיות וסודות משלו.", "בנוסף, יש בספר הזה את סצנת היציאה מהארון הכי מעניינת שיצא לי לקרוא. לא ראיתי אותה מגיעה, אבל יש בה כל כך הרבה היגיון (לא של קונלי, ולא אספר של מי – יש הרבה דמויות).", ["h", "לסיכום"], "למי מתאים הספר? לאוהבי מד\"ב, פנטזיה ודיסטופיה.", "למי לא? לנוער צעיר ולחדשים בז'אנר."] },
 { id: "rv_sigalit", cat: "reviews", title: "טקס האש – הסקירה של סיגלית בן ישראל", pub: "פייסבוק · סקירה בקבוצת קוראים", byLine: "מאת: סיגלית בן ישראל", link: "https://www.facebook.com/share/p/19zUGTmCCD/", linkN: "לפוסט המקורי בפייסבוק", pages: [],
  about: "סקירה מלאה של \"טקס האש\" מאת סיגלית בן ישראל: על החיים בקיבוץ שבו חיים רק בנים, על העולם שמעבר לגבולותיו, ועל מה שאהבה בספר – המקומות המוכרים, השמות, הקצב המהיר והעריכה הטובה.",
  lead: "\"משמח אותי לקרוא מד\"ב ישראלי\"",
  body: ["ספר ראשון מסדרת \"עולם אחר\" · מד\"ב, מקור · 2022", "גילוי נאות: הספר התקבל לקריאה וסקירה.", "הספר מוגדר כמד\"ב, כי מתקיימת בו מציאות חלופית, והוא מיועד לנוער בוגר. לדעתי, לא רק – גם למבוגרים.", "החיים בספר מתנהלים בקיבוץ. לכאורה, קיבוץ כמו שאנחנו מכירים: יש חלוקת עבודה, התפקידים מתחלפים כל זמן מה, ועל פניו יש סוג של שוויון. הנוף, הטבע, החקלאות, הלינה המשותפת וכו'. אלא שבקיבוץ הזה חיים, עובדים ומתחנכים רק ילדים ונערים – בנים בלבד. המבוגרים היחידים הם המורים, וגם הם גברים. חלקם נשואים, אבל המשפחות שלהם חיות במקום אחר.", "הכול מוביל אותנו לטקס האש, שמתקיים כאשר הנערים מגיעים לגיל 18. אחרי שהם עוברים את הטקס, הם מתגייסים לצבא – צי\"ח, צבא ישראל חזקה – אבל בין לבין מובטח להם איחוד. איחוד עם נשים, שאותן, או את דמותן, לא ראו מעולם.", "בעולם שבסיפור אין בעלי חיים, כי בני האדם לא השכילו לשמור ולשמר אותם. עצוב.", "קונלי הוא הגיבור והדמות המובילה בספר. הוא ואנחנו מגלים יחד שמעבר לגבולות הקיבוץ מתנהל עולם אחר לגמרי. יש ערים ספורות, ויש גם קיבוצים אחרים שמתנהלים באותה צורה. יש שלטון מושחת עם מקורבים מושחתים. נכון שיש צבא, אבל האינטרסים שונים לגמרי מהמצופה.", "הסיפור מתנהל זמן מה על מי מנוחות, מהול בהתרגשות לקראת טקס האש של הבוגרים, ואז... אז שלחתי הודעה לסופר, כי לא הצלחתי להתאפק עד שאסיים לקרוא ואעלה סקירה.", "כל תיאור נוסף של הסיפור עלול להיות ספוילר. מהנקודה הזו, הכול כל כך מורכב ורגיש, ומחביא בתוכו אמיתות שלא צריך דמיון כדי להשוות אותן למציאות שלנו, זו האמיתית.", ["h", "מה אהבתי"], "אהבתי הרבה דברים בספר הזה. קודם כול, הוא מתרחש כאן, קרוב, וקל לדמיין את המקומות המוזכרים בו.", "השמות – אהבתי מאוד את השמות של המקומות ושל הדמויות. חוץ מקונלי, כל השמות ישראליים, יהודיים.", "הסיפור מתקדם בקצב מהיר, מותח ומסקרן. משמח אותי לקרוא מד\"ב ישראלי. מציאות חלופית היא תת־ז'אנר שאני מאוד אוהבת באופן כללי. אין בספר הזה שום חלק מיותר, ונראה שבוצעה בו עריכה טובה.", ["h", "לסיכום"], "הספר הראשון סוגר רק חלק מהקצוות, ולדעתי לא עומד בפני עצמו. אני כבר רכשתי את החלק השני ואגיע אליו בקרוב, ולהבנתי, גם החלק השלישי עומד לצאת בקרוב.", "אילולא הפעילות בקבוצה, כנראה לא הייתי מגיעה אל הספר הזה. הוא חמק מעיניי עד עתה."] },
 { id: "rv_hospi", cat: "reviews", title: "טקס האש – הסקירה של hospi.books", pub: "אינסטגרם · @hospi.books", byLine: "מאת: hospi.books", cover: "img/press_hospi.jpg", coverAlt: "צילום של hospi.books: הספר טקס האש מוחזק ביד ברחוב", link: "https://www.facebook.com/share/p/1A8CD2yxHD/", linkN: "לפוסט המקורי בפייסבוק", links: [["לעמוד של hospi.books באינסטגרם", "https://www.instagram.com/hospi.books/", ""]], linksH: "קישורים", pages: [],
  about: "סקירה של \"טקס האש\" בעמוד האינסטגרם hospi.books, עם דירוג של 4 כוכבים: על בניית העולם המקורית, על המוטיבים הישראליים שעוותו לטובת המשטר, על ההסתגלות לסגנון הכתיבה, ועל הפלוט טוויסט שבסוף.",
  lead: "\"מקורי, חכם, מעניין וכיפי\"",
  body: ["כוכבים: ⭐⭐⭐⭐ (4 מתוך 5)", ["h", "תקציר"], "בעולם עתידני שבו מדינת ישראל מקדשת כוח ונאמנות, חניך קיבוץ בשם קונלי מתכונן לטקס האש – מבחן מעבר מחניך בקיבוץ לחייל בצבא. כל חייו הוא חונך להאמין בצדקת המדינה, בחוקיה ובדת היהודית החדשה, ולראות במורדים אויבים של המדינה. אבל שבוע לפני הטקס שלו, עולמו מתערער כשמורדת מצילה את חייו, והוא מגלה שהאמת שונה לחלוטין ממה שידע. האם קונלי ימשיך להיות נאמן למדינה, או שיבגוד בכל מה שהכיר ויצטרף למורדים?", ["h", "מה דעתי על הספר?"], "לקח לי יותר מדי זמן להחליט כמה כוכבים אני נותנת לספר.", "מצד אחד, אהבתי איך דניאל בנה את העולם הפוסט־אפוקליפטי. רואים בבירור כמה מחשבה הושקעה בבניית העולם וביצירתו לפרטי פרטים. למשל, בישראל החדשה תל אביב קיימת, אבל נוספו לה תל־חורף בצפון, תל־קיץ בדרום, תל־סתיו במזרח ותל־משווה. זה כל כך מקורי!", "אהבתי במיוחד איך הסופר לקח מוטיבים חוזרים במדינה ועיוות אותם לטובת המשטר הקיים בה. זה גרם לי לעצור ולבחון את המוטיבים שמרכיבים את המדינה שלנו, ולשאול את עצמי מה המשמעות שלהם.", "מצד שני, לקח לי הרבה זמן להתמסר לספר. בהתחלה היה לי קשה להתחבר לסגנון הכתיבה, והציורים שבצדדים ובאמצע הסיפור הוציאו אותי מתהליך הדמיון שאני רגילה אליו. אני חושבת שהחוויה שלי נבעה בעיקר מכך שלא הייתי רגילה לסגנון הכתיבה שלו, וברגע שהתרגלתי – נהניתי הרבה יותר מהספר.", "מה שכן, לא הצלחתי להתרגל לקונלי. אני עדיין רוצה לנער אותו ולצרוח עליו מרוב תסכול.", "מה שגרם לי לתת את הציון הוא הפלוט טוויסט שבסוף: הוא היה בנוי בצורה כל כך טובה! היו מספיק רמזים מטרימים, אבל הם לא היו בולטים או ישירים, כך שחשדתי, אבל לא הייתי בטוחה. הרגע הזה היה מפתיע, חכם ומספק מאוד – בדיוק כמו שפלוט טוויסט טוב צריך להיות.", ["h", "לסיכום"], "אני ממליצה על הספר לכל מי שאוהב את הז'אנר: הוא מקורי, חכם, מעניין וכיפי. שווה לתת לו הזדמנות."] },
 { id: "rv_neri", cat: "reviews", title: "טקס האש – הסקירה של נרי סדן", pub: "אינסטגרם · @its.my.library", byLine: "מאת: נרי סדן", link: "https://www.instagram.com/its.my.library/", linkN: "לעמוד של its.my.library באינסטגרם", pages: [],
  about: "סקירה של \"טקס האש\" מאת נרי סדן (its.my.library): על קונלי, שלא מוכן לקבל את החיים שמכתיבים לו, ועל ספר שלדבריה מספיק לקרוא פעם אחת כדי לזכור אותו לכל החיים.",
  lead: "\"מסוג הספרים שמספיק לקרוא פעם אחת בשביל לזכור אותם לכל החיים\"",
  body: ["סקירה מאת נרי סדן (its.my.library) לספר הראשון בסדרה, \"טקס האש\".", ["h", "תקציר"], "קונלי יסיים בקרוב את תקופתו בקיבוץ עין־נחלים ועתיד לעבור את טקס האש המסורתי, שלאחריו יהפוך לחייל מובחר ויגן על הארץ מפולשים – אבל האם זה באמת מה שהוא רוצה? בקיבוץ אין מקום לרצונות או למחשבות; הוא חייב לעשות את זה. אז איך ייתכן שמשהו בכל זאת מרגיש לו חשוד?", "הספר מספר על קונלי ועל חייו בקיבוץ במדינת ישראל החדשה, המאמינה בחוזק ובכוח, שבה אין מקום לשאלות, לרגשות או לבחירות. קונלי העקשן מלא בשאלות. הוא לא מוכן לקבל את החיים שמכתיבים לו, מבין שהבחירות מעצבות את האדם, ויוצא למסע עצמי מסוכן. הוא דורש להבין מי הוא באמת, מה הרצונות שלו ומה הרגשות שלו.", ["h", "מה חשבתי"], "הספר הותיר אותי ללא מילים. זה מסוג הספרים שמספיק לקרוא פעם אחת כדי לזכור אותם לכל החיים. לא יכולתי להניח אותו: העלילה מרתקת, חזקה וקשה, דווקא משום שהיא מתרחשת בארץ, סמוך למקומות מוכרים.", "היא נגעה בי והשאירה בי חותם עמוק. העלילה חושפת בפנינו תגליות מעניינות ומעלה תהיות ומחשבות על העולם.", "ספרי דיסטופיה נתונים לפרשנות אישית, ובין השורות מסתתרים מסרים. הספר סוחף ומותח, ומלא באירועים ביקורתיים. כפי שאמרתי בעבר, בכל דיסטופיה יש שמץ של אמת, מעבר לפנטזיה ולדמויות. כל אחד יכול לקחת את המסרים למקומות הנכונים ולפרש אותם כרצונו.", ["h", "למי מתאים"], "לדעתי הספר מתאים לגיל 17 ומעלה. טריגרים: קרבות, מוות, פציעות, אלימות."] },
 { id: "rv_hanit", cat: "reviews", title: "טקס האש – הסקירה של חנית נוראני", pub: "פייסבוק · סקירה בקבוצת קוראים", byLine: "מאת: חנית נוראני", link: "https://www.facebook.com/share/p/1E3dfRiGLE/", linkN: "לפוסט המקורי בפייסבוק", pages: [],
  about: "סקירה של \"טקס האש\" מאת חנית נוראני: ספר מרתק שנותן תקווה, על חיפוש האמת, חברות, נאמנות ובחירה.",
  lead: "\"ספר מרתק, נותן תקווה, קצב האירועים מהיר ומושך לקרוא\"",
  body: ["ספר לנוער, דיסטופי משהו, על מדינת ישראל והעולם אחרי מלחמת חורבן. קצת קשה לקרוא כשמדובר בארץ ישראל בתקופה שכזו, אבל! ספר מרתק, נותן תקווה, קצב האירועים מהיר ומושך לקרוא. הסופר שותל במומחיות רמזים על דברים שלא מובנים ולא ידועים לגיבור הראשי ולקורא, וזה מייצר סקרנות רבה (ורצון לקרוא מהר יותר 😉).", "הספר מספר את סיפורו של קונלי, שחי בקיבוץ בישראל שלאחר מלחמת עולם וחורבן. בארץ שולטת מונרכיה בשלטון כוח. מחוץ לקיבוץ משתוללים המורדים, שרוצים להחזיר את הדמוקרטיה, ואיתה את הכאוס, למדינה. קונלי וחבריו גדלים בקיבוץ ולומדים להיות חקלאים ולוחמים, שמיועדים, כך הם חושבים, להיות לוחמים בצי\"ח – הצבא הישראלי החזק.", "לאחר מתקפת פתע על הקיבוץ, קונלי פוגש את נילי, מורדת שהצילה את חייו בהתקפה, ומנסה לסייע לה. השיחות איתה פוקחות את עיניו מצד אחד, ומצד שני מערערות את מה שתפס כאמת האחת. וכדי לסבך את העניינים, יש את ג'ונה, חבר ילדות של קונלי, שגדל איתו בקיבוץ וסייע לו פעמים רבות, ודורש מקונלי להסגיר את נילי ולהפסיק להפר את חוקי הקיבוץ.", "הספר עוסק בחיפוש אחר האמת, בחברות, בנאמנות – לאחר, לארגון, למדינה – ובבחירה.", "ממליצה בחום!"] },
 { id: "rv_avital", cat: "reviews", title: "טקס האש והחול זוכר – הסקירה של avitalsbookland", pub: "אינסטגרם · @avitalsbookland", byLine: "מאת: avitalsbookland", cover: "img/press_avital1.jpg", coverAlt: "עיצוב של avitalsbookland לכריכת טקס האש", gallery: [["img/press_avital1.jpg", "טקס האש – מתוך הסקירה של avitalsbookland"], ["img/press_avital2.jpg", "החול זוכר – מתוך הסקירה של avitalsbookland"]], link: "https://www.instagram.com/avitalsbookland/", linkN: "לעמוד של avitalsbookland באינסטגרם", pages: [],
  about: "סקירה של שני הספרים הראשונים בסדרה בעמוד האינסטגרם avitalsbookland, עם דירוג של 5 כוכבים: מקוראת שלא ציפתה לאהוב דיסטופיה, וקיבלה הרבה מעבר לציפיות.",
  lead: "\"מה שקיבלתי היה הרבה מעבר לציפיות שלי\"",
  body: ["הוצאה עצמאית · עמודים: 600+ לדואט", "חייבת להודות שלא ציפיתי לאהוב את הספר, כי ז'אנר הדיסטופיה פחות הסגנון שלי. הסיבה שלקחתי אותו היא נטו הכריכה המושלמת והיפה הזאת. אבל מה שקיבלתי היה הרבה מעבר לציפיות שלי…", "הכתיבה של דניאל רימון מהממת, סוחפת, מותחת. הנושא של הספר מרתק ומעניין מאוד, והדמויות מרתקות ומעניינות בטירוף. מרגיש לי שכל דבר נוסף שאכתוב יהרוס, יעשה ספוילר ויוריד מהספר המהמם הזה.", "בדרך כלל אני מביאה משפט מהספר, אבל באמת שלא הצלחתי למצוא משפט אחד אהוב. אם הייתי צריכה לבחור, הייתי בוחרת את כל הספר.", "אני נורא שמחה להכיר סופרים חדשים, ודניאל רימון בהחלט בטופ 5 שלי. כל ספר שהוא יוציא – אקרא בלי מחשבה. ולכבוד שבוע הספר הוא מוציא את השלישי שלו. מציעה ללכת לבקר אותו בשבוע הספר, וכמובן לרוץ לקנות את הספרים שלו.", "ביקורת: 5 מתוך 5 ⭐⭐⭐⭐⭐"] },
 { id: "rv_bookozy", cat: "reviews", title: "החול זוכר – הסקירה של Bookozy", pub: "פייסבוק · Bookozy", byLine: "מאת: Bookozy", cover: "img/press_bookozy.jpg", coverAlt: "החול זוכר – תמונת הסקירה של Bookozy, 4 כוכבים", link: "https://www.facebook.com/bookozy", linkN: "לעמוד של Bookozy בפייסבוק", pages: [],
  about: "סקירה של \"החול זוכר\", הספר השני בסדרה, בעמוד Bookozy: ספר שמרחיב את העולם ואת חוקיו, עם דמויות חדשות והפתעות, וגם כמה הערות ביקורתיות על הקצב והלשון.",
  lead: "\"יש ספרים שבאים לספר סיפור, ויש ספרים שבאים להרחיב עולם\"",
  body: ["(הספר התקבל לסקירה)", ["h", "תקציר"], "לאחר אירועי טקס האש, קונלי נמצא לבדו במנוסה. הוא מגיע לעיר תל־אביב ומגלה שהיא אינה כפי שדמיין. מהר מאוד הוא לומד את מחיר ההישרדות, וחושף פרטים חדשים ומפתיעים על המלחמה בין אנשי צי\"ח למורדים, על פקודת רבת הפלגים המחברת בין פלגי המגינים, על היריבויות בין משפחות האליטה, וגם... מגלה שעברו לא יכול להניח לו.", ["h", "סקירה"], "יש ספרים שבאים לספר סיפור, ויש ספרים שבאים להרחיב עולם, לספר על החוקים שלו ועל ההתנהלות שלו. הספר השני בסדרה \"עולם אחר\" שייך לסוג השני. כבר מהעמוד הראשון הרגשנו שאנחנו נכנסות עמוק יותר אל תוך המציאות הדיסטופית שהסדרה מציעה, לטוב ולפחות טוב שבה.", "בספר הזה יש כמה טעויות לשוניות ששמנו לב אליהן. הן קצת הפריעו, אבל לא פגעו בקריאה השוטפת. כמו שקורה בדרך כלל בספר שני בסדרה, הקצב קצת נמרח – כמו ב\"הרץ במבוך 2\" או ב\"משחקי הרעב 3\" – בעיקר כי הספר עסק בהסברים על העולם ועל החוקים שלו.", "הדמויות החדשות מוסיפות עניין, ויש גם מעט תזכורות לדמויות מהספר הראשון. עדיין, חלק מהאהובות עלינו כמעט לא הופיעו, וזה היה קצת מבאס (אבל אולי הכרחי). מצד שני, אתגר הינדל היה אחת ההפתעות הגדולות בספר – דמות מיוחדת, מפתיעה, וגם מעצבנת.", "למרות שהעלילה זורמת פחות מבספר הראשון, הקריאה לא נעצרה לרגע.", "בקיצור – תקראו אותו!"] },
 { id: "rv_aurot2", cat: "reviews", title: "טקס האש והחול זוכר – הסקירה של אנה ערו", cover: "img/press_aurot2.jpg", coverAlt: "אנה ערו עם הספרים טקס האש והחול זוכר", pub: "פייסבוק · אנה ערו – סקירות ספרים", byLine: "מאת: אנה ערו", link: "https://www.facebook.com/loveatfirstpage", linkN: "לעמוד \"אנה ערו – סקירות ספרים\" בפייסבוק", pages: [],
  about: "סקירה מפורטת של \"טקס האש\" ו\"החול זוכר\" מאת אנה ערו: על בניית העולם המרשימה, על ההקבלות למציאות שלנו, על ריבוי הדמויות ועל הקצב.",
  lead: "\"סדרת ספרים מצוינת לאוהבי דיסטופיות ולמי שאוהבים לגלות עולמות חדשים\"",
  body: ["לפני סקירה גילוי נאות: דניאל ואני חברים בקבוצת \"אורות הצפון\" ובחרתי להעלות את הסקירה בדיוק עכשיו, כי הוא נמצא בעיצומו של ההדסטארט לספר הרביעי והאחרון בסדרה.", "אני מבטיחה שלידידות בינינו לא תהיה השפעה על הסקירה עצמה, כי תכל'ס מה שאנחנו רוצים כאן זה לאפשר למי מאוהבי הז'אנר להחליט אם הספרים הם ה־cup of tea שלו.", ["h", "על מה הספרים"], "מדובר בדיסטופיה המתרחשת בישראל אחרי שואה עולמית, שהכחידה את רוב בעלי החיים והשפיעה בצורה קיצונית גם על עולם הצומח. מוטציות צמחיות חדשות נולדו וגם חלק מבני האדם עברו מוטציות בשל מחלות חדשות שפרצו. בנוסף, הצורך למצוא מקורות מזון חדשים מביאים לשינויים חברתיים קיצוניים.", "בישראל הביא הייאוש להתפתחות דת חדשה שמאמינה ב\"רוח\". כעת יש מלחמה בין הממשל השליט, שדבֵק באמונה החדשה, לבין פלגים מורדים, שמנסים להחזיר את הממשל הישן אל כנו. תושבי ישראל חיים במקבצים של ארבע ערים: תל סתיו, תל חורף, תל אביב (שנבנית על חורבות תל אביב הישנה) ותל משווה, שהיא עיר מרחפת, שבה גר נשיא המדינה ובני משפחתו, יחד עם נציגי משפחות העלית השולטות בארץ. בין הערים מפוזרים עשרות קיבוצים, שלמרות שמם, מהותם שונה לגמרי ממהותם במציאות שלנו.", "\"טקס האש\" מתמקד בשנתו האחרונה של הגיבור המרכזי, קונלי, בקיבוץ שבו התחנך להפוך לחייל בצי\"ח (צבא ישראל החדשה). בדרך הוא נקרע בין נאמנות לחבר לרצון לממש אהבה ראשונה, ומתמודד עם ספקות שעולים בו לגבי הדרך שעל ברכיה חונך. בסיום הספר כל מערכת אמונותיו מתמוטטת, לנוכח גילוי מזעזע. אז גם נודע לו מה שאנחנו, כקוראים, כבר מבינים בשלב די מוקדם בספר (לכן אין אזהרת ספוילר), שהוצא עליו חוזה חיסול מטעם משפחות העלית. הוא רק לא יודע למה. לנו נודע הדבר דרך נקודת מבטן של דמויות כוחניות מאותן משפחות, בעיקר גברים המשרתים בצי\"ח, שמחפשים אחריו באובססיביות.", "\"החול זוכר\" מוציא את קונלי מחממת הקיבוץ אל העיר הגדולה תל אביב, ושם ההישרדות היא יומיומית. רוב תושבי העיר חיים ברעב ובעוני. עבור קונלי הנרדף מאבק ההישרדות מתנהל מרגע לרגע. יחד עם קונלי אנו מקבלים תמונת עולם רחבה ודיסטופית עוד יותר, דרך הדמויות שהוא פוגש, ובעיקר אתגר הינדל, שפורש עליו את חסותו. אנחנו ממשיכים לקבל מידע גם דרך נקודת מבטם של שחקנים נוספים בעלילה, מורדים ובני אליטות כאחד, ודרכם מרחיבים את הבנת משחקי הכוחות בישראל החדשה.", ["h", "מה חשבתי"], "אישית דיסטופיות לא חביבות עליי, מהטעם שהמציאות החברתית והפוליטית שבה אנו חיים נראית לי קודרת למדי ואני ממש לא זקוקה לעוד פחד ומתח.", "מצד שני, דיסטופיה מאפשרת לי להתבונן על המציאות שלנו מזווית אחרת, ודרך ההקבלות להעלות סימני שאלה לגבי המקום שבו אני חיה. בהקשר זה, לדוגמה, \"החול זוכר\" אפשר לי להשוות בין החינוך של קונלי בקיבוץ, שהפך אותו ואת חבריו לשבויים בדרך, לבין החינוך שעברתי אני ולשאול את עצמי עד כמה הוסללתי לחשוב בדרך שהלכתי רוב ימיי.", "בניית העולם היא מרשימה ומושקעת. מדובר בעולם מובנה מאוד עם כללי משחק מוצקים. גם התרחבות העולם מספר לספר הופכת אותו למעניין יותר. חוץ מהטקסט יש גם השלמות ויזואליות באמצעות מפות, דגלים, תרשימים ואפילו עצי יוחסין של משפחות האליטה השלטונית ומנגד משפחות חשובות בקרב המורדים.", "מצד שני, ההשקעה בבניית העולם באה לא פעם על חשבון קצב התקדמות העלילה. גם ריבוי הדמויות המשניות לא פעם בלבל אותי, והיה לי קשה לעקוב מי זה מי. אומנם עצי היוחסין עוזרים, אבל אני לא אוהבת להפסיק את רצף הקריאה כדי לגלות באילן על מי מדובר.", "אהבתי את הבחירה של דניאל להשקיע במגוון דמויות משנה, שלכל אחת אתגרים משלה. כך נילי שנמצאת בקונפליקט אידיאולוגי מול אביה או אורפז, שנמשכת לשני המינים ונמצאת בהתלבטות בין גבר לאישה, שאת שניהם היא אוהבת. מצד שני, הרגשתי שריבוי הדמויות בא על חשבון עומק ההזדהות הרגשית שלי כקוראת.", "עדיין, אני שמחה שדניאל בחר להשקיע בעולם מוצק ובהיר. אני נמצאת עכשיו בתחילתו של הספר השלישי \"העיר ביער עצי המלח\" ולהפתעתי, למרות שעברה כמעט שנה מאז שקראתי את שני הספרים הראשונים, בזכות תמונת העולם המובנית מקודם, נכנסתי לרצף העלילה כבר מההתחלה. גם היה לי קל לזהות הפעם את הדמויות שהכרתי מהעבר, רק מתוך ההקשר. בפועל, כל ספר מוסיף נדבך לעולם, שיסודותיו מעוגנים היטב כבר בספר הראשון.", "לסיכום: סדרת ספרים מצוינת לאוהבי דיסטופיות ולמי שאוהבים לגלות עולמות חדשים, מקוריים ועתירי דמיון. פחות מתאימה למי שמחפשים הרפתקאות שמתרחשות בקצב מהיר. אומנם קצב ההתרחשויות הוא מהיר (במיוחד בספר השני) אבל ההתמקדות בעולם, לתפיסתי, מאט את תחושת ההרפתקה."] },
 { id: "rv_haverim", cat: "reviews", title: "טקס האש – הסקירה של חברים עם כריכה", cover: "img/press_haverim.jpg", coverAlt: "חברים עם כריכה – טקס האש, 5 כוכבים", pub: "חברים עם כריכה · 5 כוכבים", byLine: "מאת: חברים עם כריכה", pages: [],
  about: "סקירה של \"טקס האש\" בעמוד \"חברים עם כריכה\", עם דירוג של 5 כוכבים: על עלילה מרתקת, דמויות שנבנות דרך דיאלוגים ומעשים, ועולם מחושב ומתוכנן בקפידה.",
  lead: "\"בראש ובראשונה – הספר פשוט מעניין!\"",
  body: ["\"לא צריך אומץ כדי להרוג אדם, בשביל זה כל שצריך הוא פחד.\"", "\"טקס האש\" | דניאל רימון", "ז'אנר: פנטזיה ישראלית דיסטופית", "הוצאה: אופיר ביכורים", "293 עמודים", "ספר ראשון בסדרת \"עולם אחר\"", "עשוי להכיל ספוילרים", ["h", "העלילה"], "קונלי הוא נער בן 18, שחי בקיבוץ מאז שזוכר את עצמו...", "אבל תשכחו מכל מה שאתם יודעים על קיבוצים - ותשכחו מכל מה שחשבתם שאתם מכירים בכלל.", "העולם השתנה - אחרי המלחמה הגדולה שכילתה את מרבית משאבי העולם, פגעה בחי ובצומח והביאה איתה אסונות טבע ותופעות שלא היו ידועות לאדם עד כה - זה העולם שבו קונלי חי.", "אך הקיבוץ הוא אי של שקט, חממה שבה מגדלים צעירים בריאים, חסונים ומוכנים לשרת את המולדת.", "והשיא שאליו שואפים כל החניכים הוא טקס האש, שבו יוכיחו את כשירותם לסיים את הפרק הזה בחייהם ולעבור לשלב הבא והמשמעותי.", "ואז הקיבוץ מותקף...", "התוקפים, המגנים, הצבא, המורדים, החיילים והמפקדים - מי מהם חבר ומי אויב? על מי מהם אפשר לסמוך וממי לברוח?", "במהלך שבוע אחד בלבד, שבו הוא מצפה בכליון עיניים לעבור סוף סוף את טקס האש, הופך מסע ההתבגרות של קונלי לטלטלה של חשיפת סודות מהעבר ומההווה, ניפוץ אמונות וגילוי רגשות שלא הכיר קודם.", ["h", "חוויית הקריאה"], "בראש ובראשונה - הספר פשוט מעניין!", "השפה שלו פשוטה ונוחה לקריאה, והעלילה בנויה בצורה מרתקת - בכל רגע נתון רציתי לגלות מה קורה הלאה.", ["h", "הדמויות"], "הן פשוט נהדרות!", "החל בקונלי עצמו, חברו ג'ונה, המפקד הקשוח רודניק, המורה הישיש אלישע, ומנהל הקיבוץ מרדכי (דווקא עם נילי זה עבד לי קצת פחות) - לכל אחד יש היסטוריה, לכל אחד יש את המאפיינים המייחדים אותו שאפשרו לי לראות את הדמויות ממש מול העיניים.", "מה שיפה בעיניי במיוחד הוא שהדמויות נבנות לא באמצעות תיאורים, אלא באמצעות דיאלוגים, החלטות ומעשים.", ["h", "עולם אחר"], "עולם מיוחד במינו, מרתק, מחושב ומתוכנן בקפידה.", "יש בו לא רק גאוגרפיה ומערכת חוקים, אלא גם היסטוריה אמינה, היררכיית שלטון ברורה וטבע שונה ומסוכן.", ["h", "גילוי סודות (בלי גילוי סודות)"], "אציין שאת הסוד הגדול המתגלה רק בפרק 13, פיצחתי בשלב די מוקדם.", "(ואולי המחבר גם התכוון לכך שנבין את זה בעצמנו לפני הגיבור...)", "אציין גם שזה לא באמת הפריע לי להנות מהגילוי של קונלי, או מיתר תפניות העלילה והאירועים שקורים בספר.", "עם זאת, דווקא בעקבות הסוד הזה, המשמעות של טקס האש עצמו נעשתה עבורי מעט פחות ברורה. ההסבר אמנם קיים, אבל אני לא לגמרי השתכנעתי בנחיצותו של הטקס ובתפקיד שהוא אמור למלא.", ["h", "לסיכום"], "\"אתה לא שם לב שאתה שונא אותם בדיוק על הדברים שאתה בעצמך מתפרנס מהם?\"", "אני בהחלט מצפה לקרוא את ספרי ההמשך של הסדרה - \"החול זוכר\", \"העיר ביער עצי המלח\" ו\"ליל הסער\", שיצא לא מזמן.", "בין היתר, מסקרן אותי לראות לאן לוקח המחבר את העולם העתידני ואת המציאות החלופית שבה מדינת ישראל קיימת.", "אחד הדברים שמסקרנים אותי במיוחד בסיפורי דיסטופיה הוא לנסות להתחקות אחר הדרך שבה הגענו מהמציאות שלנו אל המציאות החלופית: איזו דרך לוקח אותנו המחבר, ואיפה בדיוק הכול השתבש?", "ובלי להיכנס יותר מדי לפוליטיקה - למרות שאני כנראה לא אצליח להימנע מזה לגמרי - מסקרן אותי לראות אם המחבר יצליח לתת ביטוי לכל הניואנסים והמאבקים החשובים בהוויה שלנו.", "והרי זה, אולי, אחד השיעורים שמלמד אותנו הספר: לא לקבל את העולם כפי שהוא כמובן מאליו - אלא להיאבק למען עולם טוב יותר."] },
 { id: "rv_reader2", cat: "reviews", title: "טקס האש – הסקירה של חנה טארוט צוקרוב", cover: "img/press_reader2.jpg", coverAlt: "חנה טארוט צוקרוב עם הספר טקס האש", pub: "פייסבוק · סקירה בקבוצת קוראים", byLine: "מאת: חנה טארוט צוקרוב", link: "https://www.facebook.com/share/p/1CqUZk1fwJ/", linkN: "לפוסט המקורי בפייסבוק", pages: [],
  about: "סקירה של \"טקס האש\" מאת חנה טארוט צוקרוב, שלא נוטה לז'אנר הדיסטופיה, אבל אהבה: על קונלי הסקרן, על עלילה בנויה היטב עם רמזים שמתגלים בהמשך, ועל ספר שמכניס תובנות מעבר לעלילה.",
  lead: "\"נהניתי להצטמרר, נהניתי לכאוב, נהניתי לקוות עם הספר\"",
  body: ["סיימנו לקרוא את \"טקס האש\" מאת דניאל רימון – 285 עמודים שקראתי, ובאמת שאני לא נוטה לז'אנר, אבל אהבתי!", "הספר הוא בז'אנר הדיסטופיה. הוא מדבר על ישראל הנוכחית, שנקראת \"הישנה\", ועל ישראל החדשה, שהיא דיקטטורית, אי שם בעתיד. יש בו כל מיני ערים: אחת מהן בעננים, ועוד אחת של יערות.", "הספר מספר על תקופה של שבועיים. בקיבוץ, תינוקות גדלים 18 שנה ומחכים ל\"טקס האש\". טקס האש הוא כמו מסע כומתה לייט, וכל השנים עד גיל 18 הזכירו לי את תקופת בית הספר, שבה אנחנו לומדים דברים – ספק כמה מהם נכונים, וספק אם נצטרך אותם בחיינו. ואז, בגיל 18, מגיע הרגע החגיגי המיוחל שכל חניך עובר, \"איחוד\", וממשיך לשרת את המדינה בצבא (לכאורה – בלי ספוילרים).", "הסיפור מדבר על בחור בשם קונלי, בחור \"בעייתי\" נורא, כי הוא לא אומר כן כן לכל מה שמספרים לו. קונלי סקרן מטבעו, וזה הזכיר לי מאוד משפט מהספר שלי: סקרנות היא התכונה הנפלאה שבאנשים, היא עוזרת להגיע אל האמת.", "ושוב השאלה המתבקשת: מי הם הטובים? מי הם הרעים? האומנם?", "ספר שהכניס לי מלא תובנות ומחשבות מעבר לעלילה. הסיפור בנוי טוב, מעניין, סוחף. נהניתי להצטמרר, נהניתי לכאוב, נהניתי לקוות עם הספר בקריאה. העלילה בנויה מעולה, ויש רמזים לאורך הספר שאכן מתגלים בהמשך.", "אהבתי את השפה הנקייה. גם החלק שבו יש קיום יחסים כתוב בצורה מתונה מאוד, וללא פרטים מיותרים. תודה על זה.", ["h", "למי הספר יכול להתאים?"], "כמובן לחובבי ז'אנר המדע הבדיוני. לדעתי הוא יכול מאוד לעניין נוער (אפילו נוער צעיר, מגיל 11), ואנשים שאוהבים קונספירציות (כי זה כיף – אני קונספירטיבית, ונהניתי לקרוא על מה שעומד מאחורי...)."] },
 { id: "rv_nadav2", cat: "reviews", title: "החול זוכר – הסקירה של נדב גולדהגן", pub: "פייסבוק · סקירה מקבוצת \"אורות הצפון\"", byLine: "מאת: נדב גולדהגן", link: "https://www.facebook.com/share/p/1chZL1wWCR/", linkN: "לפוסט המקורי בפייסבוק", pages: [],
  about: "סקירה מלאה של \"החול זוכר\", הספר השני בסדרה, מאת נדב גולדהגן: על הכתיבה, על הסיפורים שרצים במקביל ועל ההשוואה ל\"משחקי הכס\", וגם על מה שפחות אהב.",
  lead: "\"חזק, עוצמתי, רחב יריעה, קאנוני וכמעט מיתולוגי\"",
  body: ["'החול זוכר' / דניאל רימון (ספר שני בסדרת 'עולם אחר')", "דיסטופיה ישראלית", "הקדמה קצרצרה: מאחר וזהו ספר המשך של חברי לקבוצת \"אורות הצפון\", דניאל רימון, אני אקפוץ ישר למים. כמובן שמומלץ ורצוי להתחיל עם הספר הראשון בסדרה 'טקס האש' שגם עליו פרסמתי סקירה כאן. לא יהיו ספוילרים בסקירה ואני אנסה לא להרחיב על מה שקרה בספר הראשון כדי שמי שיקרא את הסקירה הנוכחית יקבל \"התחלה נקייה\".", ["h", "שני משפטים על הסדרה"], "הסדרה הינה דיסטופיה ישראלית העוסקת במדינת ישראל במציאות אחרת שבה הדמוקרטיה קרסה מזמן והמדינה מנוהלת ע\"י קבוצת משפחות עשירות וחזקות הדואגות בעיקר לעצמן ולהמשך אחיזתן בשלטון. למולן עומדים פלגי המורדים אשר עדיין מאמינים בדמוקרטיה ותקווה ומנסים להחזיר עטרה ליושנה.", ["h", "על מה הספר"], "הסיפור מתמקד בחניך קיבוץ לשעבר בשם קונלי אשר מגיע לעיר הגדולה תל אביב. המציאות שנגלית לפניו הן במסעו לעיר והן בשהייתו בה גורמת לו להעריך מחדש בצורה מסוימת את חייו בקיבוץ. העיר מושחתת ורקובה כאשר בעלי ההון והכוח שולטים בעיר ורוב אנשיה חיים באומללות אכזרית.", "קונלי מגיע להסכם מפוקפק עם אדם מפוקפק עוד יותר שבתמורה למספר שירותים לא חוקיים הוא יסייע לו לעלות על אוניה ולעזוב את מדינת ישראל.", "במקביל אנחנו מתחילים להיחשף בצורה מעמיקה יותר הן למשפחות החזקות האוחזות את המדינה באחיזת ברזל והן את קבוצות המורדים אשר כל אחת מהן בדרכה הייחודית מנסה להפיל את השלטון.", ["h", "מה אהבתי"], "הכתיבה מעולה כתמיד, דניאל רימון שומר על זרימה של האירועים וממשיך להציג לנו דמיון מפותח אך מחושב על המציאות הנוראית שבה מדינת ישראל נמצאת בעולם הזה.", "יש פה מספר סיפורים שרצים במקביל חלקם, מתלכדים, חלקם ממשיכים לספר הבא בסדרה וכולם מעניינים וכתובים היטב.", "אני מנסה להתאפק ולא להגיד/לכתוב את זה ואני לא יודע אם דניאל רימון יסכים איתי אבל אני לא מצליח להימנע מההשוואה ל 'משחקי הכס' ('שיר של איש ושל קרח' למביני עניין). ללא קשר לסיפורו של קונלי, מורכבות הפוליטיקה, המשחקים, הבגידות, ההיסטוריה, הגאווה, הבושה ושאר משחקי השלטון מתחילים להתחמם בצורה רצינית וההוכחה לכך היא עצי המשפחה שדניאל רימון מוסיף בסוף הספר כדי לשמור על פוקוס.", ["h", "מה פחות אהבתי"], "אם הספר הראשון היה ממוקד, פשוט, מובנה היטב, בעל טוויסט מטורף וקל להבנה (גם אם לא קל לעיכול), הרי ש 'החול זוכר' מוריד הילוך. אין מה לעשות, מדובר בסדרה של לפחות שישה ספרים למיטב הבנתי והספר הנוכחי מתחיל להשקיע הרבה יותר בתיאורים, בהיסטוריה, בהבנת המניעים של דמויות מסוימות על מנת להוביל את הסדרה הלאה. זה דורש ריכוז, זה דורש דפדוף לסוף הספר כדי להבין מי נגד מי, מי נוקם על רצח סבו ומי התאהב בבת של אויבו.", "חלק מהפעולות והמניעים של הדמויות קצת פחות ברורות/הגיוניות, אני מניח שזה נובע מחוסר היכולת להכניס את כל המידע בספר הנוכחי והדברים יובהרו בהמשך.", ["h", "לסיכום"], "חזק, עוצמתי, רחב יריעה, קאנוני וכמעט מיתולוגי. אני לא בטוח שכל מי שקורא את הסדרה מבין את היקף המשימה שדניאל רימון לקח על עצמו ואני מאחל לו שיסיים את הסדרה לפני ג'ורג' מרטין שיבדל לחיים ארוכים.", "ואם אתם מחפשים ספר קליל לסוף היום - אני הייתי ממליץ לקחת ספר אחר."] },
 { id: "rv_nitsan", cat: "reviews", title: "טקס האש – הסקירה של ניצן כהן", pub: "הבלוג \"פולמוס במשיכת קולמוס\" · יוני 2026", by: "ניצן כהן", byLabel: "מאת", pages: [],
  sum: ["סקירה מלאה של \"טקס האש\" בבלוג הספרות של ניצן כהן. הסקירה פותחת במארז שקיבלה לביקורת: הקדשה, מפה גדולה, סימניות ותמונות, ובהפקה של הספר עצמו, עם האיורים והעיצובים המיוחדים שהופכים את הקריאה לחוויה רחבה יותר מהסיפור בלבד.",
   "אחר כך היא מציגה את העלילה: קונלי, חניך בקיבוץ במדינת ישראל החדשה, מתכונן עם חברו הקרוב לטקס ההתבגרות, עד שמתקפה של מורדים שבוע לפני הטקס מערערת את כל מה שהאמין בו.",
   "לטובה היא מציינת את הטוויסט המפתיע, את הקצב שהופך את הספר לסוחף וקל לקריאה, ואת התיאור החי של החיים בקיבוץ ושל הכוחות שפועלים בעולם. מנגד, היא מעירה שהדמויות לא מפותחות מספיק, שהכתיבה פשוטה, ושחלק מהפרטים נזרקים בלי הסבר. בסיכום היא ממליצה על הספר בעיקר לבני נוער בוגרים שמחפשים דיסטופיה של אקשן."],
  links: [["לסקירה המלאה בבלוג", "https://quillgrill.wordpress.com/2026/06/16/%D7%98%D7%A7%D7%A1-%D7%94%D7%90%D7%A9-%D7%93%D7%A0%D7%99%D7%90%D7%9C-%D7%A8%D7%99%D7%9E%D7%95%D7%9F/", "פורסמה ב־16 ביוני 2026"]], linksH: "המקור", thanks: "תודה לניצן כהן על הקריאה והסקירה." },
 { id: "rv_atshoot", cat: "reviews", title: "טקס האש והחול זוכר – סקירת וידאו של תהילהחיה", pub: "ערוץ היוטיוב Atshoot – קייפופ וספרים · פברואר 2025", by: "תהילהחיה", byLabel: "מאת", yt: "0nlesn_yZKQ", ytH: "צפייה בסקירה", pages: [],
  sum: ["סקירת וידאו על שני הספרים הראשונים בסדרה, בערוץ היוטיוב Atshoot של תהילהחיה, יוצרת תוכן שמראיינת ומדברת על ספרים. הסרטון, באורך של כשמונה דקות וחצי, עלה ב־10 בפברואר 2025.",
   "לדבריה, היה לה קשה יותר לגבש דעה על \"טקס האש\", ואילו על \"החול זוכר\" גיבשה דעה בקלות רבה יותר. היא מתארת דיסטופיה אפלה לגמרי, תרגילים פסיכולוגיים וטוויסט שהשאיר אותה המומה, ומוסיפה גם כמה מחשבות על הסכסוכים בספרים, מתוך התחום שבו היא לומדת."],
  links: [["לסרטון ביוטיוב", "https://www.youtube.com/watch?v=0nlesn_yZKQ", ""], ["לאינסטגרם של תהילהחיה", "https://www.instagram.com/tehilahaya/", ""]], linksH: "קישורים", thanks: "תודה לתהילהחיה על הסקירה." },
 { id: "rec", title: "המלצת השבוע: סדרת הספרים \"עולם אחר\" של דניאל רימון", pub: "בלינקר · כרמיאל והגליל המערבי · ינואר 2023", by: "מערכת בלינקר", byLabel: "מאת", links: [["לכתבה באתר בלינקר", "https://blinker.co.il/%D7%92%D7%9C%D7%99%D7%9C-%D7%9E%D7%A2%D7%A8%D7%91%D7%99/%D7%A4%D7%A0%D7%90%D7%99-%D7%92%D7%9C%D7%99%D7%9C-%D7%9E%D7%A2%D7%A8%D7%91%D7%99/%D7%94%D7%9E%D7%9C%D7%A6%D7%AA-%D7%94%D7%A9%D7%91%D7%95%D7%A2-%D7%A1%D7%93%D7%A8%D7%AA-%D7%94%D7%A1%D7%A4%D7%A8%D7%99%D7%9D-%D7%A2%D7%95%D7%9C%D7%9D-%D7%90%D7%97%D7%A8-%D7%A9%D7%9C-%D7%93%D7%A0/382290/", "פורסמה ב־15 בינואר 2023"]], linksH: "המקור", cover: "img/press_rec1.jpg", pages: ["img/press_rec1.jpg", "img/press_rec2.jpg", "img/press_rec3.jpg", "img/press_rec4.jpg"],
  sum: ["סדרת \"עולם אחר\" נבחרה כהמלצת הקריאה של השבוע, אחרי שהגיעו למערכת המלצות רבות עליה מבני נוער ומבוגרים. הכתבה מציגה את עולם הסדרה: ישראל חלופית בעתיד דיסטופי, אחרי מלחמה גדולה, עם חמש ערים שונות מאוד זו מזו ודמויות שחוקרות את המדינה החדשה.",
   "בראיון מספר דניאל רימון, אז בן 32, איך הכול התחיל: מאהבה לספרים, לקולנוע ולתיאטרון, דרך הסרט הקצר \"אסור לשחק באוכל\" (2016) ועד לרעיון שהפך מטרילוגיה לסדרה של ארבעה ספרים. הוא מסביר באילו נושאים עוסק כל ספר, למה הסדרה מתאימה לבני נוער ולמבוגרים, ומה הוא שומע מקוראים צעירים ומבוגרים.",
   "בסוף הכתבה מובאים תקציר הספר הראשון, \"טקס האש\", הסבר על שם הספר השני, \"החול זוכר\", והמלצות של קוראים ומבקרי ספרות."] },
 { id: "frogi", title: "לפני כולם: הצצה לפרק הראשון של \"החול זוכר\"", pub: "פרוגי – אתר הנוער · 22 בנובמבר 2020", by: "שירלי פנקר", byLabel: "כתבה", link: "https://www.frogi.co.il/entertainment/books/43738", linkN: "לכתבה המלאה באתר פרוגי", pages: [],
  sum: ["כתבה באתר הנוער פרוגי לקראת קמפיין ההדסטארט לספר השני בסדרה, \"החול זוכר\". הכתבה מציגה את דניאל רימון, אז בן 29, יוצר ומרצה בתחום הקולנוע והספרות וחובב ותיק של פנטזיה ומדע בדיוני, ומספרת שהרעיון לסדרה נולד אחרי סיום התואר, מתוך העבודה עם בני נוער.", "בהמשך הכתבה מסבירה ש\"החול זוכר\" הוא ספר ההמשך הישיר ל\"טקס האש\", ושהוא יוצא בהוצאה עצמית בעזרת מימון המונים: כספי הקמפיין נועדו לעריכה מקצועית, לעיצוב כריכה, להדפסה, לשיווק ולהפצה לחנויות, והתומכים מקבלים את הספר מוקדם ובמחיר מוזל.", "ולסיום – הצצה בלעדית: הכתבה מפרסמת את הפרק הראשון של \"החול זוכר\", שממשיך בדיוק מהנקודה שבה הסתיים הספר הראשון. אפשר לקרוא אותו בכתבה המלאה באתר פרוגי."],
  thanks: "תודה לשירלי פנקר ולאתר פרוגי." },
 { id: "bh2021", title: "\"ברוכים הבאים לעתיד\" גרסת דניאל רימון", pub: "עלון בת חפר · ראש השנה 2021", by: "סימה בורקובסקי", cover: "img/press_bh2021.jpg", pages: ["img/press_bh2021.jpg"],
  sum: ["כתבה בעלון היישוב בת חפר לקראת צאת הספר השני בסדרה, \"החול זוכר\". הכתבה מספרת על ההצלחה של \"טקס האש\", שיצא ב־2019 והתקבל באהבה בקרב בני נוער, ועל הדרך להוצאת הספר השני בהוצאת \"אופיר ביכורים\", בעזרת מימון המונים בהדסטארט שעבר את היעד.",
   "דניאל מספר על סבתו, רחל מזרחי ז\"ל, שליוותה ותמכה בו לאורך כל הדרך, ועל עולם הספרים: עתיד דיסטופי שבו ירושלים חרבה, הערים מוקפות חומות, והמדינה החדשה נשלטת בידי משפחות אליטה. בהמשך הוא מסביר מה חשוב לו להעביר לבני הנוער: ערכים, חירות ובחירה, ולא לוותר על חלומות."],
  quote: "יש אנשים שבוחרים לוותר על חלומות, אני בוחר להגשים אותם", thanks: "הכתבה המלאה מופיעה בתמונה. תודה לסימה בורקובסקי ולעלון בת חפר." },
 { id: "bhdreams", title: "חלומות צריך להגשים", pub: "עלון בת חפר · מדור \"אצלינו בחצר\"", by: "סימה בורקובסקי", cover: "img/press_bh_dreams.jpg", pages: ["img/press_bh_dreams.jpg"],
  sum: ["ראיון עם דניאל רימון, אז בן 28, לקראת צאת \"עולם אחר: טקס האש\", הספר הראשון בסדרה. דניאל מספר על עבודתו כמורה לקולנוע שהקים את מגמת הקולנוע בחטיבת הביניים \"עתיד\" בכפר יונה, ועל המפגש עם בני הנוער, שנתן לו את ההשראה לכתיבת הספר ותסריט הסרט.",
   "הכתבה מספרת גם על סרט האימה הקצר \"אסור לשחק באוכל\", שצולם בבת חפר וזכה בפרסים בפסטיבלים בחו\"ל, ועל הקשר בין הסרט לספר: בשניהם הדמות הראשית מחפשת את ייעודה ומנסה להבין את עצמה. דניאל מסביר שהספר מתאר מציאות עתידית בחברה הישראלית אחרי מלחמה גדולה, ושחשוב לו שבני הנוער יידעו שהם לא צריכים להיות פסיביים, ושמציאות יכולה להשתנות."], thanks: "הכתבה המלאה מופיעה בתמונה. תודה לסימה בורקובסקי ולעלון בת חפר." }];
window.ARTICLES = ARTICLES;
const latFix = s => String(s).split(/([A-Za-z][A-Za-z0-9._@\-]*)/).map((p, k) => k % 2 ? `<bdi class="lat">${esc(p)}</bdi>` : esc(p)).join("");
const pressGal = A => A.gallery && A.gallery.length ? `<h4 class="pressgh">תמונות</h4><div class="pgal">${A.gallery.map(([s, t]) => `<figure><img src="${s}" alt="${esc(t)}, לחצו להגדלה" data-zoom="${s}" loading="lazy"><figcaption>${esc(t)}</figcaption></figure>`).join("")}</div>` : "";
function pageBook(A) { const N = A.pages.length;
  return `<div class="pbook" data-book="${A.id}" data-i="0" tabindex="0" role="region" aria-label="עמודי הכתבה. אפשר לדפדף בחיצי המקלדת"><div class="pbpages">${A.pages.map((p, i) => `<figure class="pbpg"><img src="${p}" alt="עמוד ${i + 1} מתוך ${N} של הכתבה, לחצו להגדלה" data-zoom="${p}"><figcaption>עמוד ${i + 1}</figcaption></figure>`).join("")}</div>
   ${N > 1 ? `<div class="pbctl"><button type="button" class="btn ghost" data-bk="-1">→ הקודם</button><span class="pbnum" aria-live="polite"></span><small class="pbhint">אפשר גם להחליק או להשתמש בחיצים</small><button type="button" class="btn ghost" data-bk="1">הבא ←</button></div>` : ""}</div>`; }
function bookShow(b) { const F = [...b.querySelectorAll(".pbpg")], per = innerWidth < 760 ? 1 : 2; let i = +b.dataset.i || 0; i = Math.max(0, Math.min(i - i % per, F.length - 1)); b.dataset.i = i;
  F.forEach((f, k) => f.hidden = !(k >= i && k < i + per)); b.classList.toggle("single", F.length === 1 || per === 1 || i + 1 >= F.length);
  const n = b.querySelector(".pbnum"); if (n) n.textContent = per > 1 && i + 1 < F.length ? `עמודים ${i + 1}–${i + 2} מתוך ${F.length}` : `עמוד ${i + 1} מתוך ${F.length}`;
  const [pv, nx] = b.querySelectorAll("[data-bk]"); if (pv) pv.disabled = i === 0; if (nx) nx.disabled = i + per >= F.length; }
function bookInit() { document.querySelectorAll(".pbook").forEach(bookShow); }
const bookStep = (b, d) => { const per = innerWidth < 760 ? 1 : 2; b.dataset.i = (+b.dataset.i || 0) + d * per; bookShow(b); };
document.addEventListener("keydown", e => { const b = e.target.closest && e.target.closest(".pbook"); if (!b || !["ArrowLeft", "ArrowRight"].includes(e.key)) return; e.preventDefault(); bookStep(b, e.key === "ArrowLeft" ? 1 : -1); });
document.addEventListener("touchstart", e => { const b = e.target.closest && e.target.closest(".pbook"); window._bkX = b ? [b, e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
document.addEventListener("touchend", e => { const s = window._bkX; if (!s) return; const t = e.changedTouches[0], dx = t.clientX - s[1], dy = t.clientY - s[2]; window._bkX = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) bookStep(s[0], dx > 0 ? 1 : -1); }, { passive: true });
window.addEventListener("resize", () => { clearTimeout(window._bkT); window._bkT = setTimeout(bookInit, 150); });
document.addEventListener("click", e => { const k = e.target.closest("[data-bk]"), t = e.target.closest("[data-art]");
  if (k) { const b = k.closest(".pbook"), per = innerWidth < 760 ? 1 : 2; b.dataset.i = (+b.dataset.i || 0) + (+k.dataset.bk) * per; bookShow(b); return; }
  if (t) { window._art = t.dataset.art; if (TTS.on) ttsStop();
    document.querySelectorAll("[data-art]").forEach(x => { const on = x === t; x.classList.toggle("on", on); x.classList.toggle("fire", on); x.classList.toggle("ghost", !on); x.setAttribute("aria-selected", on); });
    document.querySelectorAll(".press").forEach(p => p.hidden = p.id !== "ar-" + t.dataset.art);
    const p = document.getElementById("ar-" + t.dataset.art); if (p) { bookInit(); p.scrollIntoView({ behavior: "smooth", block: "start" }); } } });
function pressSum(A, hid) { let n = 0;
  return `<article class="press" role="tabpanel" id="ar-${A.id}" aria-labelledby="art-${A.id}"${hid}>
  <div class="presshead${A.cat === "aurot" ? "" : " nocov"}">${A.cat === "aurot" ? `<img class="presslogo" src="img/aurot_t.webp" alt="הלוגו של אורות הצפון">` : ""}<div>
   <div class="eyebrow">${esc(A.pub)}</div><h3 id="art-${A.id}" class="presst">${latFix(A.title)}</h3>${A.by ? `<p class="pressby">${A.byLabel || "כתבה"}: ${esc(A.by)}</p>` : ""}${A.link ? `<p style="margin:10px 0 0"><a class="btn ghost" href="${esc(A.link)}" target="_blank" rel="noopener">${esc(A.linkN || "לכתבה המקורית")} ↗</a></p>` : ""}
   <div class="tts" role="group" aria-label="הקראת תקציר הכתבה"><button type="button" class="btn fire" data-tts-play="${A.id}" aria-pressed="false">🔊 הקראת הכתבה</button><button type="button" class="btn ghost" data-tts-stop="${A.id}" disabled>⏹ עצירה</button>
    <label class="ttsrate">מהירות <select data-tts-rate="${A.id}" aria-label="מהירות ההקראה"><option value="0.8">איטית</option><option value="1" selected>רגילה</option><option value="1.2">מהירה</option></select></label>
    <span class="note" role="status" aria-live="polite" data-tts-status="${A.id}"></span></div>
   <div class="pressbody" data-tts-body="${A.id}" style="margin:16px 0 0;max-width:none">
    <span class="ttsp sr" data-tts="${n++}">${esc(A.title)}.${A.by ? ` ${A.byLabel || "כתבה"}: ${esc(A.by)},` : ""} ${esc(A.pub)}.</span>
    <h4 class="ttsp" data-tts="${n++}" style="margin-top:4px">${A.cat === "reviews" ? "תקציר הסקירה" : A.yt ? "תקציר הראיון" : "תקציר הכתבה"}</h4>${A.sum.map(s => `<p class="ttsp" data-tts="${n++}">${esc(s)}</p>`).join("")}
    ${A.quote ? `<blockquote class="quote ttsp" data-tts="${n++}">"${esc(A.quote)}"<cite>– דניאל רימון</cite></blockquote>` : ""}
    ${A.quotes ? A.quotes().map(g => `<h4 class="ttsp" data-tts="${n++}">${esc(g[0])}</h4>${g[1].map(x => `<blockquote class="quote ttsp" data-tts="${n++}">"${esc(x.q)}"<cite>– ${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.by)}</a>` : esc(x.by)}${x.src ? ` · ${esc(x.src)}` : ""}</cite></blockquote>`).join("")}`).join("") : ""}
    ${A.links ? `<h4>${esc(A.linksH || "קישורים")}</h4><ul class="plinks">${A.links.map(([t, u, d]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>${d ? ` <span class="note">${esc(d)}</span>` : ""}</li>`).join("")}</ul>` : ""}
    <p class="note">${A.thanks || (A.yt ? "" : "הכתבה המלאה מופיעה בתמונות למטה.")}</p></div>
  </div></div>${A.yt ? `<h4 class="pressgh">${A.ytH || "צפייה בראיון"}</h4><div class="pjvid pjlazy" data-yt="${A.yt}" style="background-image:url(https://i.ytimg.com/vi/${A.yt}/hqdefault.jpg)"><button type="button" class="pjplay" aria-label="לצפייה בראיון">▶</button></div>` : ""}${A.pages.length ? `<h4 class="pressgh">הכתבה המלאה</h4>${pageBook(A)}` : ""}${pressGal(A)}</article>`; }
const PCATS = [["news", "כתבות מהעיתון"], ["aurot", "ראיונות אורות הצפון"], ["reviews", "סקירות על הספרים"]];
const pCat = () => { const c = (location.hash.split("/")[1] || ""); return PCATS.some(x => x[0] === c) ? c : "news"; };
const catArts = () => ARTICLES.filter(A => (A.cat || "news") === pCat());
const artCur = () => { const L = catArts(); return L.some(A => A.id === window._art) ? window._art : (L[0] || {}).id; };
const RVB = [["both", "טקס האש והחול זוכר", "שני הספרים – טקס האש והחול זוכר"], ["sand", "החול זוכר", "החול זוכר – הספר השני"], ["fire", "טקס האש", "טקס האש – הספר הראשון"]];
const rvBook = A => (RVB.find(b => A.title.startsWith(b[1] + " ")) || ["other", "", "סקירות נוספות"])[0];
function pressNav() { const cur = artCur();
  const btn = (A, t) => `<button type="button" role="tab" class="btn ${A.id === cur ? "fire on" : "ghost"}" aria-selected="${A.id === cur}" aria-controls="ar-${A.id}" data-art="${A.id}">${latFix(t)}<small>${esc(A.pub)}</small></button>`;
  const cats = `<nav class="pjtabs pcats" aria-label="סוגי כתבות">${PCATS.map(([k, n]) => `<a class="btn ${k === pCat() ? "fire" : "ghost"}" href="#press/${k}"${k === pCat() ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav>`;
  const L = catArts(); if (L.length < 2) return cats;
  if (pCat() !== "reviews") return cats + `<nav class="pressnav" role="tablist" aria-label="רשימת הכתבות">${L.map(A => btn(A, A.title)).join("")}</nav>`;
  const G = [...RVB.slice(2), RVB[1], RVB[0], ["other", "", "סקירות נוספות"]];
  return cats + G.map(([k, pre, h]) => { const g = L.filter(A => rvBook(A) === k); if (!g.length) return "";
    return `<section class="rvgrp" aria-labelledby="rvg-${k}"><h3 class="rvgh" id="rvg-${k}">${esc(h)} <span>(${g.length})</span></h3><nav class="pressnav" role="tablist" aria-label="${esc(h)}">${g.map(A => btn(A, pre ? A.title.slice(pre.length).replace(/^\s*–\s*/, "") : A.title)).join("")}</nav></section>`; }).join(""); }
function pressHtml() { const cur = artCur(); setTimeout(bookInit, 30);
  if (!cur) return `<p class="lead" style="text-align:center;margin:20px 0">עוד אין כאן פריטים. בקרוב יתווספו.</p>`;
  return catArts().map(A => { const hid = A.id === cur ? "" : " hidden"; let n = 0; const P = t => `<p class="ttsp" data-tts="${n++}">${esc(t)}</p>`;
  if (!A.body) return pressSum(A, hid);
  return `<article class="press" role="tabpanel" id="ar-${A.id}" aria-labelledby="art-${A.id}"${hid}>
  <div class="presshead${A.cover || A.cat === "aurot" ? "" : " nocov"}">${A.cat === "aurot" ? `<img class="presslogo" src="img/aurot_t.webp" alt="הלוגו של אורות הצפון">` : A.cover ? `<img class="presscover" src="${A.cover}" alt="${esc(A.coverAlt || "שער " + A.pub)}" data-zoom="${A.cover}">` : ""}<div>
   <div class="eyebrow">${esc(A.pub)}</div><h3 id="art-${A.id}" class="presst">${latFix(A.title)}</h3><p class="lead">${esc(A.about)}</p>
   ${A.link ? `<p style="display:flex;flex-wrap:wrap;gap:8px"><a class="btn ghost" href="${esc(A.link)}" target="_blank" rel="noopener">${esc(A.linkN || "לפוסט המקורי")} ↗</a>${A.body && A.links ? A.links.map(([t, u]) => `<a class="btn ghost" href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join("") : ""}</p>` : ""}<div class="tts" role="group" aria-label="הקראת הכתבה"><button type="button" class="btn fire" data-tts-play="${A.id}" aria-pressed="false">🔊 הקראת הכתבה</button><button type="button" class="btn ghost" data-tts-stop="${A.id}" disabled>⏹ עצירה</button>
    <label class="ttsrate">מהירות <select data-tts-rate="${A.id}" aria-label="מהירות ההקראה"><option value="0.8">איטית</option><option value="1" selected>רגילה</option><option value="1.2">מהירה</option></select></label>
    <span class="note" role="status" aria-live="polite" data-tts-status="${A.id}"></span></div>
  </div></div>
  <div class="pressbody" data-tts-body="${A.id}">
   <h4 class="ttsp presslead" data-tts="${n++}">${esc(A.lead)}</h4><p class="pressby">${esc(A.byLine || "כתב: דניאל רימון")}</p>
   ${A.body.map(b => Array.isArray(b) ? `<h4 class="ttsp" data-tts="${n++}">${esc(b[1])}</h4>` : P(b)).join("")}
   ${A.box ? `<aside class="card pressbox"><h4 class="ttsp" data-tts="${n++}">${esc(A.box.h)}</h4><p class="ttsp" data-tts="${n++}"><b>מה צריך?</b> ${esc(A.box.need)}</p><p class="ttsp" data-tts="${n++}"><b>מה עושים?</b></p><ol>${A.box.steps.map(s => `<li class="ttsp" data-tts="${n++}">${esc(s)}</li>`).join("")}</ol>${P(A.box.end)}</aside>` : ""}
   ${A.bio ? `<p class="pressbio ttsp" data-tts="${n++}">${esc(A.bio)}</p>` : ""}
  </div>
  ${A.pages.length ? `<h4 class="pressgh">${A.pagesH || "הכתבה כפי שהתפרסמה במגזין"}</h4>${pageBook(A)}` : ""}
 ${pressGal(A)}</article>`; }).join(""); }
/* הקראה בקול באמצעות מנוע הדיבור של הדפדפן */
const TTS = { id: null, i: 0, on: false };
const ttsVoice = () => { const V = speechSynthesis.getVoices(); return V.find(v => /^he|^iw/i.test(v.lang)) || null; };
const ttsUI = () => { document.querySelectorAll("[data-tts-play]").forEach(b => { const me = b.dataset.ttsPlay === TTS.id && TTS.on, paused = me && speechSynthesis.paused;
  b.textContent = !me ? "🔊 הקראת הכתבה" : paused ? "▶ המשך הקראה" : "⏸ השהיה"; b.setAttribute("aria-pressed", me && !paused); });
  document.querySelectorAll("[data-tts-stop]").forEach(b => b.disabled = !(TTS.on && b.dataset.ttsStop === TTS.id)); };
const ttsMark = () => document.querySelectorAll(".ttsp").forEach(p => p.classList.toggle("ttson", TTS.on && p.closest(`[data-tts-body="${TTS.id}"]`) && +p.dataset.tts === TTS.i));
function ttsSpeak() { const body = document.querySelector(`[data-tts-body="${TTS.id}"]`); if (!body) return ttsStop();
  const L = [...body.querySelectorAll(".ttsp")]; if (TTS.i >= L.length) { ttsStop(); const st = document.querySelector(`[data-tts-status="${TTS.id}"]`); if (st) st.textContent = "ההקראה הסתיימה."; return; }
  const el = L[TTS.i], u = new SpeechSynthesisUtterance(el.textContent); u.lang = "he-IL"; const v = ttsVoice(); if (v) u.voice = v;
  u.rate = +(document.querySelector(`[data-tts-rate="${TTS.id}"]`) || {}).value || 1;
  u.onend = () => { if (!TTS.on) return; TTS.i++; ttsSpeak(); }; u.onerror = e => { if (e.error !== "interrupted" && e.error !== "canceled") { const st = document.querySelector(`[data-tts-status="${TTS.id}"]`); ttsStop(); if (st) st.textContent = "ההקראה לא זמינה כרגע במכשיר הזה. אפשר להשתמש בקורא המסך של המכשיר."; } };
  ttsMark(); el.scrollIntoView({ block: "center", behavior: "smooth" }); speechSynthesis.speak(u); }
function ttsStop() { TTS.on = false; try { speechSynthesis.cancel(); } catch (e) {} ttsMark(); ttsUI(); }
document.addEventListener("click", e => { const g = e.target.closest("[data-goto]"); if (g) { e.preventDefault(); const t = document.getElementById(g.dataset.goto); if (t) { t.scrollIntoView({ behavior: "smooth", block: "start" }); setTimeout(() => t.scrollIntoView({ block: "start" }), 700); t.setAttribute("tabindex", "-1"); t.focus({ preventScroll: true }); } return; } });
document.addEventListener("click", e => { const p = e.target.closest("[data-tts-play]"), s = e.target.closest("[data-tts-stop]"), para = e.target.closest(".ttsp");
  if (s) { ttsStop(); const st = document.querySelector(`[data-tts-status="${s.dataset.ttsStop}"]`); if (st) st.textContent = "ההקראה נעצרה."; return; }
  if (p) { const st = document.querySelector(`[data-tts-status="${p.dataset.ttsPlay}"]`);
    if (!("speechSynthesis" in window)) { if (st) st.textContent = "הדפדפן הזה לא תומך בהקראה. אפשר להשתמש בקורא המסך של המכשיר."; return; }
    if (TTS.on && TTS.id === p.dataset.ttsPlay) { if (speechSynthesis.paused) speechSynthesis.resume(); else speechSynthesis.pause(); ttsUI(); return; }
    ttsStop(); TTS.id = p.dataset.ttsPlay; TTS.i = 0; TTS.on = true; ttsUI();
    if (st) st.textContent = ttsVoice() ? "מקריא... אפשר ללחוץ על פסקה כדי לקפוץ אליה." : "מקריא... אם לא שומעים כלום, צריך להתקין קול עברי בהגדרות ההקראה של המכשיר.";
    ttsSpeak(); return; }
  if (para && TTS.on && para.closest(`[data-tts-body="${TTS.id}"]`)) { TTS.on = false; speechSynthesis.cancel(); TTS.i = +para.dataset.tts; TTS.on = true; setTimeout(ttsSpeak, 60); ttsUI(); }
});
document.addEventListener("change", e => { const r = e.target.closest("[data-tts-rate]"); if (r && TTS.on && TTS.id === r.dataset.ttsRate) { TTS.on = false; speechSynthesis.cancel(); TTS.on = true; setTimeout(ttsSpeak, 60); } });
window.addEventListener("hashchange", () => { if (TTS.on) ttsStop(); });
if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = () => {};

const ytId = u => { const m = String(u || "").match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : (/^[\w-]{11}$/.test(u || "") ? u : ""); };
const pjEp = (e, i) => { const id = ytId(e.yt); return `<div class="card pjep"><h4>${esc(e.n)}</h4>${(e.g || []).length ? `<ul class="pjg">${e.g.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}<p>${esc(e.t)}</p>
  ${id ? `<div class="pjvid pjlazy" data-yt="${id}" style="background-image:url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)"><button type="button" class="pjplay" aria-label="לצפייה בפרק">▶</button></div>` : `<a class="btn ghost" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.q || e.n)}" target="_blank" rel="noopener">▶ לצפייה ביוטיוב</a>`}</div>`; };
const pjSel = (T, i) => { const e = T.eps[i];
  const vid = `<div class="pjvid"><iframe src="https://www.youtube-nocookie.com/embed/${ytId(e.yt)}?rel=0" title="${esc(e.n)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
  if (T.textFirst) return `${e.kind ? `<div class="eyebrow">${esc(e.kind)}</div>` : ""}<h4 class="pjnow">${esc(e.n)}</h4>${e.a ? `<div class="pjgh">אודות</div><p>${esc(e.a)}</p>` : ""}<div class="pjgh">תקציר</div><p>${esc(e.t)}</p>${(e.g || []).length ? `<div class="pjgh">משתתפים</div><ul class="pjg">${e.g.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}<div class="pjgh">צפייה</div>${vid}`;
  return `<div class="pjvid"><iframe src="https://www.youtube-nocookie.com/embed/${ytId(e.yt)}?rel=0" title="${esc(e.n)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div><h4 class="pjnow">${esc(e.n)}</h4><p>${esc(e.t)}</p>${(e.g || []).length ? `<div class="pjgh">משתתפים</div><ul class="pjg">${e.g.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${e.sp ? `<div class="pjgh">🎧 האזנה בספוטיפיי</div><iframe class="pjsp" src="https://open.spotify.com/embed/episode/${e.sp}?utm_source=generator&theme=0" height="152" frameborder="0" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" title="ספוטיפיי – ${esc(e.n)}"></iframe>` : ""}`; };
const pjPlayer = T => { if (!T.eps || !T.eps.length) return ""; window._pjT = T;
  setTimeout(() => document.querySelectorAll(".pjli").forEach(b => b.onclick = () => { const i = +b.dataset.i; $("#pjmain").innerHTML = pjSel(window._pjT, i); document.querySelectorAll(".pjli").forEach(x => x.classList.toggle("on", x === b)); if (innerWidth < 800) $("#pjmain").scrollIntoView({ behavior: "smooth", block: "start" }); }), 40);
  return `<div class="pjplayer"><div class="pjmain" id="pjmain">${pjSel(T, 0)}</div><div class="pjlist"><div class="pjlh">${T.listN || "רשימת הפרקים"}</div>${T.eps.map((e, i) => `<button type="button" class="pjli${i ? "" : " on"}" data-i="${i}"><img src="https://i.ytimg.com/vi/${ytId(e.yt)}/mqdefault.jpg" alt="" loading="lazy"><span>${esc(e.n)}</span></button>`).join("")}</div></div>`; };
document.addEventListener("click", ev => { const el = ev.target.closest && ev.target.closest(".pjlazy"); if (!el) return; el.outerHTML = `<div class="pjvid"><iframe src="https://www.youtube-nocookie.com/embed/${el.dataset.yt}?autoplay=1&rel=0" title="" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`; });
window.R_press = () => `<div class="band"><div class="wrap">${head("בעיתונות ובאינטרנט", "כתבות, ראיונות, סקירות", "כתבות ומאמרים פרי עטי, ראיונות שבהם התראיינתי על הספרים שלי ועל עבודתי, וסקירות על סדרת \"עולם אחר\".")}
  ${pressNav()}<div class="card pjbody">${pressHtml()}</div></div></div>`;
window.R_project = () => {
  const [, pid, tk] = location.hash.slice(1).split("/"); const P = PROJ.find(p => p.id === pid) || PROJ[0];
  const T = P.tabs.find(t => t.k === tk) || P.tabs[0];
  return `<div class="band"><div class="wrap pjwrap">
   ${P.banner ? `<img class="pjbanner" src="${P.banner}" alt="${esc(P.n)}">` : P.nologo ? "" : `<img class="pjlogo" src="img/aurot_t.webp" alt="אורות הצפון">`}<div class="pjhero"><div><div class="eyebrow">${esc(P.sub)}</div>${P.banner ? "" : `<h2>${esc(P.n)}</h2>`}<p class="lead">${esc(P.t)}</p><p class="pjrole"><b>התפקיד שלי:</b> ${esc(P.role)}</p></div></div>
   ${P.nav ? P.nav() : `<div class="pjtabs">${P.tabs.map(t => `<a class="btn ${t === T ? "fire" : "ghost"}" href="#project/${P.id}/${t.k}">${esc(t.n)}</a>`).join("")}</div>`}
   <div class="card pjbody">${T.html ? T.html() : `${T.intro || `<h3>${esc(T.n)}</h3>`}${pjPlayer(T)}`}</div>
   <div class="pjbackwrap"><a class="btn ghost pjback" href="#author">→ חזרה לעמוד הסופר</a></div>
  </div></div>`;
};

R.author = () => `<div class="band"><div class="wrap"><div class="author">
 <div><div class="portrait">${AUTHOR.photos.length ? `<img src="${esc(AUTHOR.photos[0])}" alt="דניאל רימון">` : `<div><div class="k" style="font-size:40px;color:var(--gold)">דניאל רימון</div><p>כאן תופיע התמונה של דניאל</p></div>`}</div>
 ${AUTHOR.photos.length > 1 ? `<div class="places" style="grid-template-columns:repeat(3,1fr)">${AUTHOR.photos.slice(1).map(p => `<img src="${esc(p)}" alt="דניאל רימון" data-zoom="${esc(p)}" style="border-radius:8px;aspect-ratio:1;object-fit:cover">`).join("")}</div>` : ""}
 <div class="social"><a class="btn fire" href="${AUTHOR.instagram}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>אינסטגרם</a> <a class="btn fire" href="${AUTHOR.tiktok}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.2v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.6a5.8 5.8 0 1 0 5 5.8V9.1a7.4 7.4 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5z"/></svg>טיקטוק</a>
  <a class="btn fire" href="${AUTHOR.facebook}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8h3V4h-3c-2.8 0-4 1.8-4 4.3V10H7v4h3v8h4v-8h3l1-4h-4V8.6c0-.4.3-.6.7-.6z"/></svg>פייסבוק</a></div></div>
 <div><div class="eyebrow">הסופר</div><h2 style="color:var(--gold)">דניאל רימון</h2>${AUTHOR.bio.map(p => `<p class="lead" style="color:var(--ink)">${esc(p)}</p>`).join("")}
  <div class="card" style="margin-top:18px"><h3>"אסור לשחק באוכל"</h3><p>סרט האימה הקצר שכתב וביים דניאל רימון, שהיה ההשראה לכתיבת "עולם אחר".</p><a class="btn ghost" href="${AUTHOR.wiki}" target="_blank" rel="noopener">הסרט בוויקיפדיה</a></div>
  <h3 style="margin-top:22px;color:var(--gold)">המיזמים שלי</h3><div class="projs">${PROJ.map(p => `<div class="card proj"><h4>${esc(p.n)}</h4><small class="projsub">${esc(p.sub)}</small><p>${esc(p.t.length > 260 ? p.t.slice(0, p.t.lastIndexOf(" ", 250)) + "…" : p.t)}</p><p class="projrole"><b>התפקיד שלי:</b> ${esc(p.role)}</p><a class="btn fire" href="#project/${p.id}">לקריאה מורחבת</a></div>`).join("")}${(AUTHOR.projects || []).filter(pj => !/המפץ|הדסטארט|שיחות סופרים|מחילת הארנב/.test(pj.n)).map(pj => `<div class="card proj"><h4>${esc(pj.n)}</h4><p>${esc(pj.t)}</p>${ytId(pj.url) ? `<div class="pjvid pjlazy" data-yt="${ytId(pj.url)}" style="background-image:url(https://i.ytimg.com/vi/${ytId(pj.url)}/hqdefault.jpg)"><button type="button" class="pjplay" aria-label="לצפייה">▶</button></div>` : pj.url || pj.q ? `<a class="btn ghost" href="${esc(pj.url || "https://www.youtube.com/results?search_query=" + encodeURIComponent(pj.q))}" target="_blank" rel="noopener">▶ ${esc(pj.btn)}</a>` : ""}</div>`).join("")}</div>
</div>
 </div></div></div>`;


/* ---------- הפונטים ---------- */
const FONT_BUY = "https://pay.grow.link/NzU2OTA~ec313ee25d12a75e6dd7b11b9d1523de-NDQwODcxOA";
const FONTS = [
  { id: "kishuf", fam: "Kishuf", n: "כישוף", en: "RFX Kishuf", ver: 3, styles: [["KishufThin", "דק"], ["Kishuf", "רגיל"], ["KishufOutline", "חלול"]], sample: "עולם אחר", keys: "ACDEFHJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz%&$=~_+[]",
    t: "הפונט של סדרת עולם אחר: אותיות עבריות חדות עם קצוות שבורים, שנראות כאילו נחרטו בעץ. באותיות הלועזיות מסתתרים סמלים של כישוף: דרקון, מכשפה על מטאטא, חתול שחור, טירה, ינשוף, קלחת, ספר לחשים, ביצת דרקון ותיבת אוצר, וגם קווי עיטור לכותרות. משפחה של שלושה משקלים: דק, רגיל וחלול.", note: "במבצע דצמבר – \"כישוף\" במתנה לכל מי שקונה ספר מהסדרה." },
  { id: "halal", fam: "Halal", n: "חלל", en: "RFX Halal", ver: 3, styles: [["HalalLight", "דק"], ["Halal", "רגיל"], ["HalalBold", "עבה"]], sample: "ליל הסער", keys: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
    t: "פונט מדע בדיוני: אותיות עבריות בקווי מתאר כפולים, כמו שלט של תחנת חלל. באותיות הלועזיות מסתתרים סמלי חלל: חייזרים, חלליות, טילים, לוויינים ורובוטים. משפחה של שלושה משקלים: דק, רגיל ועבה.", note: "" },
  { id: "romantasy", fam: "Romantasy", n: "רומנטזי", en: "RFX Romantasy", ver: 1, sample: "ליל הסער", keys: "\uE000\uE001\uE002\uE003\uE004\uE005\uE006\uE007\uE008\uE009\uE00A\uE00B\uE00C\uE00D\uE00E\uE00F\uE010\uE011\uE012\uE013",
    styles: [["Romantasy", "רגיל"], ["RomantasyColor", "זהב צבעוני"], ["RomantasyInit", "אותיות פתיחה"], ["RomantasyWood", "פתיחה בתחריט עץ"]],
    t: "פונט פנטזיה רומנטי: אותיות עבריות עם טקסטורה וחריטות עדינות, ולכל אות שלוש צורות שמתחלפות לאורך הטקסט. במשפחה גם גרסה צבעונית בזהב ואותיות פתיחה מעוטרות לפתיחת פרקים. בסמלים: לבבות, כתרים, ורדים, טירה, כנפיים וקווי עיטור.", note: "" }
];
window.FONTS = FONTS;
R.fonts = () => `<div class="band"><div class="wrap">${head("מבית RimonFX", "הפונטים", "פונטים מקוריים בעיצובו של דניאל רימון, גופנים שעוצבו לאוהבי היצירה הספקולטיבית. תמצאו סוגים שונים המתאימים ליצירות פנטזיה, אימה, מדע בדיוני וכל מה שביניהם. נסו אותם עכשיו.")}
 <p style="margin:-6px 0 18px"><a class="btn fire" href="${FONT_BUY}" target="_blank" rel="noopener">לרכישת הפונטים</a></p>
 <section class="ftest card">
  <div class="fntabs" role="tablist">${FONTS.map((f, i) => `<button type="button" role="tab" data-f="${f.id}" class="${i ? "" : "on"}" aria-selected="${!i}"><span style="font-family:${f.fam}">${f.n}</span><small><bdi>${f.en}</bdi>${f.ver ? ` · גרסה ${f.ver}` : ""}</small></button>`).join("")}</div>
  <label class="fl" for="ftxt">כתבו כאן</label>
  <textarea id="ftxt" rows="2" dir="rtl" spellcheck="false" style="font-family:Kishuf">עולם אחר</textarea>
  <div class="fctl"><label>גודל <input type="range" id="fsize" min="24" max="160" value="72"> <output id="fsizeo">72</output></label>
   <div class="fcol" role="group" aria-label="צבע">${["#e8c27a", "#ffffff", "#ff8a3c", "#9ad0ff", "#c9a8ff"].map((c, i) => `<button type="button" data-c="${c}" style="--c:${c}" class="${i ? "" : "on"}" aria-label="צבע ${i + 1}"></button>`).join("")}</div>
   <button type="button" class="btn ghost" id="fclear">ניקוי</button></div>
 </section>
 ${FONTS.map(f => `<section class="fsec${f.id === "kishuf" ? "" : " hide"}" id="fs-${f.id}"><div class="fhead"><div><div class="eyebrow">${f.en}</div><h2><span style="font-family:${f.fam}">${f.n}</span>${f.ver ? `<small class="fver">גרסה ${f.ver}</small>` : ""}</h2></div><div class="fbig" style="font-family:${f.fam}">${f.sample}</div></div>
  <p class="lead">${f.t}</p>${f.styles ? `<div class="fstyles" role="group" aria-label="סגנון">${f.styles.map(([fam, nm], i) => `<button type="button" data-fst="${fam}" data-ff="${f.id}" class="${fam === f.fam ? "on" : ""}" style="font-family:&quot;${fam}&quot;, &quot;${f.fam}&quot;">${nm}</button>`).join("")}</div>` : ""}${f.note ? `<p class="fnote">🎁 ${f.note} <a href="#books">לספרים</a></p>` : ""}
  <p><a class="btn fire" href="${FONT_BUY}" target="_blank" rel="noopener">לרכישת הפונט "${f.n}"</a></p>
  <div class="fabc" style="font-family:${f.fam}" dir="rtl">אבגדהוזחטיכלמנסעפצקרשת ךםןףץ 0123456789</div>
  <h3>הסמלים <small>לוחצים על סמל כדי להוסיף אותו לשדה הכתיבה.${f.id === "romantasy" ? " ב־Word: מקלידים את הקוד ולוחצים Alt+X." : " במקלדת – אותיות באנגלית."}</small></h3>
  <div class="fglyphs">${[...f.keys].map(k => `<button type="button" data-g="${k}" data-ff="${f.id}" title="${k.charCodeAt(0) > 0xdfff ? k.charCodeAt(0).toString(16).toUpperCase() : k}"><span style="font-family:${f.fam}">${k}</span><small>${k.charCodeAt(0) > 0xdfff ? k.charCodeAt(0).toString(16).toUpperCase() : k}</small></button>`).join("")}</div></section>`).join("")}
 </div></div>`;
let curFont = "kishuf";
const setFont = id => { curFont = id; document.querySelectorAll(".fsec").forEach(x => x.classList.toggle("hide", x.id !== "fs-" + id)); const f = FONTS.find(x => x.id === id); document.querySelectorAll(".fntabs button").forEach(b => { b.classList.toggle("on", b.dataset.f === id); b.setAttribute("aria-selected", b.dataset.f === id); }); const t = $("#ftxt"); if (t) t.style.fontFamily = f.fam; };
document.addEventListener("click", e => {
  const tb = e.target.closest(".fntabs button"); if (tb) return setFont(tb.dataset.f);
  const st = e.target.closest("[data-fst]"); if (st) { const sec = $("#fs-" + st.dataset.ff); sec.querySelectorAll("[data-fst]").forEach(b => b.classList.toggle("on", b === st)); const base = (FONTS.find(x => x.id === st.dataset.ff) || {}).fam, stack = `"${st.dataset.fst}", "${base}"`; sec.querySelectorAll(".fbig,.fabc").forEach(x => x.style.fontFamily = stack); if (curFont !== st.dataset.ff) setFont(st.dataset.ff); $("#ftxt").style.fontFamily = stack;
    if (document.fonts && document.fonts.load) document.fonts.load(`40px "${st.dataset.fst}"`, "אב").then(r => { if (!r.length) console.warn("font failed", st.dataset.fst); }).catch(() => {}); return; }
  const c = e.target.closest(".fcol button"); if (c) { document.querySelectorAll(".fcol button").forEach(b => b.classList.toggle("on", b === c)); $("#ftxt").style.color = c.dataset.c; return; }
  if (e.target.id === "fclear") { $("#ftxt").value = ""; $("#ftxt").focus(); return; }
  const g = e.target.closest("[data-g]"); if (g) { const t = $("#ftxt"); if (curFont !== g.dataset.ff) setFont(g.dataset.ff); const p = t.selectionStart ?? t.value.length; t.value = t.value.slice(0, p) + g.dataset.g + t.value.slice(t.selectionEnd ?? p); t.focus({ preventScroll: true }); t.selectionStart = t.selectionEnd = p + 1; g.classList.add("added"); setTimeout(() => g.classList.remove("added"), 500); }
});
document.addEventListener("input", e => { if (e.target.id === "fsize") { $("#ftxt").style.fontSize = e.target.value + "px"; $("#fsizeo").textContent = e.target.value; } });


R.contact = () => `<div class="band"><div class="wrap policy">${head("דניאל רימון", "יצירת קשר", "שאלה, בעיה עם הזמנה או פונט, או סתם מילה טובה – כתבו כאן.")}<div id="contactx"></div></div></div>`;

/* ---------- זכויות יוצרים ותנאי שימוש (נגיש רק מהקישור בתחתית העמוד) ---------- */
R.policy = () => `<div class="band"><div class="wrap policy">${head("עודכן לאחרונה: 6.12.2026", "תקנון ותנאי שימוש", "")}
 <section class="card"><p>ברוכים הבאים לאתר "סדרת עולם אחר" (להלן: "האתר"), המופעל על ידי דניאל רימון (להלן: "הנהלת האתר").</p>
  <p>השימוש באתר, בתכנים המוצגים בו, במשחקים ובשירותים הניתנים דרכו כפוף לתנאים המפורטים להלן. גלישה באתר ושימוש בו מהווים הסכמה מלאה לתנאים אלו. אם אינך מסכים לתנאים, אנא הימנע משימוש באתר.</p></section>
 <section class="card"><h3>1. כללי</h3><ul>
  <li>תנאי שימוש אלו מנוסחים בלשון זכר מטעמי נוחות בלבד, אך הם מתייחסים לכל המגדרים באופן שווה.</li>
  <li>הנהלת האתר שומרת לעצמה את הזכות לעדכן או לשנות את תנאי השימוש מעת לעת, ללא צורך במסירת הודעה מוקדמת. תאריך העדכון האחרון מופיע בראש העמוד.</li></ul></section>
 <section class="card"><h3>2. השימוש באתר והגבלות</h3><ul>
  <li>השימוש באתר ובמשחקים מותר למטרות חוקיות ופרטיות בלבד.</li>
  <li>חל איסור מוחלט לבצע באתר פעולות העלולות לשבש את פעילותו התקינה, לרבות הפעלת תוכנות אוטומטיות (כגון בוטים או זחלנים) לאיסוף מידע, פריצה למערכות האתר, ניסיון לשנות ניקוד או תוצאות במשחקים, או העלאת תכנים פוגעניים או בלתי חוקיים.</li>
  <li>בעת יצירת משתמש יש לבחור כינוי שאינו פוגעני ואינו מתחזה לאדם אחר. הנהלת האתר רשאית להסיר כינוי, תוצאה או משתמש שמפרים כלל זה.</li></ul></section>
 <section class="card"><h3>3. קניין רוחני וזכויות יוצרים</h3><ul>
  <li>כל הזכויות שמורות לדניאל רימון, ובהן: סדרת הספרים "עולם אחר" (הטקסטים, הדמויות, השמות, המקומות, המפות והאיורים); המשחקים באתר (טקס האש, חידון ליידי אוב ומסע אל ליל הסער); האתר עצמו, העיצוב, הקוד והתכנים שבו; והפונטים מבית RimonFX, ובהם "כישוף" ו"חלל".</li>
  <li>אין להעתיק, לשכפל, להפיץ, לפרסם או לעשות כל שימוש מסחרי בתכני האתר ללא קבלת אישור מראש ובכתב מדניאל רימון.</li></ul></section>
 <section class="card"><h3>4. רכישות, פונטים ומשלוחים</h3><ul>
  <li>רכישת הספרים והפונטים מתבצעת דרך אתר GROW, ובכפוף לתנאי השימוש שלו.</li>
  <li><b>פונטים:</b> לאחר התשלום הפונטים נשלחים למייל שנמסר ברכישה. השימוש בפונט כפוף לרישיון שנמסר עמו. במקרה שהפונט לא הגיע או של בעיה בהתקנה, ניתן ליצור קשר.</li>
  <li><b>ספרים:</b> משלוחים יוצאים ללקוח תוך שבוע מיום ההזמנה. ניתן גם לאסוף את הספרים בדוכנים ובמוקדי מכירה נוספים. מידע על מקומות ומועדים יפורסם באתר ובערוצי הסושיאל של הסדרה.</li>
  <li>מבצעים והטבות (כגון פונט במתנה) תקפים לתקופה שצוינה בהם בלבד, ועד גמר המלאי.</li></ul></section>
 <section class="card"><h3>5. הגבלת אחריות</h3><ul>
  <li>התכנים והמידע באתר ניתנים כמות שהם (AS-IS) למטרות מידע ובידור בלבד.</li>
  <li>הנהלת האתר אינה מתחייבת שהשירות באתר לא יופרע, יתנהל כסדרו ללא טעויות, או יהיה חסין מפני גישה בלתי מורשית או תקלות טכניות. ייתכן שניקוד, תגים או התקדמות במשחקים יאבדו עקב תקלה, ולא תינתן עליהם פיצוי.</li>
  <li>הנהלת האתר לא תישא באחריות לכל נזק, ישיר או עקיף, שייגרם למשתמש כתוצאה מהשימוש באתר או מהסתמכות על המידע המופיע בו.</li></ul></section>
 <section class="card"><h3>6. קישורים לאתרים חיצוניים</h3><ul>
  <li>האתר כולל קישורים לאתרים חיצוניים שאינם מופעלים על ידי הנהלת האתר, כגון אתר GROW לתשלום, יוטיוב, אינסטגרם, טיקטוק ופייסבוק.</li>
  <li>להנהלת האתר אין שליטה על אתרים אלו, והיא אינה אחראית לתוכנם, לאמינותם או למדיניות הפרטיות שלהם.</li></ul></section>
 <section class="card"><h3>7. פרטיות ואבטחת מידע</h3><ul>
  <li>הנהלת האתר מכבדת את פרטיות המשתמשים.</li>
  <li>בעת יצירת משתמש נאספים: כינוי, כתובת מייל, מגדר (לצורך פנייה), הדמות שנבחרה, הספרים שסומנו כנקראו, והתוצאות במשחקים.</li>
  <li>הכינוי, הדמות והניקוד מוצגים בטבלאות השיאים. כתובת המייל אינה מוצגת לאף אחד, אלא אם בחרת בפרופיל לאפשר לשחקנים אחרים לפנות אליך.</li>
  <li>המייל משמש לתשובה לפניות ששלחת, ולשליחת עדכון על הספר "ליל הסער" רק אם ביקשת זאת. המידע לא יימסר לצדדים שלישיים.</li>
  <li>ניתן לבקש מחיקה של המשתמש והמידע דרך טופס יצירת הקשר.</li></ul></section>
 <section class="card"><h3>8. דין וסמכות שיפוט</h3><ul>
  <li>על תקנון זה ועל השימוש באתר יחולו אך ורק דיני מדינת ישראל.</li>
  <li>סמכות השיפוט הבלעדית בכל סכסוך הנוגע לתקנון זה או לשימוש באתר תהיה נתונה לבתי המשפט המוסמכים בישראל.</li></ul></section>
 <section class="card"><h3>9. יצירת קשר</h3>
  <p>לכל שאלה או בירור בנוגע לתנאי השימוש, לרכישות או לבעיה באתר, ניתן לפנות דרך <a href="#contact">טופס יצירת הקשר</a> (קישור בתחתית כל עמוד).</p></section>
 <p class="note">© ${new Date().getFullYear()} דניאל רימון. כל הזכויות שמורות.</p>
</div></div>`;

/* ---------- ניתוב ---------- */
const views = ["portal", "books", "games", "fire", "quiz", "quest", "me", "map", "trees", "storm", "author", "updates", "fonts", "policy", "contact", "project", "press"];
const built = {};
function route() {
  document.body.classList.remove("qnoscroll"); const mo = document.getElementById("qmapov"); if (mo) mo.classList.add("hide");
  let v = (location.hash.slice(1) || "portal").split("/")[0];
  if (v === "project" && location.hash.split("/")[1] === "press") { history.replaceState(null, "", "#press"); v = "press"; }
  if (v === "kibbutz") { history.replaceState(null, "", "#map"); v = "map"; setTimeout(() => { const k = $("#citykib"); if (k) k.scrollIntoView({ behavior: "smooth" }); }, 300); }
  if (!views.includes(v)) v = "portal";
  document.querySelectorAll(".view").forEach(s => s.classList.toggle("on", s.id === "v-" + v));
  const nv = v === "fire" || v === "quiz" || v === "quest" || v === "me" ? "games" : v === "updates" ? "portal" : v === "project" ? "author" : v;
  document.querySelectorAll("#navlinks a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + nv));
  document.querySelectorAll("#tabbar a").forEach(a => a.classList.toggle("on", a.dataset.v.split(" ").includes(v)));
  if (window.R2 && R2[v]) $("#v-" + v).innerHTML = R2[v]();
  else if (R[v] && (!built[v] || v === "portal")) { $("#v-" + v).innerHTML = R[v](); built[v] = 1;
    if (v === "map") showCity("aviv"); if (v === "trees") drawTree(curFam); }
  if (v === "fire" && window.initFire) window.initFire();
  if (v === "quiz" && window.initQuiz) window.initQuiz();
  if (v === "quest" && window.initQuest) window.initQuest();
  if (v === "contact") { const cx = document.getElementById("contactx"); if (cx && window.contactBox) cx.innerHTML = contactBox(); }
  scrollTo(0, 0);
  if (v === "updates") { const id = location.hash.split("/")[1]; if (id) setTimeout(() => { const el = document.getElementById("upd-" + id); if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); el.classList.add("uhl"); } }, 250); }
  if (v === "portal" && !LS.get("welcomed", false)) {
    LS.set("welcomed", true);
    openModal(`<div style="text-align:center;padding:10px"><div class="eyebrow">השער נפתח</div><h1 style="color:var(--gold);font-size:clamp(40px,7vw,70px)">ברוכים הבאים לעולם אחר</h1>
     <p class="lead" style="margin:14px auto">"היה אמיץ, בטוח ומאמין." מכאן אפשר לחקור את מדינת ישראל החדשה, לבחור דמות, לשחק בטקס האש ולהתחרות בחידון של ליידי אוב.</p>
     <button class="btn fire" onclick="document.getElementById('modal').classList.add('hide')">להיכנס</button></div>`);
  }
}
document.addEventListener("click", e => {
  const o = e.target.closest("[data-open]"); if (o) $("#bk-" + o.dataset.open).classList.toggle("open");
});
addEventListener("hashchange", route);
window.route = route;
window.refreshPortal = () => { const el = $("#v-portal"); if (el && el.classList.contains("on")) el.innerHTML = R.portal(); };
route();
}

/* מצב משחק בטלפון: מסתירים את מסגרת האתר בזמן משחק */
window.gmodeSync = () => { const v = (location.hash.slice(1) || "portal").split("/")[0]; const on = innerWidth <= 760 && ((v === "fire" && !!document.querySelector("#stage.playing")) || (v === "quiz" && !!document.querySelector("#qc .qmeta")) || (v === "quest" && !!document.querySelector("#qscene .qloc"))); document.body.classList.toggle("gmode", on); };
new MutationObserver(() => gmodeSync()).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
addEventListener("resize", () => gmodeSync()); addEventListener("hashchange", () => setTimeout(gmodeSync, 50));

document.addEventListener("click", e => { const b = e.target.closest(".xtog"); if (!b) return; const t = document.getElementById(b.getAttribute("aria-controls")); if (!t) return;
  const open = t.hidden; t.hidden = !open; b.setAttribute("aria-expanded", open); b.textContent = open ? "✕ סגירת הקטע" : "📖 לקריאת הקטע"; b.classList.toggle("ghost", open); b.classList.toggle("fire", !open);
  if (!open) b.closest(".excerpt")?.scrollIntoView({ block: "nearest", behavior: "smooth" }); });
