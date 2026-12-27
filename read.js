/* ---------- קריאה באתר: הפרק הראשון של "טקס האש" ---------- */
(() => {
const $ = window.$, esc = window.esc, LS = window.LS || { get: (k, d) => d, set() {} };
const SIZES = [17, 19, 21, 24, 28];
let TXT = null, sz = Math.min(SIZES.length - 1, Math.max(0, +LS.get("rd_size", 1))), dark = !!LS.get("rd_dark", false);
const im = (n, alt, w, h, c = "") => `<img src="img/read/${n}.webp" alt="${esc(alt)}" width="${w}" height="${h}" class="${c}" loading="lazy">`;
const COURSES = [["עין־אופקים", "03", 148], ["עין־אגמים", "06", 162], ["עין־נחלים", "07", 161], ["עין־יערות", "08", 153], ["עין־חן", "11", 173]];
const DIM = { willow: [620, 758], spirit: [330, 903], river: [1200, 863] };
const block = x => typeof x === "string" ? `<p>${esc(x)}</p>`
  : x.hr ? `<div class="rdhr">${im("flames", "", 640, 151)}</div>`
  : x.s ? `<div class="rdsong">${x.s.map(l => `<div>${esc(l)}</div>`).join("")}</div>`
  : x.g ? `<div class="rdcourses">${COURSES.map(([n, k, h], i) => `<figure>${im("course" + (i + 1), "איור מסלול טקס האש בקיבוץ " + n, 1100, h)}<figcaption>טקס האש בקיבוץ ${n}, ${k}. מחוז מערב.</figcaption></figure>`).join("")}</div>`
  : `<figure class="rdfig${x.sm ? " sm" : ""} rd-${x.i}">${im(x.i, "איור: " + x.c, ...DIM[x.i])}<figcaption>${esc(x.c)}</figcaption></figure>`;
const buyBtns = () => { const L = (window.CONFIG && CONFIG.links.fire) || {}, p = (window.PRICES || {}).fire;
  return `${/^https:/.test(L.grow || "") ? `<a class="btn fire" href="${esc(L.grow)}" target="_blank" rel="noopener">לרכישת הספר${p ? ` ב־<bdi>${esc(p)} ₪</bdi>` : ""}</a>` : ""}${/^https:/.test(L.evrit || "") ? `<a class="btn ghost" href="${esc(L.evrit)}" target="_blank" rel="noopener">לרכישה בע-ברית</a>` : ""}`; };
const R_read = () => { setTimeout(load, 0); return `<div class="band"><div class="wrap rdwrap">
 <a class="wkback" href="#books">→ לכל הספרים</a>
 <div class="rdbar" role="group" aria-label="הגדרות קריאה"><b>טקס האש · פרק 1</b><span><button type="button" data-rd="-" aria-label="הקטנת הטקסט">א−</button><button type="button" data-rd="+" aria-label="הגדלת הטקסט">א+</button><button type="button" data-rd="bg" aria-pressed="${dark}">${dark ? "☀ רקע בהיר" : "🌙 רקע כהה"}</button></span><i id="rdprog"></i></div>
 <article class="rdpage${dark ? " dark" : ""}" id="rdpage" style="font-size:${SIZES[sz]}px">
  <header class="rdhead">${im("emblem", "סמל טקס האש: כוח, אומץ, ביטחון, אמונה", 700, 1116, "rdemb")}<h1>טקס האש</h1><p>דניאל רימון</p><small>ספר ראשון בסדרת עולם אחר · כ־25 דקות קריאה</small>
   <blockquote>מדוע היא שלחה אלינו מנהיג חזק ורב־עוצמה?<br>כי היינו חלשים ואבודים בחושך העולם,<br>וגיששנו את דרכנו בעלטה ובעיוורון מוחלט.<br>הרוח נשאה את מנהיגנו אלינו,<br>להושיענו ולהובילנו בדרך האור.</blockquote></header>
  <h2 class="rdch">${im("ch1", "פרק 1", 330, 428)}</h2><div id="rdtext"><p class="rdload">טוען את הפרק…</p></div></article>
 <section class="card rdend"><img src="img/book_fire.webp" alt="כריכת טקס האש" loading="lazy"><div><div class="eyebrow">סוף הפרק הראשון</div><h3>מה יקרה לקונלי בטקס האש?</h3><p>הסיפור ממשיך בספר המלא.</p><div class="rdbtns">${buyBtns()}</div>
  <p class="rdmore"><a href="#books">לכל ספרי הסדרה</a> · <a href="#map">למפת ישראל החדשה</a></p><div class="artshare"><a class="icbtn wa" href="https://wa.me/?text=${encodeURIComponent('הפרק הראשון של "טקס האש" לקריאה חופשית: https://danielrimon.github.io/another.world.book/#read')}" target="_blank" rel="noopener" title="שיתוף הפרק בוואטסאפ" aria-label="שיתוף הפרק בוואטסאפ">${(window.ICO || {}).chat || ""}</a></div><small>© דניאל רימון, 2022. עריכה: נורית שי. אין להעתיק או להפיץ ללא אישור.</small></div></section>
</div></div>`; };
async function load() {
  const el = $("#rdtext"); if (!el) return;
  try { if (!TXT) { const r = await fetch("read_fire1.json?v=1"); if (!r.ok) throw 0; TXT = await r.json(); } }
  catch (e) { el.innerHTML = `<p class="rdload">הפרק לא נטען. נסו לרענן את הדף.</p>`; return; }
  el.innerHTML = TXT.map(block).join("");
  const at = +LS.get("rd_at", 0); if (at > 3) { const b = document.createElement("button"); b.type = "button"; b.className = "btn fire rdres"; b.textContent = "להמשיך מהמקום שבו עצרתי"; b.onclick = () => { const p = $("#rdtext").children[at]; if (p) p.scrollIntoView({ behavior: "smooth", block: "center" }); b.remove(); }; const h = document.querySelector(".rdhead"); if (h) h.appendChild(b); }
  prog();
}
let tk = 0;
function prog() { const t = $("#rdtext"), i = $("#rdprog"); if (!t || !i || !t.offsetHeight) return; const r = t.getBoundingClientRect();
  i.style.width = Math.max(0, Math.min(100, (innerHeight * .6 - r.top) / r.height * 100)) + "%";
  if (r.top > 0) return; const k = [...t.children].findIndex(p => p.getBoundingClientRect().bottom > innerHeight * .4);
  LS.set("rd_at", k < 0 ? 0 : k); }
addEventListener("scroll", () => { if (!$("#rdprog") || tk) return; tk = setTimeout(() => { tk = 0; prog(); }, 200); }, { passive: true });
document.addEventListener("click", e => { const b = e.target.closest("[data-rd]"); if (!b) return; const p = $("#rdpage"), k = b.dataset.rd;
  if (k === "bg") { dark = !dark; LS.set("rd_dark", dark); p.classList.toggle("dark", dark); b.setAttribute("aria-pressed", dark); b.textContent = dark ? "☀ רקע בהיר" : "🌙 רקע כהה"; return; }
  sz = Math.min(SIZES.length - 1, Math.max(0, sz + (k === "+" ? 1 : -1))); LS.set("rd_size", sz); p.style.fontSize = SIZES[sz] + "px"; prog(); });
if (window.R2) window.R2.read = R_read;
if (location.hash.slice(1).split("/")[0] === "read" && $("#v-read")) $("#v-read").innerHTML = R_read();
})();
