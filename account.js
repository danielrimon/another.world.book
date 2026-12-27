/* ============ חשבון שחקן, מאגר דמויות, יתרונות, פרופיל, עדכונים ============ */
{
const $ = window.$, esc = window.esc, LS = window.LS;

/* ---------- יתרונות ---------- */
const PERK_TXT = {
  time: v => `+${v} שניות לשעון החול בטקס האש`, speed: v => `ריצה מהירה ב־${Math.round((v - 1) * 100)}%`,
  pen: v => `עונש קטן ב־${Math.round((1 - v) * 100)}% על כל פגיעה`, fireRes: v => v === 0 ? "חסינות מלאה לאש" : `חצי עונש מאש`,
  shield: v => v > 1 ? `${v} מגנים שסופגים פגיעות` : "מגן שסופג פגיעה אחת", climb: v => `טיפוס מהיר ב־${Math.round((1 - v) * 100)}%`,
  swing: v => `טבעות וגשרים מהירים ב־${Math.round((1 - v) * 100)}%`, jump: v => "קפיצה ארוכה יותר", duck: v => "זחילה ארוכה יותר",
  qtime: v => `+${v} שניות לכל שאלה בחידון`, hints: v => v > 1 ? `${v} רמזים נוספים בחידון` : "רמז נוסף בחידון",
  second: v => "ניסיון שני פעם אחת בחידון", streak: v => `בונוס רצף ×${v} בחידון`
};
const perkList = P => Object.entries(P || {}).map(([k, v]) => PERK_TXT[k] ? PERK_TXT[k](v) : "").filter(Boolean);

const UNIT_PERK = {
  "תופת": { jump: 1.35 }, "שנהב": { qtime: 4 }, "אפיק": { hints: 1 }, "נופים": { pen: .75 }, "כתר": { shield: 1 }, "לילך": { streak: 1.5 },
  "כידון": { duck: 1.35 }, "אומץ": { time: 10 }, "פטיש": { climb: .75 }, "להבה": { fireRes: .5 }, "מעוף": { speed: 1.06 }, "עוגן": { second: 1 },
  "קורנס": { swing: .75 }, "צדפים": { time: 5, qtime: 2 }
};
const FACTION = [
  { id: "west", n: "הפלג המערבי", city: "תל־אביב", flag: "img/flag_aviv.webp", lead: "אושר חן", P: { pen: .7 } },
  { id: "north", n: "הפלג הצפוני", city: "תל־חורף", flag: "img/flag_horef.webp", lead: "דובה מילק", P: { climb: .7 } },
  { id: "east", n: "הפלג המזרחי", city: "תל־סתיו", flag: "img/flag_stav.webp", lead: "אליאן גריטלין", P: { swing: .7, duck: 1.2 } },
  { id: "south", n: "הפלג הדרומי", city: "תל־קיץ", flag: "img/flag_kaits.webp", lead: "אלברט נאמן זמורה", P: { time: 12 } }
];
const CYCL = [
  { id: "earth", n: "מחזורית של אם האדמה", img: "img/av/earth.jpg", t: "מגדלת צמחים בנגיעה ושומרת על האיזון. בכל עולם, מי שיושבת בכינוס היא מחזורית של אם האדמה.", P: { time: 8 } },
  { id: "wind", n: "מחזורית של אם הרוח", img: "img/av/wind.jpg", t: "קלה כנוצה. אם הרוח לקחה אליה מחזורי אחד שקטע את מעגל חייו, והשאירה אחריו רק נוצה מכנפיו.", P: { speed: 1.08 } },
  { id: "firec", n: "מחזורית של האש", img: "img/av/firec.jpg", t: "האש היא הכוח היתום מאם. מי שנושאת אותה בכפות ידיה – האש אינה פוגעת בה.", P: { fireRes: 0 } },
  { id: "water", n: "מחזורית של אם המים", img: "img/av/water.jpg", t: "זורמת ומתחדשת, כמו המים עצמם. סבלנית מכולם – והזמן עובד לטובתה.", P: { qtime: 5 } }
];
const POWERS = [
  { re: /בדיד|לבד|נטיש|לאבד|אובדן/, n: "קריאת מחשבות", t: "לעולם לא תהיו לבד באמת – אתם שומעים את מחשבותיהם של אחרים.", P: { hints: 1, qtime: 3 } },
  { re: /מים|ים|טביע|גשם|שחי|נהר/, n: "שליטה במים", t: "מי שלמד לשלוט בפחד מהמים – המים מצייתים לו.", P: { second: 1, qtime: 2 } },
  { re: /(^|[\s,.])[בהמלוש]?אש($|[\s,.])|שריפ|נשרף|להבה|כוויה/, n: "שליטה באש", t: "הלהבות שמפחידות אותך ייכנעו לך.", P: { fireRes: 0 } },
  { re: /גובה|נפיל|ליפול|טיס|תהום/, n: "תעופה", t: "מי שמפחד ליפול – לומד לעוף.", P: { jump: 1.5 } },
  { re: /חושך|חשכה|לילה|צל|עלטה/, n: "ראיית לילה", t: "החושך כבר לא מסתיר ממך דבר.", P: { hints: 1, duck: 1.2 } },
  { re: /מוות|למות|מחל|דם|כאב/, n: "ריפוי עצמי", t: "הגוף שלך מתאחה מהר מכל פצע.", P: { shield: 2 } },
  { re: /כישלון|להיכשל|טעות|לטעות/, n: "עצירת הזמן", t: "רגע אחד של שקט, כשהכול קופא סביבך.", P: { time: 12 } },
  { re: /עכביש|נחש|כלב|חרק|חיה|חיות|עכבר/, n: "שליטה בחיות", t: "גם היצורים המפחידים מכולם מקשיבים לך.", P: { pen: .6 } },
  { re: /רעם|ברק|סער|רוח|סופה/, n: "שליטה ברוח", t: "הסערה כבר אינה מאיימת – היא נושאת אותך.", P: { speed: 1.1 } },
  { re: /שקר|אמת|לשקר|בגיד/, n: "ראיית האמת", t: "כמו שי דבראל – אי אפשר לשקר לך.", P: { hints: 2 } }
];
const powerFor = fear => { const f = String(fear || ""); const hit = POWERS.find(p => p.re.test(f)); if (hit) return hit; let h = 7; for (const c of f) h = (h * 31 + c.charCodeAt(0)) >>> 0; return POWERS[h % POWERS.length]; };
const GUARD_CITY = [["aviv", "תל־אביב – הכחולים"], ["stav", "תל־סתיו – הירוקים"], ["horef", "תל־חורף"], ["kaits", "תל־קיץ"], ["mashve", "תל־משווה"]];

const CR = n => (window.CREATURES || []).find(c => c.n.startsWith(n))?.t || "";
const AVATARS = [
  { id: "soldier_m", img: "img/av/soldier_m.jpg", n: "לוחם צי\"ח", side: "soldier", t: "לוחם בצבא ישראלי חזק – צבא ההגנה הלאומי. אחרי טקס האש, כל חניך מצטרף לאחת מ־14 היחידות. היחידה שתבחר תיתן לך יתרון משלה." },
  { id: "soldier_f", img: "img/av/soldier_f.jpg", n: "לוחמת צי\"ח", side: "soldier", t: "לוחמת בצבא ישראלי חזק. גם חניכות הקיבוצים עוברות את טקס האש ומתגייסות ליחידות. היחידה שתבחרי תיתן לך יתרון משלה." },
  { id: "rebel", img: "img/av/rebel.jpg", n: "מגן – לוחם המורדים", side: "rebel", t: "המורדים קוראים לעצמם \"המגינים\": מגן דוד על הדגל ותקווה ישנה בלב. בחרו פלג – כל פלג פועל אחרת ונותן יתרון אחר." },
  { id: "cyclical", book: "salt", img: "img/av/earth.jpg", n: "המחזוריים", side: "cyclical", t: CR("המחזוריים") + " בחרו מבין ארבע המחזוריות." },
  { id: "ruler", book: "sand", img: "img/av/ruler.jpg", n: "בני השליטים", side: "ruler", t: CR("בני השליטים") + " הכוח של בני השליטים נולד מהפחד הגדול ביותר שלהם – ספרו לנו ממה אתם מפחדים, ונגלה את הכוח שלכם." },
  { id: "guard", book: "sand", img: "img/av/guard.jpg", n: "שומר/ת הגלימות", side: "guard", t: CR("מסדר הגלימות") + " בחרו את העיר שעליה אתם שומרים.", P: { shield: 1 } },
  { id: "pirate", book: "salt", img: "img/av/pirate.jpg", n: "שודד/ת ים של \"הגאולה\"", t: CR("שודדי הים"), P: { speed: 1.04, pen: .85 } },
  { id: "wild_m", book: "sand", img: "img/av/wild_m.jpg", n: "איש פרא", t: CR("אנשי הפרא"), P: { pen: .6 } },
  { id: "wild_f", book: "sand", img: "img/av/wild_f.jpg", n: "אשת פרא", t: CR("אנשי הפרא"), P: { pen: .6 } },
  { id: "spirit", img: "img/av/spirit.jpg", n: "איש/אשת הרוח", t: "משרתי המקדשים של הרוח, בגלימות כהות ורקומות. הם מקבלים את העולים לרגל במקדש קול־רוח ממלמלים \"כוח, אומץ, ביטחון, אמונה\".", P: { qtime: 3, hints: 1 } },
  { id: "navigator", img: "img/av/navigator.jpg", n: "שומר/ת המגילות", t: "גרסה נוספת של משרתי הרוח: איש/אשת רוח שנושא/ת את המגילות העתיקות של המקדש ושומר/ת על הידע ועל הטקסים.", P: { second: 1 } },
  { id: "parade", book: "salt", img: "img/av/parade.jpg", n: "צועד/ת מצעד האסיף", t: "גלימה שחורה ומסכת גולגולת מעוטרת בעלים אדומים. במצעד אסור לדבר, ואסור להשאיר דבר מאחור.", P: { duck: 1.25, time: 4 } },
  /* דמויות נעולות – נפתחות בנקודות עולם */
  { id: "ladyov", book: "sand", img: "img/av/ladyov.jpg", n: "ליידי אוב", hidden: 1, npcs: ["ov"], lock: 2200, quest: 1, perfect: 1, t: "רואה עתידות ונסתרות מחומת רביבים. האבנים שלה לא משקרות.", P: { hints: 2, qtime: 5 } },
  { id: "delinda", book: "salt", img: "img/av/delinda.jpg", n: "דלינדה", hidden: 1, npcs: ["delinda"], lock: 2400, meet: "delinda", t: "מנהלת האחוזה המסתורית, נווטת שיודעת לחצות בין עולמות.", P: { second: 1, hints: 1, time: 8 } },
  { id: "storm", book: "salt", img: "img/av/storm.jpg", n: "הרוח הסוערת", lock: 3000, quest: 1, t: "מנהיגת מסדר הרוחות במקדש קול־רוח. מעטים ראו את פניה – ופחות מזה שרדו לספר.", P: { speed: 1.1, shield: 1, fireRes: .5, qtime: 4 } },
  { id: "dorian", book: "fire", img: "img/av/dorian.jpg", n: "דוריאן", hidden: 1, npcs: ["dorian"], loyReq: { reb_north: 6 }, lock: 2000, quest: 1, t: "קשת המורדים. בחור גבוה ששערו הכהה אסוף לאחור, יורה בקשת ארוכה מעץ מלח – ומדבר רק בשפת הסימנים. נפתח רק למי שהשלים את המסע אל ליל הסער וצבר 2000 נקודות עולם.", P: { speed: 1.08, pen: .7, second: 1 } },
  /* דמויות שנפתחות במסע – לפי נאמנות ומשימות */
  { id: "lucia", img: "img/npc/lucia.jpg", n: "לוסיה ברי גורן", hidden: 1, quest: 1, loyReq: { reb_west: 6 }, t: "מורדת מהפלג המערבי בתל־אביב. יודעת מי בבנק הכחול משתף פעולה עם המרד – ולא סומכת על אף אחד.", P: { hints: 1, second: 1 } },
  { id: "eliad", img: "img/npc/eliad.jpg", n: "אליעד גריטלין", hidden: 1, quest: 1, loyReq: { reb_east: 6 }, t: "בן הפלג המזרחי בתל־סתיו. מנומס, קר וחשדן – ומוביל רק את מי שהוכיח נאמנות אל המחבוא.", P: { speed: 1.03, hints: 1 } },
  { id: "rulergirl", img: "img/npc/rulergirl.jpg", n: "בת השליטים", quest: 1, npcs: ["ruler"], t: "עוד אחת מבני השליטים. הכוח שלה נולד מהפחד – וברק סגול מרצד בין אצבעותיה.", P: { time: 5, shield: 1 } },
  { id: "robestav", img: "img/npc/robe_stav.jpg", n: "שומר הגלימות של תל־סתיו", quest: 1, loyReq: { city_stav: 6 }, t: "מי שזכה לנאמנות מלאה של תל־סתיו מקבל גלימה ושריון משלו – ואת הזכות לשמור על היער.", P: { shield: 1, hints: 1 } },
  { id: "robeguard", img: "img/npc/hooded.jpg", n: "מבריחת הסחורות", hidden: 1, quest: 1, npcs: ["smugw"], loyReq: { reb_west: 6 }, t: "מעבירה סחורה בין המכולות של תל־אביב בלי לשאול את השומר, ועובדת עם המורדים. מי שזוכה באמון שלה – מקבל את הברדס.", P: { hints: 1, second: 1 } },
  { id: "almog", img: "img/npc/almog.jpg", n: "אלמוג קאי קדם", hidden: 1, quest: 1, loyReq: { zih_kai: 6 }, t: "מפקד הרציפים של תל־אביב ממשפחת קאי. אין כניסה לזרים – אלא אם הוא סומך עליך.", P: { time: 5, hints: 1 } },
  { id: "zeev", img: "img/npc/zeev.jpg", n: "זאב רודניק", hidden: 1, quest: 1, loyReq: { zih_rodnik: 6 }, t: "קצין צי\"ח ממשפחת רודניק, עם צלקת שמספרת סיפור משלה. מחפש מורדים בכל פינה.", P: { shield: 1, time: 5 } },
  { id: "hod", img: "img/npc/hod.jpg", n: "הוד כוכב", hidden: 1, quest: 1, loyReq: { zih_kochav: 6 }, t: "בעל החנות \"סולתה ושמנה\" ממשפחת כוכב. נותן את אמונו רק למי שהוכיח נאמנות למשפחה.", P: { hints: 2 } },
  { id: "author", img: "img/av/author.jpg", n: "דניאל רימון", owner: 1, t: "הסופר. מי שכתב את העולם הזה – ויודע איך הוא ייגמר.", P: { time: 15, shield: 2, hints: 2, second: 1 } }
];
window.AVATARS = AVATARS;
const AV = id => AVATARS.find(a => a.id === id) || AVATARS[0];

/* ---------- נקודות עולם ודרגות ---------- */
const RANKS = [[0, "טירון/ית"], [150, "חניך/ה"], [400, "לוחם/ת"], [800, "מפקד/ת"], [1400, "גיבור/ת"], [2200, "אגדה"]];
const xp = () => LS.get("xp", 0);
const rankOf = v => { let r = RANKS[0][1]; for (const [m, n] of RANKS) if (v >= m) r = n; return gx(r); };
window.addXP = (n, why) => {
  const before = xp(), after = before + Math.max(0, Math.round(n)); LS.set("xp", after);
  const newly = AVATARS.filter(a => a.lock && before < a.lock && after >= a.lock && unlocked(a));
  newly.forEach(a => toast("🔓", "דמות חדשה נפתחה!", a.n));
  syncProfile();
};
const toast = (ic, title, sub) => { const t = document.createElement("div"); t.className = "toast"; t.innerHTML = `<span class="ti">${ic}</span><div><b>${esc(title)}</b><br>${esc(sub)}</div>`; document.body.appendChild(t); requestAnimationFrame(() => t.classList.add("on")); setTimeout(() => { t.classList.remove("on"); setTimeout(() => t.remove(), 500); }, 3800); };
window.toast = toast;

/* ---------- חשבון ---------- */
let ACC = LS.get("acct", null);
const isOwner = { v: false };
(async () => { try { if (window.ANON) return; const u = window.claude && claude.use ? await claude.use("user") : null; isOwner.v = !!(u && await u.isOwner()); if (isOwner.v) document.dispatchEvent(new Event("owner-ready")); } catch (e) {} })();
window.getAccount = () => ACC;
/* התאמה לפי הספרים שהמשתמש סימן שקרא */
const BOOK_N = { fire: "טקס האש", sand: "החול זוכר", salt: "העיר ביער עצי המלח", storm: "ליל הסער" };
const BOOK_IMG = { fire: "img/book_fire.webp", sand: "img/book_sand.webp", salt: "img/book_salt.webp", storm: "img/card_storm.webp" };
window.ACC_READ = () => ACC ? (ACC.read || {}) : null;
window.readBooks = () => { const r = (ACC && ACC.read) || (draft && draft.read) || {}; return r; };
window.hasRead = k => !k || k === "storm" ? true : isOwner.v || !!readBooks()[k];
const bookOK = a => !a.book || hasRead(a.book);
const questDone = () => { const q = LS.get("quest", null); return !!(q && q.fin); };
const ovPerfect = () => !!(LS.get("badges", {}) || {}).quiz_perfect;
const metDelinda = () => { const q = LS.get("quest", null); return !!(q && q.done && ["r_q", "r_give", "r_msg"].some(k => q.done[k])); };
const LOYFULL = 6, qState = () => LS.get("quest", null) || {};
const loyOk = a => !a.loyReq || Object.entries(a.loyReq).every(([k, n]) => ((qState().loy || {})[k] || 0) >= n);
const npcDone = n => { const T = (window.QTASKS || []).filter(t => t.npc === n), d = qState().done || {}; return T.length > 0 && T.every(t => d[t.id] || t.branchOf); };
const npcOk = a => !a.npcs || a.npcs.every(npcDone);
const unlocked = a => a.owner ? isOwner.v : bookOK(a) && (!a.lock || xp() >= a.lock) && (!a.quest || questDone()) && (!a.meet || metDelinda()) && (!a.perfect || ovPerfect()) && loyOk(a) && npcOk(a);
window.questUnlocks = () => AVATARS.filter(a => (a.loyReq || a.npcs) && unlocked(a));
window.LOYFULL = LOYFULL;
/* בחירת ספרים עם עטיפות */
const bookPick = (pre, read) => `<div class="bpick">${BOOKS4.map(([k, n]) => `<label class="bpk${read && read[k] ? " on" : ""}"><input type="checkbox" data-${pre}="${k}" ${read && read[k] ? "checked" : ""}><img src="${BOOK_IMG[k]}" alt="" loading="lazy"><span>${n}</span><i>${read && read[k] ? "✓ קראתי" : "לא קראתי"}</i></label>`).join("")}</div>`;
document.addEventListener("change", e => { const c = e.target.closest(".bpk input"); if (!c) return; const l = c.closest(".bpk"); l.classList.toggle("on", c.checked); l.querySelector("i").textContent = c.checked ? "✓ קראתי" : "לא קראתי";
  if (c.dataset.rr !== undefined) { readDraft(); const g = document.querySelector("#v-games .avsec .avgrid"); if (g) g.outerHTML = gallery(draft?.avatar); } });
window.getPerks = () => {
  if (!ACC) return {};
  const a = AV(ACC.avatar), P = Object.assign({}, a.P || {});
  if (a.side === "soldier" && ACC.sub) Object.assign(P, UNIT_PERK[ACC.sub] || {});
  if (a.side === "rebel") Object.assign(P, (FACTION.find(f => f.id === ACC.sub) || {}).P || {});
  if (a.side === "cyclical") Object.assign(P, (CYCL.find(f => f.id === ACC.sub) || {}).P || {});
  if (a.side === "ruler") Object.assign(P, powerFor(ACC.fear).P);
  return P;
};
const avImg = () => { if (!ACC) return ""; const a = AV(ACC.avatar); return a.side === "cyclical" ? (CYCL.find(c => c.id === ACC.sub) || CYCL[0]).img : a.img; };
window.avImg = avImg; window.accAvatar = () => isOwner.v && (!ACC || ACC.avatar === "author") ? "author" : ACC ? ACC.avatar : "";
const fillContact = () => { const cx = document.getElementById("contactx"); if (cx) cx.innerHTML = contactBox(); };
setTimeout(fillContact, 0);
const TOPICS = [["fonts", "רכישת פונטים", "🔤"], ["books", "רכישת ספרים", "📚"], ["tech", "עזרה טכנית", "🛠️"], ["other", "אחר", "💬"]];
const topicOf = m => TOPICS.find(t => t[0] === m.topic) || TOPICS[3];
window.contactBox = () => {
  const guest = !ACC;
  return `<section class="contact card"><h3>יצירת קשר</h3>${guest ? `<p class="note">אפשר לפנות גם בלי הרשמה. הפרטים ישמשו רק כדי לחזור אליכם.</p>
   <div class="cguest"><label>שם<input id="c_name" maxlength="60" autocomplete="name"></label>
   <label>טלפון<input id="c_phone" type="tel" dir="ltr" maxlength="20" autocomplete="tel"></label>
   <label>מייל<input id="c_mail" type="email" dir="ltr" maxlength="80" autocomplete="email"></label></div>` : `<p class="note">ההודעה תישלח בשם ${esc(ACC.nick)}, והתשובה תגיע למייל ${esc(ACC.email || "")}.</p>`}
   <label>נושא הפנייה<select id="c_topic"><option value="">בחרו נושא</option>${TOPICS.map(([k, n]) => `<option value="${k}"${k === window._topic ? " selected" : ""}>${n}</option>`).join("")}</select></label>
   <label id="c_subw" hidden>על מה הפנייה?<input id="c_sub" maxlength="120" autocomplete="off"></label>
   <label>תוכן ההודעה<textarea id="c_body" rows="6" maxlength="3000"></textarea></label>
   <button class="btn fire" id="c_send" type="button">שליחה</button> <span class="note" id="c_ok" role="status"></span></section>`;
};
document.addEventListener("click", e => { const l = e.target.closest('a[href="#contact"]'); if (l) window._topic = l.dataset.topic || ""; }, true);
document.addEventListener("change", e => { if (e.target.id === "c_topic") $("#c_subw").hidden = e.target.value !== "other"; });
document.addEventListener("click", async e => {
  if (e.target.id !== "c_send") return;
  const topic = $("#c_topic").value, own = $("#c_sub").value.trim(), body = $("#c_body").value.trim(), ok = $("#c_ok");
  let who = null;
  if (!ACC) {
    who = { nick: $("#c_name").value.trim(), phone: $("#c_phone").value.trim(), mail: $("#c_mail").value.trim() };
    const bad = !who.nick ? ["c_name", "נא לכתוב שם."] : !/^[+\d][\d\s()-]*$/.test(who.phone) || who.phone.replace(/\D/g, "").length < 9 ? ["c_phone", "נא לכתוב מספר טלפון תקין."] : !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(who.mail) ? ["c_mail", "נא לכתוב מייל תקין."] : null;
    if (bad) { ok.textContent = bad[1]; $("#" + bad[0]).focus(); return; }
  }
  if (!topic) { ok.textContent = "נא לבחור נושא."; $("#c_topic").focus(); return; }
  if (topic === "other" && !own) { ok.textContent = "נא לכתוב על מה הפנייה."; $("#c_sub").focus(); return; }
  if (!body) { ok.textContent = "נא לכתוב את תוכן ההודעה."; $("#c_body").focus(); return; }
  const sub = topic === "other" ? own : topicOf({ topic })[1];
  if (!window.Store || !Store.ready) { ok.innerHTML = window.FBA ? "אין חיבור כרגע. נסו לרענן את הדף." : `כאן השליחה אפשרית רק למחוברים ל־Claude. אפשר לכתוב <a href="https://danielrimon.github.io/another.world.book/#contact" target="_blank" rel="noopener">באתר הראשי</a>.`; return; }
  e.target.disabled = true; ok.textContent = "שולח...";
  try { const ref = Store.db.doc("messages/" + Store.uid); const cur = await ref.get().catch(() => null); const prev = (cur && cur.exists && cur.data().list) || [];
    await ref.set({ nick: who ? who.nick : ACC.nick, mail: who ? who.mail : ACC.email || "", list: prev.concat(Object.assign({ at: new Date().toISOString(), topic, subject: sub, body }, who || {})).slice(-30) });
    $("#c_sub").value = ""; $("#c_body").value = ""; $("#c_topic").value = ""; $("#c_subw").hidden = true; ok.textContent = "ההודעה נשלחה ✓ דניאל יחזור אליך.";
  } catch (x) { ok.textContent = "השליחה נכשלה. נסו שוב."; }
  e.target.disabled = false;
}); window.accNick = () => (ACC && ACC.nick) || "";
const subText = A => {
  const a = AV(A.avatar);
  if (a.side === "soldier") return A.sub ? `יחידת ${A.sub}` : "";
  if (a.side === "rebel") { const f = FACTION.find(f => f.id === A.sub); return f ? `${f.n} · ${f.city}` : ""; }
  if (a.side === "cyclical") return (CYCL.find(c => c.id === A.sub) || {}).n || "";
  if (a.side === "ruler") return A.power ? `כוח: ${A.power}` : "";
  if (a.side === "guard") return (GUARD_CITY.find(c => c[0] === A.sub) || [, ""])[1];
  return "";
};
const saveAcc = a => {
  ACC = a; LS.set("acct", a);
  if (window.setPlayer) setPlayer({ name: a.nick, age: a.age || null, gender: a.gender, at: a.at });
  syncProfile(); refreshWho();
};
async function syncProfile() {
  const S = window.Store; if (!ACC || !S || !S.ready) return;
  try {
    const pub = { nick: ACC.nick, avatar: ACC.avatar, img: avImg(), side: AV(ACC.avatar).n, sub: subText(ACC), gender: ACC.gender, xp: xp(), read: ACC.read || {}, contact: !!ACC.allowContact, at: ACC.at };
    if (ACC.allowContact && /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(ACC.email || "")) pub.mail = ACC.email;
    await S.db.doc("players/" + S.uid).set(pub);
    await S.db.doc("contacts/" + S.uid).set({ email: ACC.email || "", nick: ACC.nick, news: !!ACC.newsletter, read: ACC.read || {}, at: ACC.at });
  } catch (e) {}
}
document.addEventListener("store-ready", syncProfile);
const refreshTab = () => { const t = $("#tabme"); if (!t) return; const img = ACC ? avImg() : isOwner.v ? "img/av/author.jpg" : ""; t.href = ACC || isOwner.v ? "#me" : "#signup"; t.querySelector(".tme").innerHTML = img ? `<img src="${img}" alt="">` : `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>`; t.lastElementChild.textContent = ACC ? "האזור שלי" : isOwner.v ? "לוח בקרה" : "הרשמה"; };
const refreshWho = () => { refreshTab(); const w = $("#whoami"); if (!w) return; w.innerHTML = ACC ? `<a href="#me" class="mechip" title="האזור האישי"><img src="${avImg()}" alt=""><span>${esc(ACC.nick)} · האזור שלי</span></a>` : isOwner.v ? `<a href="#me" class="mechip"><img src="img/av/author.jpg" alt=""><span>לוח הבקרה</span></a>` : `<a href="#signup" class="mechip"><span>הרשמה</span></a>`; };

/* בלוק חשבון בתוך המשחקים (מחליף את טופס השם) */
window.playerBlock = () => ACC
  ? `<div class="pblock acchip"><img src="${avImg()}" alt=""><div><b>${esc(ACC.nick)}</b> · ${esc(gx(AV(ACC.avatar).n))}${subText(ACC) ? ` · ${esc(subText(ACC))}` : ""}<br><small>${esc(perkList(getPerks()).join(" · ") || "ללא יתרון מיוחד")}</small></div><a href="#me" class="pchg">פרופיל</a></div>`
  : `<div class="pblock acchip need"><div><b>כדי לשחק צריך משתמש</b><br><small>בוחרים דמות, כינוי ויתרון – לוקח דקה.</small></div><a class="btn fire" href="#signup">להרשמה</a></div>`;
window.ensurePlayer = () => { if (ACC) return true; location.hash = "#games"; return false; };

/* ---------- בחירת דמות ---------- */
const hid = a => a.hidden && !unlocked(a);
const reqTxt = a => [a.quest ? "מסע" : "", a.npcs ? "משימות" : "", a.loyReq ? "נאמנות מלאה" : "", a.meet ? "פגישה" : "", a.perfect ? "חידון מושלם" : "", a.lock ? a.lock + " נק'" : ""].filter(Boolean).join(" + ");
const avCard = (a, sel) => { const ok = unlocked(a), h = hid(a); return `<button type="button" class="avc${sel === a.id ? " on" : ""}${ok ? "" : " locked"}${h ? " hid" : ""}" data-av="${a.id}"><img src="${a.img}" alt="${h ? "דמות נסתרת" : esc(a.n)}" loading="lazy"><b>${h ? "דמות נסתרת" : esc(gx(a.n))}</b>${!bookOK(a) ? `<i>📖 לקוראי ${BOOK_N[a.book]}</i>` : (a.lock || a.loyReq || a.npcs) ? `<i>${ok ? "🔓 נפתחה" : `🔒 ${reqTxt(a)}`}</i>` : a.owner ? `<i>✒️ הסופר בלבד</i>` : ""}</button>`; };
const gallery = sel => `<div class="avgrid">${AVATARS.filter(a => (!a.owner || isOwner.v) && !hid(a)).map(a => avCard(a, sel)).join("")}</div>`;
function aboutAvatar(id, pick) {
  if (window.MUS && MUS.track) { MUS.track.choose = "audio/choose.mp3"; if (MUS.want !== "choose" && MUS.want !== "create") MUS.play("choose"); }
  const a = AV(id), ok = unlocked(a);
  if (hid(a)) return openModal(`<div class="avabout"><img src="${a.img}" alt="" class="hidimg"><div><div class="eyebrow">דמות נסתרת</div><h3>מי זה?</h3><p>דמות מהעולם של הספרים. השם והסיפור שלה יתגלו רק כשהיא תיפתח.</p><p class="note">🗝 ${gx("השלם/השלימי")} את המסע אל ליל הסער, ${gx("בצע/בצעי")} בהצלחה את המשימות הקשורות אליה ו${gx("צבור/צברי")} נאמנות מלאה לצד שלה. בסוף המסע נספר לך אם נפתחה.</p></div></div>`);
  const extra = a.side === "cyclical" ? `<div class="subgrid">${CYCL.map(c => `<div class="subc"><img src="${c.img}" alt=""><b>${c.n}</b><p>${c.t}</p><small>${perkList(c.P).join(" · ")}</small></div>`).join("")}</div>` : "";
  openModal(`<div class="avabout"><img src="${a.img}" alt="${esc(a.n)}"><div><div class="eyebrow">${a.book && a.book !== "fire" ? `מתוך "${BOOK_N[a.book]}" · ` : ""}${a.lock ? (ok ? "דמות שנפתחה" : `נפתחת ${a.perfect ? "אחרי חידון מושלם, המסע אל ליל הסער וב־" : a.quest ? "אחרי המסע אל ליל הסער וב־" : a.meet ? "אחרי פגישה עם דלינדה במסע וב־" : "ב־"}${a.lock} נקודות עולם`) : "מאגר הדמויות"}</div><h3>${esc(gx(a.n))}</h3><p>${esc(gx(a.t))}</p>
    ${a.P ? `<div class="perks">${perkList(a.P).map(p => `<span>✦ ${esc(p)}</span>`).join("")}</div>` : a.side ? `<p class="note">היתרון נקבע לפי הבחירה הבאה.</p>` : ""}
    ${pick && ok ? `<button class="btn fire" data-pick="${a.id}">לבחור בדמות הזו</button>` : !ok ? (!bookOK(a) ? `<p class="note">📖 הדמות הזו מגיעה מ"${BOOK_N[a.book]}". ${gx("סמן/סמני")} שקראת את הספר ${ACC ? "באזור האישי" : "בטופס ההרשמה"} כדי לבחור בה.</p>` : `<p class="note">${a.quest && !questDone() ? gx("השלם/השלימי את המסע אל ליל הסער, ו") : ""}${a.perfect && !ovPerfect() ? gx("ענה/עני נכון על כל החידות של ליידי אוב ברצף, ") : ""}${a.meet && !metDelinda() ? gx("פגוש/פגשי את דלינדה באחוזת אגם האודם במסע (צריך דמות שנכנסת לאחוזה), ו") : ""}${a.loyReq && !loyOk(a) ? gx("צבור/צברי") + " נאמנות מלאה (" + LOYFULL + ") במסע לצד של הדמות הזו, ו" : ""}${a.npcs && !npcOk(a) ? gx("בצע/בצעי") + " בהצלחה את כל המשימות שלה במסע, ו" : ""}${a.lock ? gx("צבור/צברי") + " נקודות עולם במשחקים כדי לפתוח. יש לך " + xp() + "." : "זהו."}</p>`) : ""}</div></div>${extra}`);
}
/* בחירה משנית: יחידה / פלג / מחזורית / פחד / עיר */
function subPicker(id, done) {
  if (window.MUS && MUS.track) { MUS.track.create = "audio/create.mp3"; if (MUS.want !== "create") MUS.play("create"); }
  const a = AV(id);
  if (!a.side || a.side === undefined) return done({});
  if (a.side === "soldier") openModal(`<h3>בחירת יחידה בצי"ח</h3><p class="note">כל יחידה נותנת יתרון אחר במשחקים.</p><div class="unitpick">${UNITS.map(u => `<button type="button" class="upk" data-sub="${esc(u.n)}"><img src="${u.flag}" alt=""><div><b>יחידת ${esc(u.n)}</b><i>"${esc(u.m)}"</i><p>${esc(u.t)}</p><small>✦ ${esc(perkList(UNIT_PERK[u.n]).join(" · "))}</small></div></button>`).join("")}</div>`);
  if (a.side === "rebel") openModal(`<h3>באיזה פלג תילחמו?</h3><p class="note">ארבעת הפלגים, לפי דגלי הערים. כל פלג נותן יתרון אחר.</p><div class="unitpick">${FACTION.map(f => { const F = (window.FACTIONS || []).find(x => x.n === f.n) || {}; return `<button type="button" class="upk" data-sub="${f.id}"><img src="${f.flag}" alt=""><div><b>${f.n} · ${f.city}</b><i>בהנהגת ${esc(f.lead)}</i><p>${esc(F.t || "")}</p><small>✦ ${esc(perkList(f.P).join(" · "))}</small></div></button>`; }).join("")}</div>`);
  if (a.side === "cyclical") openModal(`<h3>איזו מחזורית?</h3><div class="unitpick">${CYCL.map(c => `<button type="button" class="upk tall" data-sub="${c.id}"><img src="${c.img}" alt=""><div><b>${c.n}</b><p>${c.t}</p><small>✦ ${perkList(c.P).join(" · ")}</small></div></button>`).join("")}</div>`);
  if (a.side === "guard") openModal(`<h3>על איזו עיר אתם שומרים?</h3><div class="unitpick">${GUARD_CITY.map(([id, n]) => `<button type="button" class="upk" data-sub="${id}"><img src="img/flag_${id}.webp" alt=""><div><b>${n}</b></div></button>`).join("")}</div>`);
  if (a.side === "ruler") {
    openModal(`<h3>מה הפחד הכי גדול שלך?</h3><p>${gx("בני השליטים לומדים לשלוט בפחד שלהם – ומשם נולד הכוח. כתוב/כתבי בכנות, והכוח שלך יתגלה.")}</p><textarea id="fearin" maxlength="160" rows="3" placeholder="למשל: שאשאר לבד, ליפול מגובה, החושך..."></textarea><div class="perr" id="fearerr"></div><button class="btn fire" id="fearok">לגלות את הכוח</button><div id="fearout"></div>`);
    $("#fearok").onclick = () => { const f = $("#fearin").value.trim(); if (f.length < 2) { $("#fearerr").textContent = "כתבו משהו קצר"; return; } const p = powerFor(f);
      $("#fearout").innerHTML = `<div class="power"><div class="eyebrow">הכוח שלך</div><h3>${p.n}</h3><p>${p.t}</p><small>✦ ${perkList(p.P).join(" · ")}</small><br><button class="btn fire" id="fearuse">זה הכוח שלי</button></div>`;
      $("#fearuse").onclick = () => done({ fear: f, power: p.n }); };
    return;
  }
  $("#mbody").querySelectorAll(".upk").forEach(b => b.onclick = () => done({ sub: b.dataset.sub }));
}

/* ---------- עמוד המשחקים + הרשמה ---------- */
let draft = null;
R_games = () => {
  const lb = ACC ? `<div class="accbar"><img src="${avImg()}" alt=""><div><div class="eyebrow">${gx("משחק/ת בתור")}</div><h3>${esc(ACC.nick)}</h3><p>${esc(gx(AV(ACC.avatar).n))}${subText(ACC) ? " · " + esc(subText(ACC)) : ""} · ${rankOf(xp())} · <b>${xp()}</b> נקודות עולם</p><small>${esc(perkList(getPerks()).join(" · "))}</small></div><a class="btn ghost" href="#me">הפרופיל שלי</a></div>` : "";
  return `<div class="band"><div class="wrap">${head("עולם אחר", "המשחקים", "בחרו משחק. כל משחק צובר נקודות עולם – הן פותחות דמויות מהספרים, ולכל דמות יתרון משלה.")}
  ${lb}
  <div class="gamecards"><a class="gcard wide" href="#quest" style="--bg:url(img/quest_cover.jpg)"><div><div class="eyebrow">חדש · משחק הרפתקה · 6 פרקים</div><h3 class="sr">מסע אל ליל הסער</h3><p>עלילה חדשה בעולם של הספרים: נוסעים בין תל־אביב, תל־סתיו והקיבוצים, פוגשים דמויות, פותרים חידות ואוספים חפצים לפני שהסערה מגיעה.</p><span class="btn fire">לצאת למסע</span></div></a><a class="gcard" href="#fire" style="--bg:url(img/fire_game.jpg)"><div><div class="eyebrow">משחק פעולה · 2 דקות</div><h3>משחק טקס האש</h3><p>30 מתקנים, ארבעה מחוזות, אתגר יומי ומסלולים קשים בארבעה מחוזות שפותחים, יחד עם המסע, קטע מ"ליל הסער".</p><span class="btn fire">לשחק</span></div></a>
   <a class="gcard" href="#quiz" style="--bg:url(img/ladyov.jpg)"><div><div class="eyebrow">חידון · 10 שאלות</div><h3>חידון ליידי אוב</h3><p>שאלות לפי ספר, שלוש רמות, ובסוף – נבואה אישית מהאבנים.</p><span class="btn fire">לשחק</span></div></a></div>
  ${ACC ? "" : `<div class="regwrap">`}${ACC ? "" : regForm()}
  <section class="avsec"><h2>מאגר הדמויות</h2><p class="lead">${ACC ? "לחצו על דמות כדי לקרוא עליה. דמויות מהספרים נפתחות בנקודות עולם." : "לחצו על דמות כדי לקרוא עליה ולבחור בה."}</p>${gallery(ACC ? ACC.avatar : draft?.avatar)}</section>${ACC ? "" : `</div>`}
  </div></div>`;
};
const R_signup = () => {
  if (ACC) return `<div class="band"><div class="wrap">${head("הרשמה", "כבר יש לך משתמש", "")}<div class="card signdone"><img src="${avImg()}" alt=""><div><h3>${esc(ACC.nick)}</h3><p>${window.FBA && FBA.email && FBA.email() ? `${gx("מחובר")} עם המייל <b dir="ltr">${esc(FBA.email())}</b>.` : window.FBA ? "אפשר להוסיף מייל וסיסמה באזור האישי, כדי להיכנס מכל מכשיר ולקבל פונטים." : ""}</p><p><a class="btn fire" href="#me">לאזור האישי</a> <a class="btn ghost" href="#games">למשחקים</a></p></div></div></div></div>`;
  return `<div class="band"><div class="wrap">${head("הצטרפות לעולם אחר", "הרשמה לאתר", "משתמש אחד לכל האתר: משחקים, טבלאות שיאים, הודעות לדניאל ופונטים להורדה.")}
  <p class="note signin">כבר ${gx("נרשמת")}? <a href="#me">לכניסה עם מייל וסיסמה</a></p>
  <div class="regwrap">${regForm()}<section class="avsec"><h2>בחירת דמות</h2><p class="lead">לחצו על דמות כדי לקרוא עליה ולבחור בה.</p>${gallery(draft?.avatar)}</section></div></div></div>`;
};
const regForm = () => `<section class="reg" id="reg"><div class="eyebrow">הרשמה</div><h2>יצירת משתמש</h2>
  <p>כדי לשחק ${gx("צריך/צריכה")} משתמש: כינוי לטבלת השיאים, מייל ודמות.</p>
  <form class="regf" onsubmit="return false">
   <label>כינוי<input id="r_nick" maxlength="24" autocomplete="nickname" value="${esc(draft?.nick || "")}"></label>
   <label>מייל<input id="r_mail" type="email" maxlength="80" autocomplete="email" value="${esc(draft?.email || "")}"></label>
   ${window.FBA ? `<label>סיסמה<input id="r_pass" type="password" minlength="6" autocomplete="new-password"></label><p class="note" style="margin:-4px 0 6px">לפחות 6 תווים. עם המייל והסיסמה נכנסים לאתר מכל מכשיר, וכך מקבלים גם פונטים להורדה.</p>` : ""}
   <div class="pg">${[["m", "זכר"], ["f", "נקבה"], ["x", "אחר"]].map(([v, l]) => `<label><input type="radio" name="r_g" value="${v}" ${(draft?.gender || "x") === v ? "checked" : ""}> ${l}</label>`).join("")}</div>
   <fieldset class="rbooks"><legend>אילו ספרים ${gx("קראת")}?</legend><p class="note">הדמויות והחידונים נפתחים לפי הספרים שקראתם – בלי ספוילרים.</p>${bookPick("rr", draft?.read)}</fieldset>
   <div class="chosen" id="r_av">${draft?.avatar ? chosenHtml(draft) : `<button type="button" class="chgo" id="r_toav">בחרו דמות ממאגר הדמויות</button>`}</div>
   <label class="consent"><input type="checkbox" id="r_ok"> ${gx("אני מסכים/מסכימה")} ליצור משתמש באתר. הכינוי, הדמות והניקוד יוצגו בטבלאות השיאים. המייל לא יוצג לאף אחד, אלא אם ${gx("אבחר/אבחר")} לאפשר הודעות בפרופיל.</label>
   <div class="perr" id="r_err" role="alert"></div>
   <button class="btn fire" id="r_go" type="button">יצירת המשתמש</button></form></section>`;
const chosenHtml = d => { const a = AV(d.avatar), tmp = ACC; ACC = d; const s = `<img src="${avImg()}" alt=""><div><b>${esc(gx(a.n))}</b>${subText(d) ? `<br><small>${esc(subText(d))}</small>` : ""}<br><small>✦ ${esc(perkList(getPerks()).join(" · ") || "")}</small></div>`; ACC = tmp; return s; };
const readDraft = () => { if (!$("#r_nick")) return; const rd = {}; document.querySelectorAll("[data-rr]").forEach(c => rd[c.dataset.rr] = c.checked); draft = Object.assign(draft || {}, { read: rd, nick: $("#r_nick").value.trim(), email: $("#r_mail").value.trim(), gender: (document.querySelector("input[name=r_g]:checked") || {}).value || "x" }); };

document.addEventListener("click", async e => {
  const c = e.target.closest(".avc"); if (c) { readDraft(); aboutAvatar(c.dataset.av, !!$("#reg") || !!$("#mepick")); return; }
  const p = e.target.closest("[data-pick]");
  if (p) {
    const id = p.dataset.pick;
    subPicker(id, sub => {
      $("#modal").classList.add("hide");
      if ($("#mepick") && ACC) { saveAcc(Object.assign({}, ACC, { avatar: id, sub: sub.sub || null, fear: sub.fear || null, power: sub.power || null })); route2(); return; }
      draft = Object.assign(draft || {}, { avatar: id, sub: sub.sub || null, fear: sub.fear || null, power: sub.power || null });
      const ch = $("#r_av"); if (ch) { ch.innerHTML = chosenHtml(draft); $("#reg").scrollIntoView({ behavior: "smooth", block: "center" }); }
    });
    if (!AV(id).side) { $("#modal").classList.add("hide"); }
    return;
  }
  if (e.target.id === "r_toav") { const s = document.querySelector(".avsec"); if (s) s.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (e.target.id === "r_go") {
    readDraft(); const d = draft || {};
    const err = !d.nick ? "נא לבחור כינוי" : !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(d.email || "") ? "נא לכתוב מייל תקין" : !d.avatar ? "נא לבחור דמות" : !unlocked(AV(d.avatar)) ? "הדמות שבחרת שייכת לספר שלא סימנת שקראת" : !$("#r_ok").checked ? "צריך לאשר את יצירת המשתמש" : "";
    const pw = $("#r_pass"), pv = pw ? pw.value : "", err2 = err || (pw && pv.length < 6 ? "הסיסמה צריכה להיות לפחות 6 תווים" : "");
    $("#r_err").textContent = err2; if (err2) return;
    if (pw && window.FBA) { const go = $("#r_go"); go.disabled = true; $("#r_err").textContent = "יוצר את החשבון...";
      try { await FBA.ready; if (!FBA.email()) await FBA.signUp(d.email, pv, d.nick); }
      catch (x) { go.disabled = false; const c = x && x.code; $("#r_err").innerHTML = c === "auth/email-already-in-use" || c === "auth/credential-already-in-use" ? `המייל הזה כבר רשום. <a href="#me">לכניסה עם מייל וסיסמה</a>` : c === "auth/invalid-email" ? "כתובת המייל לא תקינה." : c === "auth/weak-password" ? "הסיסמה חלשה מדי (לפחות 6 תווים)." : "ההרשמה נכשלה. נסו שוב."; return; } }
    saveAcc(Object.assign({ at: new Date().toISOString(), newsletter: false, allowContact: false }, d)); draft = null;
    toast("✨", "המשתמש נוצר!", "אפשר לשחק. בפרופיל אפשר להוסיף עוד פרטים.");
    if (location.hash.slice(1).split("/")[0] === "signup") location.hash = window._lastGame ? "#" + window._lastGame : "#me"; else route2(); scrollTo({ top: 0, behavior: "smooth" });
  }
});
const route2 = () => { const v = (location.hash.slice(1) || "portal").split("/")[0]; const el = $("#v-" + v); const other = { games: "signup", signup: "games" }[v]; if (other && $("#v-" + other)) $("#v-" + other).innerHTML = ""; if (el && R2[v]) el.innerHTML = R2[v](); refreshWho(); };

/* ---------- פרופיל ---------- */
const BOOKS4 = [["fire", "טקס האש"], ["sand", "החול זוכר"], ["salt", "העיר ביער עצי המלח"], ["storm", "ליל הסער"]];
const R_me = () => (isOwner.v ? adminPanel() : "") + (isOwner.v ? "" : memberCard()) + R_me0();
/* ---------- חשבון במייל וסיסמה + הורדת פונטים שנרכשו ---------- */
const fontName = id => { const f = (window.FONTS || []).find(x => x.id === id); return f ? f.n : id; };
const fontIds = () => (window.FONTS || []).filter(f => !f.soon).map(f => f.id);
const kb = n => n ? (n > 1e6 ? (n / 1e6).toFixed(1) + "MB" : Math.round(n / 1e3) + "KB") : "";
const memberCard = () => { setTimeout(loadMember, 0); return `<div class="band"><div class="wrap"><section class="card mbr" id="mbox"><h3>החשבון שלי והפונטים שלי</h3><p class="note">טוען...</p></section></div></div>`; };
async function loadMember() {
  const box = $("#mbox"); if (!box) return;
  if (!window.FBA) { box.innerHTML = `<h3>הפונטים שלי</h3><p>הורדת פונטים שרכשת זמינה <a href="https://danielrimon.github.io/another.world.book/#me" target="_blank" rel="noopener">באתר הראשי</a>, אחרי הרשמה עם מייל וסיסמה.</p>`; return; }
  await FBA.ready; const mail = FBA.email();
  if (!mail) { box.innerHTML = `<h3>כניסה לחשבון</h3>
    <form class="mef mbf" onsubmit="return false"><label>מייל<input id="mb_mail" type="email" autocomplete="username" maxlength="80"></label>
    <label>סיסמה<input id="mb_pass" type="password" autocomplete="current-password" minlength="6"></label>
    <div class="mbb"><button class="btn fire" type="button" data-mb="in">כניסה</button><button class="plink" type="button" data-mb="reset">שכחתי סיסמה</button></div>
    <p class="note" id="mb_err"></p>${ACC ? `<p class="mbnew">עדיין אין לך סיסמה? אפשר לכתוב למעלה מייל וסיסמה חדשה (לפחות 6 תווים) <button class="plink" type="button" data-mb="up">ולפתוח חשבון</button>. ההתקדמות במשחקים נשמרת.</p>` : `<p class="mbnew">עדיין אין לך חשבון? <a href="#signup">להרשמה</a></p>`}</form>`; return; }
  box.innerHTML = `<div class="ph2"><h3>הפונטים שלי</h3><div class="note">${gx("מחובר")} כ־<b dir="ltr">${esc(mail)}</b> · <button class="plink" type="button" data-mb="out">יציאה</button></div></div><div id="mb_fonts"><p class="note">טוען...</p></div>`;
  const out = $("#mb_fonts");
  try { const my = [...new Set([...(window.freeFonts ? freeFonts() : []), ...(await FBA.myFonts().catch(() => []))])];
    if (!my.length) { out.innerHTML = `<p>עדיין אין פונטים להורדה. אחרי רכישה, דניאל יפתח לך את ההורדה כאן.${window.ilDay && ilDay() < "2026-12-18" ? ' ב־18.12 ייפתח כאן גם הפונט "בוטני" במתנה, עד 19.12.' : ""} <a href="#fonts">לעמוד הפונטים</a></p>`; return; }
    const L = await Promise.all(my.map(async id => [id, await FBA.index(id).catch(() => [])]));
    out.innerHTML = L.map(([id, files]) => `<div class="mbfont"><b style="font-family:${esc(((window.FONTS || []).find(f => f.id === id) || {}).fam || "inherit")}">${esc(fontName(id))}</b><div>${files.length ? files.map(f => `<button class="btn ghost" type="button" data-mbdl="${esc(f.id)}" data-mbname="${esc(f.name)}" data-mbch="${f.chunks || 1}">⬇ ${esc(f.name)} <small>${kb(f.size)}</small></button>`).join("") : `<span class="note">הקבצים יעלו בקרוב.</span>`}</div></div>`).join("")
      + `<p class="note">הפונטים מיועדים לשימוש האישי שלך לפי תנאי הרישיון. אין להעביר את הקבצים הלאה.</p>`;
  } catch (e) { console.error("mb", e); out.innerHTML = `<p class="note">טעינת הפונטים נכשלה. נסו לרענן.</p>`; }
}
const fontAdmin = () => window.FBA ? `<ol class="asteps"><li>מעלים את קובצי הפונט (עד 30MB לקובץ; קובץ גדול נשמר בחלקים).</li><li>מסמנים לכל משתמש רשום אילו פונטים פתוחים לו. הסימון נשמר מיד.</li><li>המשתמש רואה את כפתורי ההורדה באזור האישי שלו.</li></ol><h4>קבצים להורדה</h4><div id="fa_files"><p class="note">טוען...</p></div><h4>משתמשים רשומים במייל</h4><div class="atable" id="fa_users"><p class="note">טוען...</p></div>` : "";
async function loadFontAdmin() {
  if (!window.FBA || !$("#fa_files")) return;
  try {
    const idx = await Promise.all((window.FONTS || []).map(f => f.id).map(async id => [id, await FBA.index(id)]));
    $("#fa_files").innerHTML = idx.map(([id, files]) => `<div class="fafont"><b>${esc(fontName(id))}</b>${((window.FONTS || []).find(f => f.id === id) || {}).soon ? ' <small class="fasoon">בקרוב · עוד לא פתוח למשתמשים</small>' : ""} ${files.map(f => `<span class="fachip">${esc(f.name)} <small>${kb(f.size)}</small> <button type="button" data-fadel="${esc(f.id)}" data-faf="${id}" title="מחיקה" aria-label="מחיקת ${esc(f.name)}">✕</button></span>`).join("") || `<span class="note">אין קבצים</span>`}
      <label class="btn ghost faup">+ העלאת ZIP או קבצים<input type="file" multiple class="favh" data-faup="${id}" aria-label="העלאת קבצים לפונט ${esc(fontName(id))}"></label></div>`).join("");
    const [mem, gr] = await Promise.all([FBA.members(), FBA.grants()]); aBadge("fonts", mem.length);
    mem.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    const early = mem.filter(m => m.at && String(m.at) < "2026-12-19T22:00" && !(gr[m.id] || []).includes("botany"));
    window._faEarly = early.map(m => [m.id, gr[m.id] || []]);
    $("#fa_users").innerHTML = (early.length ? `<div class="fabulk"><p><b>🎁 בוטני לנרשמי יום ההולדת:</b> ${early.length} ${early.length === 1 ? "משתמש נרשם" : "משתמשים נרשמו"} עד 19.12 ועדיין אין להם את בוטני לצמיתות. בלחיצה אחת הפונט ייפתח להם להורדה גם אחרי שהמתנה הסתיימה.</p><button type="button" class="btn fire" id="fa_bulk">לפתוח את בוטני ל־${early.length} הנרשמים</button></div>` : "") + (mem.length ? `<table><thead><tr><th>מייל</th><th>נרשם</th>${fontIds().map(id => `<th>${esc(fontName(id))}</th>`).join("")}</tr></thead><tbody>${mem.map(m => `<tr><td dir="ltr">${esc(m.email || "")} <button type="button" class="plink" data-fareset="${esc(m.email || "")}" title="שליחת מייל לאיפוס סיסמה">איפוס סיסמה</button></td><td>${fmtWhen({ at: m.at })}</td>${fontIds().map(id => `<td><input type="checkbox" aria-label="${esc(fontName(id))} עבור ${esc(m.email || "")}" data-fag="${esc(m.id)}" value="${id}" ${(gr[m.id] || []).includes(id) ? "checked" : ""}></td>`).join("")}</tr>`).join("")}</tbody></table>` : `<p class="note" style="padding:10px">עדיין אין משתמשים רשומים במייל.</p>`);
  } catch (e) { $("#fa_files").innerHTML = `<p class="note">טעינה נכשלה. צריך לעדכן את חוקי Firestore (הקובץ firestore.rules).</p>`; }
}
document.addEventListener("keydown", e => { if (e.key === "Enter" && (e.target.id === "mb_mail" || e.target.id === "mb_pass")) { e.preventDefault(); const b = document.querySelector('[data-mb="in"]'); if (b) b.click(); } });
document.addEventListener("change", async e => {
  const up = e.target.closest("[data-faup]"), g = e.target.closest("[data-fag]");
  if (up && isOwner.v) { const fid = up.dataset.faup, lab = up.parentElement; lab.firstChild.textContent = "מעלה... ";
    for (const f of up.files) { try { await FBA.upload(fid, f, (i, n) => { lab.firstChild.textContent = n > 1 ? `מעלה ${f.name} (${i}/${n})... ` : `מעלה ${f.name}... `; }); } catch (x) { alert(x && x.message === "big" ? `${f.name}: הקובץ גדול מ־30MB` : `${f.name}: ההעלאה נכשלה`); } }
    loadFontAdmin(); }
  if (g && isOwner.v) { const id = g.dataset.fag, fonts = [...document.querySelectorAll(`[data-fag="${CSS.escape(id)}"]`)].filter(x => x.checked).map(x => x.value);
    g.disabled = true; try { await FBA.setGrant(id, fonts); } catch (x) { g.checked = !g.checked; } g.disabled = false; }
});
document.addEventListener("click", async e => {
  if (e.target.id === "fa_bulk" && window.FBA && isOwner.v) { const b = e.target, L = window._faEarly || []; b.disabled = true; let ok = 0;
    for (const [id, f] of L) { try { await FBA.setGrant(id, [...new Set([...f, "botany"])]); ok++; b.textContent = `פותח... ${ok}/${L.length}`; } catch (x) {} }
    b.textContent = ok === L.length ? `נפתח ל־${ok} משתמשים ✓` : `נפתח ל־${ok} מתוך ${L.length}. נסו שוב בשביל השאר.`; setTimeout(loadFontAdmin, 1500); return; }
  const rs = e.target.closest("[data-fareset]"); if (rs && window.FBA && isOwner.v) { if (!rs.dataset.sure) { rs.dataset.sure = 1; rs.textContent = "לשלוח מייל איפוס?"; return; } try { await FBA.reset(rs.dataset.fareset); rs.textContent = "נשלח ✓"; } catch (x) { rs.textContent = "השליחה נכשלה"; } rs.disabled = true; return; }
  const b = e.target.closest("[data-mb],[data-mbdl],[data-fadel]"); if (!b || !window.FBA) return;
  if (b.dataset.fadel && isOwner.v) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "למחוק?"; return; } await FBA.remove(b.dataset.faf, b.dataset.fadel).catch(() => {}); loadFontAdmin(); return; }
  if (b.dataset.mbdl) { const t = b.innerHTML; b.textContent = "מוריד..."; try { await FBA.download(b.dataset.mbdl, b.dataset.mbname, +b.dataset.mbch || 1); b.innerHTML = t; } catch (x) { b.textContent = "ההורדה נכשלה"; } return; }
  const k = b.dataset.mb, err = $("#mb_err"), m = ($("#mb_mail") || {}).value, p = ($("#mb_pass") || {}).value;
  const msg = c => ({ "auth/email-already-in-use": "המייל הזה כבר רשום. אפשר להיכנס או לאפס סיסמה.", "auth/credential-already-in-use": "המייל הזה כבר רשום. אפשר להיכנס.", "auth/invalid-email": "כתובת המייל לא תקינה.", "auth/weak-password": "הסיסמה קצרה מדי (לפחות 6 תווים).", "auth/invalid-credential": "המייל או הסיסמה לא נכונים.", "auth/wrong-password": "המייל או הסיסמה לא נכונים.", "auth/user-not-found": "אין חשבון עם המייל הזה.", "auth/too-many-requests": "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות." })[c] || "משהו השתבש. נסו שוב.";
  try {
    if (k === "out") { await FBA.signOut(); location.reload(); return; }
    if (k === "reset") { if (!m) { err.textContent = "כתבו קודם את המייל."; return; } await FBA.reset(m.trim()); err.textContent = "נשלח מייל לאיפוס הסיסמה."; return; }
    if (!m || !p) { err.textContent = "צריך מייל וסיסמה."; return; }
    err.textContent = k === "up" ? "נרשם..." : "מתחבר...";
    if (k === "up") await FBA.signUp(m.trim(), p, ACC ? ACC.nick : ""); else await FBA.signIn(m.trim(), p);
    location.reload();
  } catch (x) { err.textContent = msg(x && x.code); }
});
const ATABS = () => [["over", "📊", "סקירה"], ["users", "👥", "נרשמים"], ["msgs", "✉️", "הודעות"]].concat(window.FBA ? [["fonts", "🔤", "פונטים"]] : []).concat([["upd", "📢", "עדכונים"], ["set", "⚙️", "הגדרות"]]);
const aTab = () => { const t = sessionStorage.getItem("atab") || "over"; return ATABS().some(x => x[0] === t) ? t : "over"; };
/* ---------- הגדרות: לשוניות משנה ---------- */
const SSUB = [["site", "📣 באנרים והודעות"], ["books", "📚 ספרים ופונטים"], ["links", "🔗 רשתות"], ["mail", "✉️ דיוור למיילים"], ["view", "👁 תצוגה"]];
const ssCur = () => { const v = LS.get("ssub", "site"); return SSUB.some(s => s[0] === v) ? v : "site"; };
const setWrap = viewCard => `<div class="setwrap" data-on="${ssCur()}"><nav class="ssub" role="tablist" aria-label="קטגוריות הגדרות">${SSUB.map(([k, n]) => `<button type="button" role="tab" data-ss="${k}" aria-selected="${k === ssCur()}">${n}</button>`).join("")}</nav>
  <p class="note ssnote">שינויים בבאנרים, בספרים ובקישורים נשמרים במאגר ומופיעים לכל המבקרים מיד אחרי השמירה.</p>${cfgForm()}${mailForm()}${viewCard}</div>`;
document.addEventListener("click", e => { const t = e.target.closest("[data-ss]"); if (!t) return; LS.set("ssub", t.dataset.ss); const w = t.closest(".setwrap"); w.dataset.on = t.dataset.ss; w.querySelectorAll("[data-ss]").forEach(x => x.setAttribute("aria-selected", x === t)); if (t.dataset.ss === "mail") mailRecips(); });
/* ---------- דיוור: מייל מעוצב לנרשמים (נשלח דרך Gmail / תוכנת המייל) ---------- */
const SITE_URL = "https://danielrimon.github.io/another.world.book/";
const MIMGS = [["", "בחירת תמונה מהאתר…"], ["img/book_fire.webp", "טקס האש – כריכה"], ["img/book_sand.webp", "החול זוכר – כריכה"], ["img/book_salt.webp", "העיר ביער עצי המלח – כריכה"], ["img/card_storm.webp", "ליל הסער"], ["img/daniel_new.jpg", "דניאל רימון"], ["img/quest_cover.jpg", "מסע אל ליל הסער – המשחק"], ["img/parade_mask.jpg", "מסכת מצעד האסיף"], ["img/tamap.jpg", "מפת תל־אביב"]];
const absImg = u => /^https:\/\//.test(u) ? u : /^img\//.test(u) ? SITE_URL + u : "";
let MD = Object.assign({ to: "news", subj: "", title: "", sub: "", body: "", cover: "", gal: [], links: [["", ""], ["", ""]], tags: "", sel: [], extra: "" }, LS.get("maildraft", null) || {});
if (!Array.isArray(MD.gal)) MD.gal = [];
const mailForm = () => `<div class="mailf" data-sg="mail">
  <div class="card"><h4>1. למי לשלוח?</h4>
   <div class="mto">${[["news", "מי שביקש עדכונים"], ["all", "כל הנרשמים"], ["pick", "בחירה ידנית"]].map(([k, n]) => `<label class="cchk"><input type="radio" name="m_to" value="${k}" ${MD.to === k ? "checked" : ""}> ${n}</label>`).join("")}</div>
   <div id="m_pick" ${MD.to === "pick" ? "" : "hidden"}><input id="m_q" type="search" placeholder="🔍 חיפוש לפי כינוי או מייל"><div class="mlist" id="m_list"><p class="note">טוען את רשימת הנרשמים…</p></div></div>
   <label>מיילים נוספים (לא חובה, מופרדים בפסיק)<input id="m_extra" type="text" dir="ltr" value="${esc(MD.extra || "")}"></label>
   <p class="note" id="m_cnt"></p></div>
  <div class="card"><h4>2. התוכן</h4>
   <label>נושא המייל (מה שרואים בתיבת הדואר)<input id="m_subj" maxlength="120" value="${esc(MD.subj)}"></label>
   <label>כותרת<input id="m_title" maxlength="100" value="${esc(MD.title || "")}" placeholder="ריק = כמו נושא המייל"></label>
   <label>כותרת משנה<input id="m_sub" maxlength="160" value="${esc(MD.sub || "")}"></label>
   <div class="mimgbox"><b>תמונת נושא</b> <span class="note">(מופיעה בראש המייל)</span>
    <div class="prow"><label>העלאה מהמחשב<input id="m_cf" type="file" accept="image/*"></label><label>או מהאתר<select data-mpick="cover">${MIMGS.map(([v, n]) => `<option value="${v}">${n}</option>`).join("")}</select></label></div>
    <div class="mthumbs" id="m_cov"></div></div>
   <label>טקסט (שורה ריקה = פסקה חדשה. קישורים שמתחילים ב־https הופכים ללחיצים)<textarea id="m_body" rows="7">${esc(MD.body)}</textarea></label>
   <div class="mimgbox"><b>תמונות נוספות</b> <span class="note">(בסוף המייל, עד 4)</span>
    <div class="prow"><label>העלאה מהמחשב<input id="m_gf" type="file" accept="image/*" multiple></label><label>או מהאתר<select data-mpick="gal">${MIMGS.map(([v, n]) => `<option value="${v}">${n}</option>`).join("")}</select></label></div>
    <div class="mthumbs" id="m_gal"></div></div>
   ${[0, 1].map(i => `<div class="prow"><label>כפתור ${i + 1} – טקסט<input id="m_lt${i}" maxlength="40" value="${esc((MD.links[i] || [])[0] || "")}" placeholder="${i ? "לעמוד הספרים" : "להזמנה מוקדמת"}"></label><label>קישור<input id="m_lu${i}" type="url" dir="ltr" value="${esc((MD.links[i] || [])[1] || "")}"></label></div>`).join("")}
   <label>תגיות (מופרדות בפסיק)<input id="m_tags" value="${esc(MD.tags)}" placeholder="עולם אחר, ליל הסער"></label>
   <p class="note">בתחתית המייל מתווספים לבד קישורים לאתר, לפייסבוק, לאינסטגרם ולטיקטוק. תמונות שמעלים מהמחשב נכנסות למייל כשמדביקים אותו ב־Gmail.</p></div>
  <div class="card"><h4>3. תצוגה מקדימה</h4><div class="mprev" id="m_prev"></div></div>
  <div class="card"><h4>4. שליחה</h4>
   <ol class="msteps"><li>לוחצים <b>"העתקת המייל המעוצב"</b>.</li><li>לוחצים <b>"פתיחה ב־Gmail"</b> – נפתחת טיוטה עם הנמענים (בהעתק מוסתר, כך שאף נמען לא רואה את האחרים) ועם הנושא.</li><li>מדביקים בגוף המייל (Ctrl+V) ושולחים.</li></ol>
   <div class="mbtns"><button class="btn fire" type="button" id="m_copy">📋 העתקת המייל המעוצב</button><button class="btn fire" type="button" id="m_gmail">✉️ פתיחה ב־Gmail</button><button class="btn ghost" type="button" id="m_mailto">פתיחה בתוכנת המייל</button><button class="btn ghost" type="button" id="m_rc">📋 העתקת רשימת הנמענים</button></div>
   <p class="note" id="m_ok" role="status"></p></div></div>`;
const mRead = () => { if (!$("#m_subj")) return MD; const v = id => ($("#" + id) || {}).value || "";
  MD = Object.assign(MD, { to: (document.querySelector("input[name=m_to]:checked") || {}).value || "news", subj: v("m_subj").trim(), title: v("m_title").trim(), sub: v("m_sub").trim(), body: v("m_body"), links: [[v("m_lt0").trim(), v("m_lu0").trim()], [v("m_lt1").trim(), v("m_lu1").trim()]], tags: v("m_tags"), extra: v("m_extra"),
    sel: MD.to === "pick" || (document.querySelector("input[name=m_to]:checked") || {}).value === "pick" ? [...document.querySelectorAll("[data-msel]:checked")].map(c => c.dataset.msel) : MD.sel });
  try { LS.set("maildraft", MD); } catch (x) { try { LS.set("maildraft", Object.assign({}, MD, { cover: /^data:/.test(MD.cover) ? "" : MD.cover, gal: MD.gal.filter(g => !/^data:/.test(g)) })); } catch (y) {} } return MD; };
const mImgSrc = u => /^data:image\//.test(u) ? u : absImg(u);
const mThumbs = () => { const c = $("#m_cov"), g = $("#m_gal"); if (!c) return; const T = (u, k) => `<span><img src="${esc(/^img\//.test(u) ? u : mImgSrc(u))}" alt=""><button type="button" data-mx="${k}" aria-label="הסרת התמונה">✕</button></span>`;
  c.innerHTML = MD.cover ? T(MD.cover, "c") : ""; g.innerHTML = MD.gal.map((u, i) => T(u, i)).join(""); };
const toData = f => new Promise(res => imgSmall(f).then(s => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(""); r.readAsDataURL(s); }));
const mOk = e => /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(e || "");
const mAll = () => { const seen = {}; return (ADMIN.rows || []).filter(r => mOk(r.email)).filter(r => { const k = r.email.toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; }); };
const mRecipients = () => { const d = MD, base = d.to === "all" ? mAll().map(r => r.email) : d.to === "news" ? mAll().filter(r => r.news).map(r => r.email) : (d.sel || []); const extra = String(d.extra || "").split(/[,;\s]+/).filter(mOk);
  const s = {}; return base.concat(extra).filter(x => { const k = x.toLowerCase(); if (s[k]) return false; s[k] = 1; return true; }); };
function mailRecips() { const L = $("#m_list"); if (!L) return; if (!ADMIN.rows) { L.innerHTML = `<p class="note">רשימת הנרשמים נטענת בלשונית "נרשמים". פתחו אותה פעם אחת וחזרו לכאן.</p>`; if (window.loadAdmin) loadAdmin().then(() => mailRecips()); mUpd(); return; }
  const q = (($("#m_q") || {}).value || "").trim().toLowerCase(), sel = new Set(MD.sel || []);
  L.innerHTML = mAll().filter(r => !q || (r.email + " " + (r.nick || r.p.nick || "")).toLowerCase().includes(q)).map(r => `<label class="cchk"><input type="checkbox" data-msel="${esc(r.email)}" ${sel.has(r.email) ? "checked" : ""}> ${esc(r.nick || r.p.nick || "")} <span dir="ltr" class="note">${esc(r.email)}</span>${r.news ? ' <small class="mnews">ביקש עדכונים</small>' : ""}</label>`).join("") || `<p class="note">לא נמצאו נרשמים.</p>`; mUpd(); }
const mLink = s => esc(s).replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" style="color:#b5501c">$1</a>');
const mHtml = () => { const d = MD, A = window.AUTHOR || {}, S = [["פייסבוק", A.facebook], ["אינסטגרם", A.instagram], ["טיקטוק", A.tiktok]].filter(x => /^https:\/\//.test(x[1] || ""));
  const paras = String(d.body || "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => `<p style="margin:0 0 14px;font-size:16px;line-height:1.7;color:#2b2118">${mLink(p).replace(/\n/g, "<br>")}</p>`).join("");
  const IM = u => `<p style="margin:0 0 14px;text-align:center"><img src="${esc(u)}" alt="" style="max-width:100%;width:520px;border-radius:10px"></p>`;
  const cover = mImgSrc(d.cover || "") ? IM(mImgSrc(d.cover)) : "", imgs = (d.gal || []).map(mImgSrc).filter(Boolean).map(IM).join(""), title = d.title || d.subj;
  const btns = (d.links || []).filter(l => l[0] && /^https:\/\//.test(l[1] || "")).map(l => `<a href="${esc(l[1])}" style="display:inline-block;margin:4px;padding:11px 22px;background:#e0581c;color:#ffffff;text-decoration:none;border-radius:999px;font-weight:bold;font-size:15px">${esc(l[0])}</a>`).join("");
  const tags = String(d.tags || "").split(",").map(t => t.trim().replace(/^#/, "")).filter(Boolean).map(t => `#${esc(t.replace(/\s+/g, "_"))}`).join(" ");
  return `<div dir="rtl" style="font-family:Arial,Helvetica,sans-serif;background:#f4efe6;padding:20px 10px"><div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e6dccb">
   <div style="background:#141c2e;color:#e8c27a;text-align:center;padding:18px 12px;font-size:26px;font-weight:bold;letter-spacing:.5px">עולם אחר</div>
   <div style="padding:22px 24px;text-align:right">${title ? `<h1 style="margin:0 0 6px;font-size:24px;color:#141c2e">${esc(title)}</h1>` : ""}${d.sub ? `<p style="margin:0 0 16px;font-size:17px;color:#7a6a58">${esc(d.sub)}</p>` : ""}${cover}${paras}${imgs}${btns ? `<p style="text-align:center;margin:8px 0 14px">${btns}</p>` : ""}${tags ? `<p style="margin:8px 0 0;color:#b5501c;font-size:14px">${tags}</p>` : ""}</div>
   <div style="background:#f8f3ea;border-top:1px solid #e6dccb;padding:16px;text-align:center;font-size:14px;color:#5a4a3a"><a href="${SITE_URL}" style="color:#b5501c;font-weight:bold">לאתר עולם אחר</a>${S.map(x => ` · <a href="${esc(x[1])}" style="color:#b5501c">${x[0]}</a>`).join("")}<br><span style="font-size:12px;color:#8a7a6a">קיבלת את המייל כי נרשמת לאתר סדרת "עולם אחר" של דניאל רימון. לא רוצים לקבל עוד? השיבו למייל הזה.</span></div></div></div>`; };
function mUpd() { if (!$("#m_prev")) return; mRead(); mThumbs(); $("#m_pick").hidden = MD.to !== "pick"; $("#m_prev").innerHTML = mHtml(); const n = mRecipients().length; $("#m_cnt").textContent = n ? `${n} נמענים` : "עדיין לא נבחרו נמענים"; }
document.addEventListener("input", e => { if (e.target.closest && e.target.closest(".mailf")) { if (e.target.id === "m_q") mailRecips(); else mUpd(); } });
document.addEventListener("change", e => { if (!e.target.closest || !e.target.closest(".mailf")) return; const s = e.target.closest("[data-mpick]"); if (s && s.value) { if (s.dataset.mpick === "cover") MD.cover = s.value; else if (MD.gal.length < 4) MD.gal.push(s.value); s.value = ""; } if (e.target.name === "m_to") { mRead(); if (MD.to === "pick") mailRecips(); } mUpd(); });
document.addEventListener("change", async e => { const t = e.target; if (t.id !== "m_cf" && t.id !== "m_gf") return; const F = [...(t.files || [])]; if (!F.length) return; const ok = $("#m_ok");
  if (t.id === "m_cf") MD.cover = await toData(F[0]) || MD.cover; else for (const f of F) { if (MD.gal.length >= 4) { if (ok) ok.textContent = "אפשר עד 4 תמונות נוספות."; break; } const d = await toData(f); if (d) MD.gal.push(d); }
  t.value = ""; mUpd(); });
document.addEventListener("click", e => { const x = e.target.closest("[data-mx]"); if (!x || !x.closest(".mailf")) return; if (x.dataset.mx === "c") MD.cover = ""; else MD.gal.splice(+x.dataset.mx, 1); mUpd(); });
document.addEventListener("click", async e => { const id = e.target.id; if (!["m_copy", "m_gmail", "m_mailto", "m_rc"].includes(id)) return; mRead(); const ok = $("#m_ok"), R = mRecipients();
  if (id === "m_copy") { if (!MD.subj && !MD.body) { ok.textContent = "כתבו נושא וטקסט קודם."; return; } const h = mHtml();
    try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([h], { type: "text/html" }), "text/plain": new Blob([$("#m_prev").innerText], { type: "text/plain" }) })]); ok.textContent = "המייל המעוצב הועתק ✓ עכשיו פתחו את Gmail והדביקו בגוף המייל."; }
    catch (x) { const r = document.createRange(); r.selectNodeContents($("#m_prev")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); ok.textContent = "סימנתי את המייל בתצוגה המקדימה – לחצו Ctrl+C להעתקה."; } return; }
  if (!R.length) { ok.textContent = "לא נבחרו נמענים."; return; }
  if (id === "m_rc") { try { await navigator.clipboard.writeText(R.join(", ")); ok.textContent = `${R.length} כתובות הועתקו ✓`; } catch (x) { ok.textContent = R.join(", "); } return; }
  const su = encodeURIComponent(MD.subj || ""), bcc = encodeURIComponent(R.join(","));
  const url = id === "m_gmail" ? `https://mail.google.com/mail/?view=cm&fs=1&bcc=${bcc}&su=${su}` : `mailto:?bcc=${bcc}&subject=${su}`;
  if (url.length > 1900) { try { await navigator.clipboard.writeText(R.join(", ")); } catch (x) {} ok.textContent = `יש הרבה נמענים (${R.length}), אז הרשימה לא נכנסת לקישור. העתקתי את הכתובות – הדביקו אותן בשדה "עותק מוסתר" (Bcc) במייל שנפתח.`; window.open(id === "m_gmail" ? `https://mail.google.com/mail/?view=cm&fs=1&su=${su}` : `mailto:?subject=${su}`, "_blank"); return; }
  window.open(url, "_blank"); ok.textContent = "הטיוטה נפתחה. הדביקו את המייל המעוצב בגוף ההודעה ושלחו."; });
/* ---------- טופס הגדרות האתר ---------- */
const cv = (o, path, d = "") => { const v = path.split(".").reduce((x, k) => (x || {})[k], o); return v === undefined || v === null ? d : v; };
const cin = (id, label, val, type = "text", extra = "") => `<label>${label}<input id="${id}" type="${type}" value="${esc(val)}" ${extra}></label>`;
const cchk = (id, label, on) => `<label class="cchk"><input id="${id}" type="checkbox" ${on ? "checked" : ""}> ${label}</label>`;
const cfgForm = () => { const C = window.CFG || {}, B = window.BOOKS || [], F = window.FONTS || [], PR = window.PROD || [];
  const endLocal = String(cv(C, "sale.end", (window.CONFIG || {}).saleEnd || "")).slice(0, 16);
  return `<form class="cfgf" id="cfgf" onsubmit="return false">
  <details class="card" data-sg="site" open><summary>📣 רצועת המבצע בראש האתר</summary>
   ${cchk("c_sale_on", "להציג את הרצועה", cv(C, "sale.on", true) !== false)}
   <div class="prow">${cin("c_sale_k", "כותרת (למשל: מבצע דצמבר)", cv(C, "sale.k"), "text", 'maxlength="30" placeholder="מבצע דצמבר"')}${cin("c_sale_go", "טקסט הכפתור", cv(C, "sale.go"), "text", 'maxlength="20" placeholder="לרכישה"')}</div>
   ${cin("c_sale_long", "הטקסט ברצועה", cv(C, "sale.long"), "text", 'maxlength="140" placeholder="קונים ספר מסדרת עולם אחר ומקבלים את הפונט כישוף במתנה"')}
   ${cin("c_sale_short", "טקסט קצר לטלפון (לא חובה)", cv(C, "sale.short"), "text", 'maxlength="60"')}
   <div class="prow">${cin("c_sale_url", "קישור (https)", cv(C, "sale.url", (window.CONFIG || {}).saleUrl || ""), "url")}${cin("c_sale_end", "סוף הספירה לאחור (שעון ישראל)", endLocal, "datetime-local")}</div>
   <p class="note">כשהספירה מגיעה לאפס, הרצועה נעלמת לבד.</p></details>
  <details class="card" data-sg="books" open><summary>📖 השלב של "ליל הסער"</summary>
   <label>השלב הנוכחי בתרשים<select id="c_prod">${PR.map((s, i) => `<option value="${i}" ${+cv(C, "prodAt", 4) === i ? "selected" : ""}>${i + 1}. ${esc(s)}</option>`).join("")}<option value="${PR.length}" ${+cv(C, "prodAt", 4) === PR.length ? "selected" : ""}>כל השלבים הושלמו – הספר יצא</option></select></label>
   <p class="note">כל השלבים שלפני השלב שבחרת יסומנו "הושלם".</p></details>
  <details class="card" data-sg="site"><summary>🎉 חלונית קופצת בעמוד הבית</summary>
   ${cchk("c_pop_on", "להציג חלונית", !!cv(C, "pop.on", false))}
   ${cin("c_pop_eye", "שורה קטנה מעל הכותרת (לא חובה)", cv(C, "pop.eyebrow"), "text", 'maxlength="60"')}
   ${cin("c_pop_title", "כותרת", cv(C, "pop.title"), "text", 'maxlength="60"')}
   <label>טקסט<textarea id="c_pop_text" rows="3" maxlength="400">${esc(cv(C, "pop.text"))}</textarea></label>
   <div class="prow">${cin("c_pop_btn", "טקסט הכפתור", cv(C, "pop.btn"), "text", 'maxlength="30" placeholder="לפרטים"')}${cin("c_pop_url", "קישור הכפתור (https או #עמוד באתר)", cv(C, "pop.url"), "text", 'placeholder="#fonts"')}</div>
   ${cin("c_pop_img", "תמונה (קישור https או img/... – לא חובה)", cv(C, "pop.img"), "text")}
   <div class="prow">${cin("c_pop_from", "מתאריך", cv(C, "pop.from"), "date")}${cin("c_pop_to", "עד תאריך (כולל)", cv(C, "pop.to"), "date")}</div>
   ${cchk("c_pop_conf", "קונפטי 🎊", !!cv(C, "pop.confetti", false))}
   <p class="note">החלונית מופיעה לכל מבקר פעם אחת ביום. כשהיא פעילה, היא מחליפה את חלונית בוטני.</p></details>
  <details class="card" data-sg="books"><summary>🔤 פונטים: חינם, חדש, מבצע</summary>
   ${F.map(f => `<div class="prow cfont"><b style="font-family:${f.fam}">${esc(f.n)}</b><label>תגית<select id="c_badge_${f.id}">${[["", "בלי תגית"], ["new", "חדש"], ["sale", "מבצע"], ["soon", "בקרוב (בלי מכירה)"]].map(([k, n]) => `<option value="${k}" ${(cv(C, "badge." + f.id, f.soon0 ? "soon" : "") === "none" ? "" : cv(C, "badge." + f.id, f.soon0 ? "soon" : "")) === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>${cin("c_free_from_" + f.id, "חינם מתאריך", cv(C, "free." + f.id + ".from", f.free || ""), "date")}${cin("c_free_to_" + f.id, "עד תאריך (כולל)", cv(C, "free." + f.id + ".until", f.freeUntil || ""), "date")}</div>`).join("")}
   <p class="note">התגית "חדש" או "מבצע" מופיעה ליד שם הפונט בעמוד הפונטים. פונט עם תאריכים מסומן "חינם", וכל מי שנרשם עם מייל וסיסמה יכול להוריד אותו בתאריכים האלה. ריק = פונט בתשלום. שימו לב: ההורדה בפועל מוגבלת גם בחוקי האבטחה של Firebase (כרגע רק לבוטני).</p></details>
  <details class="card" data-sg="books"><summary>🛒 קישורי רכישה</summary>
   ${cin("c_buy_font", "פונטים – קישור כללי", cv(C, "buy.font", ""), "url", 'placeholder="https://pay.grow.link/..."')}
   ${F.map(f => cin("c_buy_f_" + f.id, `פונט "${esc(f.n)}" – קישור משלו (לא חובה)`, cv(C, "buy.fonts." + f.id, ""), "url")).join("")}
   ${B.map(bk => `<div class="prow">${cin("c_buy_g_" + bk.id, `"${esc(bk.title)}" – GROW`, cv(C, "buy.books." + bk.id + ".grow", ((window.CONFIG || {}).links[bk.id] || {}).grow || ""), "url")}${cin("c_buy_e_" + bk.id, "ע-ברית", cv(C, "buy.books." + bk.id + ".evrit", ((window.CONFIG || {}).links[bk.id] || {}).evrit || ""), "url")}${cin("c_buy_p_" + bk.id, "מחיר ב־GROW (₪, ריק = לא להציג)", cv(C, "buy.books." + bk.id + ".price", (window.PRICES || {})[bk.id] || ""), "text", 'inputmode="decimal" maxlength="8"')}</div>`).join("")}</details>
  <details class="card" data-sg="site"><summary>📢 הודעה בראש כל העמודים</summary>
   ${cchk("c_note_on", "להציג הודעה", !!cv(C, "notice.on", false))}
   ${cin("c_note_text", "ההודעה", cv(C, "notice.text"), "text", 'maxlength="160" placeholder="האתר מתעדכן – ייתכנו תקלות קטנות"')}</details>
  <details class="card" data-sg="links" open><summary>🔗 רשתות חברתיות</summary>
   <div class="prow">${cin("c_so_facebook", "פייסבוק", cv(C, "social.facebook", (window.AUTHOR || {}).facebook || ""), "url")}${cin("c_so_instagram", "אינסטגרם", cv(C, "social.instagram", (window.AUTHOR || {}).instagram || ""), "url")}</div>
   <div class="prow">${cin("c_so_tiktok", "טיקטוק", cv(C, "social.tiktok", (window.AUTHOR || {}).tiktok || ""), "url")}${cin("c_so_whatsapp", "וואטסאפ", cv(C, "social.whatsapp", SOCIAL.whatsapp || ""), "url")}</div></details>
  <div class="cfgbar"><button class="btn fire" id="c_save" type="button">💾 שמירת ההגדרות</button> <span class="note" id="c_ok" role="status"></span></div></form>`; };
const cfgRead = () => { const v = id => (($("#" + id) || {}).value || "").trim(), on = id => !!($("#" + id) || {}).checked, F = window.FONTS || [], B = window.BOOKS || [];
  const end = v("c_sale_end"), free = {}, fonts = {}, books = {};
  const badge = {}; F.forEach(f => { const x = v("c_badge_" + f.id); if (x) badge[f.id] = x; else if (f.soon0) badge[f.id] = "none"; });
  F.forEach(f => { const a = v("c_free_from_" + f.id), z = v("c_free_to_" + f.id); free[f.id] = a && z ? { from: a, until: z } : { off: 1 }; const u = v("c_buy_f_" + f.id); if (u) fonts[f.id] = u; });
  B.forEach(bk => { books[bk.id] = { grow: v("c_buy_g_" + bk.id), evrit: v("c_buy_e_" + bk.id), price: v("c_buy_p_" + bk.id) }; });
  return { sale: { on: on("c_sale_on"), k: v("c_sale_k"), go: v("c_sale_go"), long: v("c_sale_long"), short: v("c_sale_short"), url: v("c_sale_url"), end: end ? end + ":00+02:00" : "" },
    prodAt: +v("c_prod"), pop: { on: on("c_pop_on"), eyebrow: v("c_pop_eye"), title: v("c_pop_title"), text: ($("#c_pop_text") || {}).value || "", btn: v("c_pop_btn"), url: v("c_pop_url"), img: v("c_pop_img"), from: v("c_pop_from"), to: v("c_pop_to"), confetti: on("c_pop_conf") },
    free, badge, buy: { font: v("c_buy_font"), fonts, books }, notice: { on: on("c_note_on"), text: v("c_note_text") },
    social: { facebook: v("c_so_facebook"), instagram: v("c_so_instagram"), tiktok: v("c_so_tiktok"), whatsapp: v("c_so_whatsapp") } }; };
document.addEventListener("click", async e => {
  if (e.target.id !== "c_save" || !isOwner.v) return; const ok = $("#c_ok"), c = cfgRead();
  const bad = [c.sale.url, c.buy.font, ...Object.values(c.buy.fonts), ...Object.values(c.buy.books).flatMap(x => [x.grow, x.evrit]), ...Object.values(c.social)].find(u => u && !/^https:\/\//.test(u));
  if (bad) { ok.textContent = "כל הקישורים צריכים להתחיל ב־https:// – בדקו: " + bad; return; }
  if (c.pop.on && !c.pop.title) { ok.textContent = "לחלונית צריך כותרת."; return; }
  if (c.pop.url && !/^(https:\/\/|#)/.test(c.pop.url)) { ok.textContent = "קישור הכפתור בחלונית צריך להתחיל ב־https:// או ב־# (עמוד באתר)."; return; }
  if (!window.Store || !Store.ready) { ok.textContent = "אין חיבור למאגר כרגע. נסו לרענן."; return; }
  e.target.disabled = true; ok.textContent = "שומר...";
  try { await Store.db.doc("updates/_config").set({ json: JSON.stringify(c), at: new Date().toISOString() }); window.cfgSet && cfgSet(c); ["facebook", "instagram", "whatsapp"].forEach(k => { if (c.social[k]) SOCIAL[k] = c.social[k]; }); ok.textContent = "נשמר ✓ השינויים מופיעים באתר."; }
  catch (x) { console.error("cfg", x); ok.textContent = "השמירה נכשלה. נסו שוב."; }
  e.target.disabled = false;
});
const aPanel = (id, title, desc, body) => `<div class="apanel" role="tabpanel" id="ap_${id}" aria-labelledby="at_${id}" ${aTab() === id ? "" : "hidden"}><div class="aph"><h3>${title}</h3>${desc ? `<p class="note">${desc}</p>` : ""}</div>${body}</div>`;
const adminPanel = () => { setTimeout(loadAdmin, 0); const cur = aTab(); return `<div class="band"><div class="wrap"><section class="admin" id="adminp" aria-label="לוח הבקרה">
  <div class="ahead"><div><div class="eyebrow">✒️ רק לדניאל</div><h2>לוח הבקרה של הסופר</h2></div></div>
  <div class="atabs" role="tablist" aria-label="אזורי לוח הבקרה">${ATABS().map(([id, ic, nm]) => `<button type="button" role="tab" id="at_${id}" aria-controls="ap_${id}" aria-selected="${id === cur}" tabindex="${id === cur ? 0 : -1}" data-atab="${id}"><span aria-hidden="true">${ic}</span> ${nm}<i class="abadge" id="ab_${id}" hidden></i></button>`).join("")}</div>
  ${aPanel("over", "סקירה כללית", "מספרים עיקריים מהאתר. לחיצה על כרטיס פותחת את האזור המתאים.", `<div class="astats" id="a_stats"><span>טוען נתונים...</span></div>`)}
  ${aPanel("users", "הנרשמים למשחקים", "כל מי שיצר דמות באתר. לחיצה על כינוי מציגה את הפרופיל.", `<div class="atools"><button class="btn ghost" id="a_copy" type="button">📋 העתקת המיילים של מי שביקש עדכון על "ליל הסער"</button> <button class="btn ghost" id="a_csv" type="button">⬇ ייצוא הנרשמים לקובץ (Excel)</button> <span class="note" id="a_cok" role="status"></span></div><div class="atable" id="a_list"></div>`)}
  ${aPanel("msgs", "הודעות מהאתר", "הודעות שנשלחו מטופס יצירת הקשר. לחיצה על המייל פותחת תשובה.", `<div class="amsgs" id="a_msgs"><p class="note">טוען...</p></div>`)}
  ${window.FBA ? aPanel("fonts", "הורדת פונטים", "", fontAdmin()) : ""}
  ${aPanel("upd", "עדכונים באתר", "פרסום עדכון חדש לעמוד הבית, ועריכה או מחיקה של עדכונים קיימים.", `<div class="asplit"><div>${updForm()}</div><div><h4>העדכונים שפורסמו</h4><div class="uadmlist" data-updlist="0" data-admin>${updList(0, true)}</div></div></div>`)}
  ${aPanel("set", "הגדרות", "", setWrap(`<div class="card asettings" data-sg="view"><h4>צפייה כמבקר</h4><p>לראות את האתר כמו מבקר שלא מחובר: בלי לוח הבקרה, בלי המשתמש שלך ובלי שמירה במאגר. התצוגה נשארת עד שסוגרים את הלשונית, או עד שלוחצים "חזרה לתצוגה שלי".</p><button class="btn ghost" type="button" onclick="setAnon(true)">👁 צפייה כמבקר אנונימי</button></div>`))}
  </section></div></div>`; };
const aGo = id => { sessionStorage.setItem("atab", id);
  document.querySelectorAll("[data-atab]").forEach(b => { const on = b.dataset.atab === id; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
  document.querySelectorAll(".apanel").forEach(p => p.hidden = p.id !== "ap_" + id); };
const aBadge = (id, n) => { const b = document.getElementById("ab_" + id); if (b) { b.hidden = !n; b.textContent = n; } };
document.addEventListener("click", e => { const t = e.target.closest("[data-atab],[data-ago]"); if (!t) return; const id = t.dataset.atab || t.dataset.ago; aGo(id); if (t.dataset.ago) document.getElementById("at_" + id)?.focus(); });
document.addEventListener("keydown", e => { const t = e.target.closest && e.target.closest("[data-atab]"); if (!t || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return; e.preventDefault();
  const L = [...document.querySelectorAll("[data-atab]")], i = L.indexOf(t), n = e.key === "Home" ? 0 : e.key === "End" ? L.length - 1 : (i + (e.key === "ArrowLeft" ? 1 : -1) + L.length) % L.length;
  L[n].focus(); aGo(L[n].dataset.atab); });
let ADMIN = { rows: [] };
let msgT = "";
function drawMsgs() {
  const box = $("#a_msgs"), L = ADMIN.msgs || []; if (!box) return;
  if (!L.length) { box.innerHTML = `<p class="note">עוד אין הודעות.</p>`; return; }
  const cnt = k => L.filter(m => topicOf(m)[0] === k).length, F = msgT ? L.filter(m => topicOf(m)[0] === msgT) : L;
  box.innerHTML = `<div class="amtabs" role="group" aria-label="סינון לפי נושא">${[["", "הכול", ""], ...TOPICS].map(([k, n, ic]) => `<button type="button" data-mt="${k}" class="${k === msgT ? "on" : ""}" aria-pressed="${k === msgT}">${ic} ${n} (${k ? cnt(k) : L.length})</button>`).join("")}</div>`
    + (F.map(m => { const t = topicOf(m), s = m.subject || "(בלי נושא)"; return `<article class="amsg"><div class="amh"><b>${t[2]} ${esc(t[0] === "other" ? "אחר: " + s : s)}</b><time>${fmtWhen({ at: m.at })}</time></div><div class="amf">${esc(m.nick || "")} · <a href="mailto:${esc(m.mail || "")}?subject=${encodeURIComponent("Re: " + (m.subject || ""))}">${esc(m.mail || "")}</a>${m.phone ? ` · <a href="tel:${esc(m.phone.replace(/[^+\d]/g, ""))}" dir="ltr">${esc(m.phone)}</a> · <small>בלי הרשמה</small>` : ""}</div><p>${esc(m.body || "").replace(/\n/g, "<br>")}</p></article>`; }).join("") || `<p class="note">אין פניות בנושא הזה.</p>`);
}
document.addEventListener("click", e => { const b = e.target.closest("[data-mt]"); if (b) { msgT = b.dataset.mt; drawMsgs(); } });
async function loadMsgs(rows) {
  const box = $("#a_msgs"); if (!box) return;
  try { const ms = await Store.db.collection("messages").get(); const L = [];
    ms.docs.forEach(d => { const v = d.data() || {}; (v.list || []).forEach(m => L.push(Object.assign({ uid: d.id, nick: v.nick, mail: v.mail }, m))); });
    L.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    ADMIN.msgN = L.length; aBadge("msgs", L.length);
    ADMIN.msgs = L; drawMsgs();
  } catch (e) { box.innerHTML = `<p class="note">טעינת ההודעות נכשלה.</p>`; }
}
async function loadAdmin() {
  const st = $("#a_stats"); if (!st) return; loadFontAdmin();
  if (!window.Store || !Store.ready) { st.innerHTML = "<span>אין חיבור למאגר כרגע. נסו לרענן את הדף.</span>"; return; }
  try {
    const [pl, ct, fi, qu] = await Promise.all(["players", "contacts", "fire", "quiz"].map(c => Store.db.collection(c).get().catch(() => ({ docs: [] }))));
    const P = {}; pl.docs.forEach(d => P[d.id] = d.data());
    const rows = ct.docs.map(d => Object.assign({ id: d.id }, d.data(), { p: P[d.id] || {} })).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    pl.docs.forEach(d => { if (!rows.find(r => r.id === d.id)) rows.push({ id: d.id, nick: d.data().nick, p: d.data() }); });
    ADMIN.rows = rows;
    await loadMsgs(rows); aBadge("users", rows.length);
    const news = rows.filter(r => r.news).length, readN = k => rows.filter(r => (r.read || r.p.read || {})[k]).length;
    st.innerHTML = [["נרשמים", rows.length, "users"], ["רוצים עדכון על ליל הסער", news, "users"], ["הודעות", ADMIN.msgN || 0, "msgs"], ["שיחקו טקס האש", fi.docs.length], ["שיחקו בחידון", qu.docs.length], ["קראו טקס האש", readN("fire")], ["קראו החול זוכר", readN("sand")], ["קראו העיר ביער", readN("salt")]].map(([l, v, go]) => go ? `<button type="button" class="astat" data-ago="${go}"><b>${v}</b><span>${l}</span></button>` : `<div class="astat"><b>${v}</b><span>${l}</span></div>`).join("");
    const fmt = s => { const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${+m[3]}.${+m[2]}.${m[1]}` : ""; };
    let MEM = null; if (window.FBA) { try { const mm = await FBA.members(); MEM = {}; mm.forEach(m => { if (m.email) MEM[String(m.email).toLowerCase()] = m; }); rows.forEach(r => { r.pw = !!(r.email && MEM[String(r.email).toLowerCase()]); }); mm.forEach(m => { if (m.email && !rows.some(r => String(r.email || "").toLowerCase() === String(m.email).toLowerCase())) rows.push({ id: m.id, nick: m.name || "", email: m.email, at: m.at, pw: true, p: {} }); }); aBadge("users", rows.length); } catch (x) {} }
    $("#a_list").innerHTML = rows.length ? `<table><thead><tr><th>כינוי</th><th>מייל</th>${MEM ? "<th>מייל וסיסמה</th>" : ""}<th>דמות</th><th>נק'</th><th>קרא</th><th>עדכון</th><th>הצטרף</th></tr></thead><tbody>${rows.map(r => `<tr><td><button class="plink" data-player="${esc(r.id)}" data-pname="${esc(r.nick || r.p.nick || "")}">${esc(r.nick || r.p.nick || "")}</button></td><td dir="ltr">${esc(r.email || "")}</td>${MEM ? `<td>${r.pw ? "✓" : ""}</td>` : ""}<td>${esc(r.p.side || "")}${r.p.sub ? " · " + esc(r.p.sub) : ""}</td><td>${+r.p.xp || 0}</td><td>${BOOKS4.filter(([k]) => (r.read || r.p.read || {})[k]).map(x => esc(x[1])).join(", ")}</td><td>${r.news ? "✓" : ""}</td><td>${fmt(r.at || r.p.at)}</td></tr>`).join("")}</tbody></table>` : `<p class="note">עוד אין נרשמים.</p>`;
    if ($("#m_list")) mailRecips(); else if ($("#m_prev")) mUpd();
  } catch (e) { st.innerHTML = "<span>טעינת הנתונים נכשלה.</span>"; }
}
document.addEventListener("click", e => {
  if (e.target.id !== "a_csv" || !ADMIN.rows) return;
  const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`, R = ADMIN.rows;
  const lines = [["כינוי", "מייל", "מייל וסיסמה", "דמות", "נקודות", "קרא", "רוצה עדכונים", "הצטרף"].map(q).join(",")].concat(R.map(r => [r.nick || r.p.nick || "", r.email || "", r.pw ? "כן" : "", r.p.side || "", +r.p.xp || 0, BOOKS4.filter(([k]) => (r.read || r.p.read || {})[k]).map(x => x[1]).join(" / "), r.news ? "כן" : "", String(r.at || r.p.at || "").slice(0, 10)].map(q).join(",")));
  const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }), a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "nirshamim-" + new Date().toISOString().slice(0, 10) + ".csv"; document.body.appendChild(a); a.click(); a.remove();
  $("#a_cok").textContent = `ירד קובץ עם ${R.length} נרשמים ✓`;
});
document.addEventListener("click", async e => {
  if (e.target.id !== "a_copy") return;
  const list = ADMIN.rows.filter(r => r.news && r.email).map(r => r.email).join(", ");
  try { await navigator.clipboard.writeText(list); $("#a_cok").textContent = list ? "הועתק ✓" : "אין עדיין מיילים"; } catch (x) { $("#a_cok").textContent = list; }
});
const R_me0 = () => {
  if (!ACC && window.FBA && !isOwner.v) return FBA.email() ? `<div class="band"><div class="wrap"><p>עוד לא בחרת כינוי ודמות למשחקים. <a class="btn fire" href="#signup">לבחירת דמות</a></p></div></div>` : "";
  if (!ACC) return `<div class="band"><div class="wrap">${head("פרופיל", "עדיין אין לך משתמש", isOwner.v ? "כדי לשחק ולבחור את הדמות שלך, הירשם בעמוד המשחקים." : "")}<a class="btn fire" href="#signup">להרשמה</a></div></div>`;
  const v = xp(), next = RANKS.find(r => r[0] > v), b = window.badgeShelf ? badgeShelf("") : "";
  const pb = ["easy", "medium", "hard"].map(l => [l, LS.get("pb_fire_" + l, null)]).filter(x => x[1] != null);
  return `<div class="band"><div class="wrap"><div class="meh"><img src="${avImg()}" alt="" data-zoom="${avImg()}"><div><div class="eyebrow">${rankOf(v)}</div><h2>${esc(ACC.nick)}</h2>
   <p>${esc(gx(AV(ACC.avatar).n))}${subText(ACC) ? " · " + esc(subText(ACC)) : ""}${ACC.fear ? ` · ${gx("הפחד שלך")}: "${esc(ACC.fear)}"` : ""}</p>
   <div class="xpbar"><i style="width:${next ? Math.round((v - RANKS.filter(r => r[0] <= v).pop()[0]) / (next[0] - RANKS.filter(r => r[0] <= v).pop()[0]) * 100) : 100}%"></i></div>
   <p><b>${v}</b> נקודות עולם${next ? ` · עוד ${next[0] - v} לדרגת ${gx(next[1])}` : ""}</p>
   <div class="perks">${perkList(getPerks()).map(p => `<span>✦ ${esc(p)}</span>`).join("") || "<span>ללא יתרון מיוחד</span>"}</div></div></div>
  <div class="split" style="align-items:start;margin-top:26px"><form class="card mef" onsubmit="return false"><h3>הפרטים שלי</h3>
   <label>כינוי<input id="m_nick" maxlength="24" value="${esc(ACC.nick)}"></label>
   <label>מייל<input id="m_mail" type="email" maxlength="80" value="${esc(ACC.email || "")}"></label>
   <div class="pg">${[["m", "זכר"], ["f", "נקבה"], ["x", "אחר"]].map(([v, l]) => `<label><input type="radio" name="m_g" value="${v}" ${(ACC.gender || "x") === v ? "checked" : ""}> ${l}</label>`).join("")}</div>
   <fieldset><legend>אילו ספרים ${gx("קראת")}?</legend><p class="note">הדמויות, החידונים והציטוטים נפתחים לפי הספרים שסימנת.</p>${bookPick("rb", ACC.read)}</fieldset>
   <label class="ck"><input type="checkbox" id="m_news" ${ACC.newsletter ? "checked" : ""}> ${gx("אני רוצה/רוצה")} לקבל מייל כש"ליל הסער" יוצא לאור</label>
   <label class="ck"><input type="checkbox" id="m_contact" ${ACC.allowContact ? "checked" : ""}> לאפשר לשחקנים אחרים לשלוח לי הודעה במייל מטבלת השיאים</label>
   <p class="note">כשהאפשרות כבויה, אף שחקן לא רואה את המייל שלך.</p>
   <button class="btn fire" id="m_save" type="button">שמירה</button> <span id="m_ok" class="note"></span></form>
   <div><div class="card"><h3>שיאים אישיים</h3>${pb.length ? pb.map(([l, t]) => `<p>טקס האש · ${({ easy: "קל", medium: "בינוני", hard: "קשה" })[l]}: <b>${t} שנ'</b></p>`).join("") : `<p class="note">עוד אין שיאים. <a href="#fire">למשחק טקס האש</a></p>`}</div>
   <div class="card badgebox" data-f="" style="margin-top:14px">${b}</div></div></div>
  <section class="avsec" id="mepick"><h2>החלפת דמות</h2><p class="lead">דמויות מהספרים נפתחות בנקודות עולם.</p>${gallery(ACC.avatar)}</section>
  <p style="margin-top:24px"><button class="btn ghost" id="m_del" type="button">מחיקת המשתמש מהמכשיר</button></p></div></div>`;
};
document.addEventListener("click", e => {
  if (e.target.id === "m_save") {
    const nick = $("#m_nick").value.trim(), email = $("#m_mail").value.trim();
    if (!nick || !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(email)) { $("#m_ok").textContent = "נא לבדוק כינוי ומייל"; return; }
    const read = {}; document.querySelectorAll("[data-rb]").forEach(c => read[c.dataset.rb] = c.checked);
    saveAcc(Object.assign({}, ACC, { nick, email, gender: (document.querySelector("input[name=m_g]:checked") || {}).value || "x", read, newsletter: $("#m_news").checked, allowContact: $("#m_contact").checked }));
    $("#m_ok").textContent = "נשמר ✓"; setTimeout(() => { route2(); const m = $("#m_ok"); if (m) m.textContent = "נשמר ✓"; }, 400);
  }
  if (e.target.id === "m_del" && confirmDel()) { ACC = null; LS.set("acct", null); LS.set("player", null); refreshWho(); location.hash = "#games"; }
});
const confirmDel = () => { const b = $("#m_del"); if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = "בטוח? לחיצה נוספת מוחקת"; return false; };

/* ---------- פרופיל שחקן מטבלת השיאים ---------- */
window.showPlayer = async (id, name) => {
  let p = null;
  if (id && window.Store && Store.ready) { try { const s = await Store.db.doc("players/" + id).get(); if (s.exists) p = s.data(); } catch (e) {} }
  if (!p && ACC && (!id || id === (window.Store || {}).uid || name === ACC.nick)) p = { nick: ACC.nick, img: avImg(), side: AV(ACC.avatar).n, sub: subText(ACC), xp: xp(), read: ACC.read || {}, contact: false };
  if (!p) { openModal(`<h3>${esc(name || "שחקן")}</h3><p class="note">לשחקן הזה אין עדיין פרופיל ציבורי.</p>`); return; }
  const img = /^img\/[a-z0-9_\/.-]+$/i.test(p.img || "") ? p.img : "img/av/parade.jpg";
  const mail = p.contact && /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(p.mail || "") ? p.mail : "";
  const read = BOOKS4.filter(([k]) => p.read && p.read[k]).map(x => x[1]);
  openModal(`<div class="avabout"><img src="${img}" alt=""><div><div class="eyebrow">${esc(rankOf(+p.xp || 0))} · ${+p.xp || 0} נקודות עולם</div><h3>${esc(p.nick)}</h3><p>${esc(p.side || "")}${p.sub ? " · " + esc(p.sub) : ""}</p>
   ${read.length ? `<p>קרא/ה: ${esc(read.join(" · "))}</p>` : ""}
   ${mail ? `<a class="btn fire" href="mailto:${encodeURIComponent(mail).replace(/%40/g, "@")}?subject=${encodeURIComponent("הודעה מאתר עולם אחר")}">✉ שליחת הודעה במייל</a>` : `<p class="note">השחקן לא ${"אפשר"} קבלת הודעות.</p>`}</div></div>`);
};
document.addEventListener("click", e => { const r = e.target.closest("[data-player]"); if (r) showPlayer(r.dataset.player, r.dataset.pname); });

/* ---------- עדכונים ---------- */
let UPD = [], updAssets = null, UPD_HID = [];
/* הגדרות האתר (updates/_config): מגיעות מהמאגר ומוחלות על האתר */
const cfgFromDb = c => { const raw = (c && c.json) ? (() => { try { return JSON.parse(c.json); } catch (x) { return null; } })() : null; if (!raw) return; if (JSON.stringify(raw) === JSON.stringify(window.CFG || {})) return; window.cfgSet && cfgSet(raw); ["facebook", "instagram", "whatsapp"].forEach(k => { if (/^https:\/\//.test(((raw.social || {})[k]) || "")) SOCIAL[k] = raw.social[k]; }); };
/* מקטין תמונה לפני העלאה (עד 900 פיקסלים), כדי שעדכון עם כמה תמונות לא יחרוג מהמגבלה */
const imgSmall = f => new Promise(res => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => res(b ? new File([b], (f.name || "img").replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : f), "image/jpeg", 0.78); }; im.onerror = () => res(f); im.src = u; });
const ytId = u => (String(u).match(/^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,15})/) || [])[1];
const safeUrl = u => /^(https:\/\/[^\s"'<>]+|#[\w\/-]+)$/.test(u || "") ? u : "";
const safeImg = u => /^(https:\/\/[^\s"'<>]+|\/_blob\/[\w-]+|img\/[\w\/.-]+|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+)$/.test(u || "") ? u : "";
async function loadUpdates() {
  let list = (window.UPDATES || []).map(u => Object.assign({ static: 1 }, u));
  if (window.Store && Store.ready) { try { const q = await Store.db.collection("updates").get(); let hid = [];
    q.docs.forEach(d => { if (d.id === "_hidden") hid = d.data().ids || []; else if (d.id === "_config") cfgFromDb(d.data()); else list.push(Object.assign({ id: d.id }, d.data())); });
    list = list.filter(u => !(u.static && hid.includes(u.sid))); UPD_HID = hid; } catch (e) {} }
  UPD = list.sort((a, b) => String(b.at || b.date).localeCompare(String(a.at || a.date)));
  document.querySelectorAll("[data-updlist]").forEach(el => el.innerHTML = updList(+el.dataset.updlist || 0, el.hasAttribute("data-admin"), el.hasAttribute("data-short"))); renderUpd();
}
const fmtD = d => { const m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${+m[3]}.${+m[2]}.${m[1]}` : ""; };
const fmtWhen = u => { const at = u.at ? new Date(u.at) : null; if (at && !isNaN(at)) return `${at.getDate()}.${at.getMonth() + 1}.${at.getFullYear()} · ${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`; return fmtD(u.date); };
const uKey = u => u.id || u.sid || "";
/* תוכן העדכון: שורה שמתחילה ב־## היא כותרת משנה; שורה ריקה מפרידה בין פסקאות */
const updBody = t => String(t || "").split(/\n/).reduce((o, line) => { const L = line.trim(); if (/^##\s*/.test(L)) o.push(`<h4>${esc(L.replace(/^##\s*/, ""))}</h4>`); else if (!L) o.push(""); else { if (o.length && o[o.length - 1].startsWith("<p>")) o[o.length - 1] = o[o.length - 1].replace(/<\/p>$/, "<br>" + esc(L) + "</p>"); else o.push(`<p>${esc(L)}</p>`); } return o; }, []).filter(Boolean).join("");
const updPlain = t => String(t || "").split(/\n/).filter(l => !/^##/.test(l.trim())).join(" ").replace(/\s+/g, " ").trim();
const SITE = "https://danielrimon.github.io/another.world.book/";
const SOCIAL = { facebook: (window.AUTHOR || {}).facebook || "", instagram: (window.AUTHOR || {}).instagram || "", whatsapp: "https://wa.me/972502024864" }; /* קישורים לעמודים הרשמיים */
const UPP = 8; let UQ = "", UTAG = "", UPAGE = 0, UMON = "";
const uMon = u => String(u.at || u.date || "").slice(0, 7);
const monName = m => { const [y, mo] = m.split("-"); return mo ? HMON[+mo - 1] + " " + y : m; };
const uGal = u => (Array.isArray(u.gallery) ? u.gallery : []).map(safeImg).filter(Boolean).slice(0, 5);
const uTags = u => (Array.isArray(u.tags) ? u.tags : String(u.tags || "").split(",")).map(s => String(s).trim()).filter(Boolean).slice(0, 8);
const uMatch = u => (!UTAG || uTags(u).includes(UTAG)) && (!UQ || (u.title + " " + updPlain(u.text) + " " + uTags(u).join(" ")).toLowerCase().includes(UQ.toLowerCase()));
const tagChips = u => uTags(u).length ? `<div class="utags">${uTags(u).map(t => `<button type="button" class="utag${t === UTAG ? " on" : ""}" data-utag="${esc(t)}">#${esc(t)}</button>`).join("")}</div>` : "";
const uThumb = u => { const img = safeImg(u.img), y = ytId(u.video); return img || (y ? `https://img.youtube.com/vi/${y}/hqdefault.jpg` : ""); };
const uLink = u => SITE + "#updates/" + encodeURIComponent(uKey(u));
const ic = (tag, cls, k, label, attr) => `<${tag} class="icbtn ${cls}" ${attr} title="${label}" aria-label="${label}">${(window.ICO || {})[k] || ""}</${tag}>`;
const shareBar = (u, small) => `<div class="ushare${small ? " sm" : ""}" role="group" aria-label="שיתוף העדכון">${small ? "" : "<span>שיתוף:</span>"}
  ${ic("a", "wa", "chat", "שיתוף בוואטסאפ", `href="https://wa.me/?text=${encodeURIComponent(u.title + " " + uLink(u))}" target="_blank" rel="noopener"`)}
  ${ic("a", "fb", "fb", "שיתוף בפייסבוק", `href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(uLink(u))}" target="_blank" rel="noopener"`)}
  ${ic("button", "ig", "cam", "לסטורי באינסטגרם", `type="button" data-igshare="${esc(uKey(u))}"`)}</div>`;
const socialRow = () => { const L = [["facebook", "fb", "fb", "פייסבוק"], ["instagram", "ig", "cam", "אינסטגרם"], ["whatsapp", "wa", "chat", "וואטסאפ"]].filter(([k]) => safeUrl(SOCIAL[k])); return L.length ? `<div class="usocial"><span>עקבו אחרינו:</span>${L.map(([k, c, i, n]) => ic("a", c, i, n, `href="${esc(SOCIAL[k])}" target="_blank" rel="noopener"`)).join("")}</div>` : ""; };
const updCard = (u, adm, short) => { const y = ytId(u.video), img = safeImg(u.img), link = safeUrl(u.link), k = uKey(u);
  if (short) { const pl = updPlain(u.text), ex = pl.length > 140 ? pl.slice(0, 140).replace(/\s\S*$/, "") + "…" : pl;
    return `<article class="upd"><div class="ub"><time>${fmtWhen(u)}</time><h3>${esc(u.title)}</h3><p>${esc(ex)}</p><a class="btn ghost umore" href="#updates/${esc(k)}">קראו בהרחבה ←</a></div></article>`; }
  return `<article class="upd full" id="upd-${esc(k)}">${img ? `<img src="${esc(img)}" alt="" loading="lazy" data-zoom="${esc(img)}">` : ""}${y ? `<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${y}" title="${esc(u.title)}" loading="lazy" allowfullscreen></iframe></div>` : ""}
   <div class="ub"><time>${fmtWhen(u)}</time><h3>${esc(u.title)}</h3>${tagChips(u)}<div class="utext">${updBody(u.text)}</div>
   ${link ? `<a class="btn ghost" href="${esc(link)}"${link[0] === "#" ? "" : ' target="_blank" rel="noopener"'}>${esc(u.linkText || "לקישור")}</a>` : ""}${!y && safeUrl(u.video) ? ` <a class="btn ghost" href="${esc(safeUrl(u.video))}" target="_blank" rel="noopener">▶ לסרטון</a>` : ""}
   ${uGal(u).length ? `<div class="ugal">${uGal(u).map((g, i) => `<img src="${esc(g)}" alt="תמונה ${i + 1} מתוך העדכון" loading="lazy" data-zoom="${esc(g)}">`).join("")}</div>` : ""}
   ${u.edited ? `<small class="uedited">נערך ${fmtWhen({ at: u.edited })}</small>` : ""}</div></article>`; };
const updTile = u => { const th = uThumb(u), k = uKey(u); return `<article class="utile" data-uopen="${esc(k)}">${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : `<div class="uph">✦</div>`}<div class="ub"><time>${fmtWhen(u)}</time><h3>${esc(u.title)}</h3>${tagChips(u)}<a class="btn ghost umore" href="#updates/${esc(k)}">קראו בהרחבה ←</a></div></article>`; };
const updMini = u => { const th = uThumb(u); return `<a class="umini" href="#updates/${esc(uKey(u))}">${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : `<span class="uph">✦</span>`}<span><b>${esc(u.title)}</b><time>${fmtWhen(u)}</time></span></a>`; };
const HMON = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const updAdminList = () => { if (!UPD.length) return `<p class="note">עוד אין עדכונים.</p>`; const G = {};
  UPD.forEach(u => { const m = String(u.at || u.date || "").slice(0, 7) || "ללא תאריך"; (G[m] = G[m] || []).push(u); });
  return Object.keys(G).map(m => { const [y, mo] = m.split("-"); return `<details class="umonth" open><summary>${mo ? HMON[+mo - 1] + " " + y : m} <small>(${G[m].length})</small></summary>
   ${G[m].map(u => `<div class="urow"><div><a href="#updates/${esc(uKey(u))}">${esc(u.title)}</a><time>${fmtWhen(u)}</time></div>${shareBar(u, 1)}<div class="uadm"><button class="uedit" data-uedit="${esc(uKey(u))}" type="button">✏️ עריכה</button><button class="udel" data-udel="${esc(u.id || "")}" data-usid="${esc(u.sid || "")}" type="button">מחיקה</button></div></div>`).join("")}</details>`; }).join(""); };
const updList = (n, adm, short) => { if (adm) return updAdminList(); const L = n ? UPD.slice(0, n) : UPD; return L.length ? L.map(u => updCard(u, adm, short)).join("") : `<p class="note">עוד אין עדכונים.</p>`; };
window.updList = updList;
function renderUpd(keepFocus) { const el = $("#updpage"); if (!el) return; const id = decodeURIComponent(location.hash.split("/")[1] || "");
  if (id) { const u = UPD.find(x => uKey(x) === id); if (u) { el.innerHTML = `<div class="uopen"><div class="umain">${updCard(u, false, false)}${shareBar(u)}${socialRow()}<p><a class="btn ghost" href="#updates">→ לכל העדכונים</a></p></div><aside class="uside"><h3>עוד עדכונים</h3>${UPD.filter(x => x !== u).slice(0, 5).map(updMini).join("") || `<p class="note">אין עוד עדכונים.</p>`}${UPD.length > 6 ? `<a class="btn ghost" href="#updates" style="width:100%;justify-content:center;margin-top:6px">לכל העדכונים ←</a>` : ""}</aside></div>`; return; } }
  const cnt = {}; UPD.forEach(u => uTags(u).forEach(t => cnt[t] = (cnt[t] || 0) + 1));
  let tags = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x] || x.localeCompare(y, "he")).slice(0, 5); if (UTAG && !tags.includes(UTAG)) tags = [UTAG].concat(tags.slice(0, 4));
  const F = UPD.filter(uMatch), months = [...new Set(F.map(uMon).filter(Boolean))], filt = !!(UQ || UTAG);
  if (UMON && !months.includes(UMON)) UMON = "";
  const L = UMON ? F.filter(u => uMon(u) === UMON) : filt ? F : F.slice(0, UPP);
  const mi = months.indexOf(UMON), prev = UMON ? (mi > 0 ? months[mi - 1] : "") : null, next = UMON ? months[mi + 1] : (!filt && F.length > UPP ? months.find(m => F.slice(UPP).some(u => uMon(u) === m)) : null);
  el.innerHTML = `<div class="utools2"><input id="usearch" aria-label="חיפוש בעדכונים" type="search" placeholder="🔍 חיפוש בעדכונים…" value="${esc(UQ)}">${tags.length ? `<div class="utags"><span class="utagh">תגיות פופולריות:</span>${UTAG ? `<button type="button" class="utag clr" data-utag="">✕ הכול</button>` : ""}${tags.map(t => `<button type="button" class="utag${t === UTAG ? " on" : ""}" data-utag="${esc(t)}">#${esc(t)}</button>`).join("")}</div>` : ""}</div>
   <h3 class="umonh">${UMON ? monName(UMON) : filt ? `נמצאו ${F.length} עדכונים` : "העדכונים האחרונים"}</h3>
   ${L.length ? `<div class="ugrid10">${L.map(updTile).join("")}</div>` : `<p class="note">לא נמצאו עדכונים.</p>`}
   ${!filt && months.length && (UMON || F.length > UPP) ? `<nav class="upager2" aria-label="ארכיון העדכונים לפי חודש">${prev !== null ? `<button type="button" class="btn ghost" data-umon="${prev}">→ ${prev ? monName(prev) : "העדכונים האחרונים"}</button>` : "<span></span>"}
     <label class="umonsel">ארכיון: <select id="umonsel"><option value="">העדכונים האחרונים</option>${months.map(m => `<option value="${m}"${m === UMON ? " selected" : ""}>${monName(m)}</option>`).join("")}</select></label>
     ${next ? `<button type="button" class="btn fire" data-umon="${next}">${monName(next)} ←</button>` : "<span></span>"}</nav>` : ""}${socialRow()}`;
  if (keepFocus) { const s = $("#usearch"); s.focus(); s.selectionStart = s.selectionEnd = s.value.length; } }
document.addEventListener("input", e => { if (e.target.id === "usearch") { UQ = e.target.value.trim(); UMON = ""; renderUpd(1); } });
document.addEventListener("change", e => { if (e.target.id === "umonsel") { UMON = e.target.value; renderUpd(); $("#updpage").scrollIntoView({ behavior: "smooth", block: "start" }); } });
document.addEventListener("click", async e => {
  const tg = e.target.closest("[data-utag]"); if (tg) { e.preventDefault(); UTAG = tg.dataset.utag === UTAG ? "" : tg.dataset.utag; UMON = ""; if (location.hash !== "#updates") location.hash = "#updates"; else renderUpd(); return; }
  const pg = e.target.closest("[data-umon]"); if (pg) { UMON = pg.dataset.umon; renderUpd(); $("#updpage").scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  const op = e.target.closest("[data-uopen]"); if (op && !e.target.closest("a,button")) { location.hash = "#updates/" + encodeURIComponent(op.dataset.uopen); return; }
  const ig = e.target.closest("[data-igshare]"); if (ig) { const u = UPD.find(x => uKey(x) === ig.dataset.igshare); if (!u) return;
    if (navigator.share) { try { await navigator.share({ title: u.title, text: u.title, url: uLink(u) }); } catch (x) {} return; }
    try { await navigator.clipboard.writeText(uLink(u)); } catch (x) {}
    toast("📋", "הקישור הועתק", "פתחו את אינסטגרם בטלפון, צרו סטורי והדביקו את הקישור במדבקת 'קישור'."); window.open(safeUrl(SOCIAL.instagram) || "https://www.instagram.com/", "_blank", "noopener"); }
});

let UPD_EDIT = null;
const updForm = () => `<form class="card updf" id="updf" onsubmit="return false"><h3 id="u_head">עדכון חדש</h3><div class="prow"><label>כותרת<input id="u_t" maxlength="90"></label><label>תאריך<input id="u_d" type="date" value="${new Date().toISOString().slice(0, 10)}"></label></div>
   <label>תוכן<textarea id="u_x" rows="8" maxlength="6000"></textarea></label>
   <div class="utools"><button type="button" class="btn ghost" id="u_h">+ כותרת משנה</button><span class="note">שורה שמתחילה ב־## תוצג ככותרת. שורה ריקה מתחילה פסקה חדשה.</span></div>
   <div class="prow"><label>קישור חיצוני (https)<input id="u_l" type="url" placeholder="https://..."></label><label>טקסט לקישור<input id="u_lt" maxlength="30" placeholder="לקריאה"></label></div>
   <label>תגיות (מופרדות בפסיק)<input id="u_tags" maxlength="160" placeholder="ליל הסער, אירועים, ראיונות"></label>
   <div class="prow"><label>קישור לסרטון (YouTube או אחר)<span class="uclr"><input id="u_v" type="url" placeholder="https://youtu.be/..."><button type="button" id="u_vx" title="הסרת הסרטון">✕</button></span></label><label>תמונת נושא (מופיעה בראש העדכון)<input id="u_i" type="file" accept="image/*"></label></div>
   <div class="ucur hide" id="u_cur"><img id="u_curimg" alt=""><button type="button" class="btn ghost" id="u_ix">✕ להסיר את תמונת הנושא</button></div>
   <label>תמונות נוספות – מופיעות בסוף העדכון (עד 5)<input id="u_g" type="file" accept="image/*" multiple></label>
   <div class="ugcur" id="u_gcur"></div>
   <div class="perr" id="u_err"></div><button class="btn fire" id="u_go" type="button">פרסום העדכון</button> <button class="btn ghost hide" id="u_cancel" type="button">ביטול העריכה</button> <span class="note" id="u_ok"></span><input type="hidden" id="u_img0"></form>`;
let UGAL = [];
const ugDraw = () => { const b = $("#u_gcur"); if (b) b.innerHTML = UGAL.map((g, i) => `<span><img src="${esc(g)}" alt=""><button type="button" data-ugx="${i}" title="הסרה" aria-label="הסרת תמונה ${i + 1}">✕</button></span>`).join(""); };
const updFormReset = () => { UPD_EDIT = null; UGAL = []; ugDraw(); const ug = $("#u_g"); if (ug) ug.value = ""; ["u_t", "u_x", "u_l", "u_lt", "u_v", "u_img0", "u_tags"].forEach(i => { const el = $("#" + i); if (el) el.value = ""; }); const f = $("#u_i"); if (f) f.value = ""; const d = $("#u_d"); if (d) d.value = new Date().toISOString().slice(0, 10);
  const h = $("#u_head"); if (h) h.textContent = "עדכון חדש"; const g = $("#u_go"); if (g) g.textContent = "פרסום העדכון"; const c = $("#u_cancel"); if (c) c.classList.add("hide"); const cu = $("#u_cur"); if (cu) cu.classList.add("hide"); };
const R_updates = () => `<div class="band"><div class="wrap">${head("מהשטח", "עדכונים", "חדשות על הסדרה, אירועים, ראיונות והספר הרביעי.")}<div id="updpage"></div></div></div>`;
document.addEventListener("click", async e => {
  if (e.target.id === "u_h") { const ta = $("#u_x"), p = ta.selectionStart, v = ta.value, pre = v.slice(0, p), ins = (pre && !pre.endsWith("\n") ? "\n\n" : "") + "## "; ta.value = pre + ins + v.slice(p); ta.focus(); ta.selectionStart = ta.selectionEnd = p + ins.length; return; }
  const ed = e.target.closest("[data-uedit]");
  if (ed && isOwner.v) { const u = UPD.find(x => uKey(x) === ed.dataset.uedit); if (!u) return; UPD_EDIT = u;
    $("#u_t").value = u.title || ""; $("#u_d").value = String(u.date || "").slice(0, 10); $("#u_x").value = u.text || ""; $("#u_l").value = u.link || ""; $("#u_lt").value = u.linkText || ""; $("#u_v").value = u.video || ""; $("#u_img0").value = u.img || ""; $("#u_i").value = ""; $("#u_tags").value = uTags(u).join(", "); UGAL = uGal(u); ugDraw(); $("#u_g").value = ""; const si = safeImg(u.img); $("#u_cur").classList.toggle("hide", !si); if (si) $("#u_curimg").src = si;
    $("#u_head").textContent = "עריכת עדכון: " + (u.title || ""); $("#u_go").textContent = "שמירת השינויים"; $("#u_cancel").classList.remove("hide"); $("#u_ok").textContent = u.img ? "התמונה הקיימת תישאר, אלא אם תבחרו תמונה חדשה." : "";
    $("#updf").scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (e.target.id === "u_vx") { $("#u_v").value = ""; return; }
  const ugx = e.target.closest("[data-ugx]"); if (ugx) { UGAL.splice(+ugx.dataset.ugx, 1); ugDraw(); return; }
  if (e.target.id === "u_ix") { $("#u_img0").value = ""; $("#u_cur").classList.add("hide"); $("#u_ok").textContent = "התמונה תוסר כשתשמרו."; return; }
  if (e.target.id === "u_cancel") { updFormReset(); $("#u_ok").textContent = ""; return; }
  if (e.target.id === "u_go") {
    const t = $("#u_t").value.trim(), err = $("#u_err"); if (!t) { err.textContent = "נא לכתוב כותרת"; return; }
    const l = $("#u_l").value.trim(), v = $("#u_v").value.trim();
    if ((l && !safeUrl(l)) || (v && !safeUrl(v))) { err.textContent = "קישורים חייבים להתחיל ב־https://, או # לעמוד באתר (למשל #fonts)"; return; }
    if (!window.Store || !Store.ready) { err.textContent = "אין חיבור למאגר כרגע. נסו לרענן את הדף."; return; }
    e.target.disabled = true; $("#u_ok").textContent = "מפרסם...";
    try {
      let img = $("#u_img0").value || ""; const f = $("#u_i").files[0], gf = [...($("#u_g").files || [])];
      if (UGAL.length + gf.length > 5) { err.textContent = "אפשר עד 5 תמונות נוספות. הסירו כמה מהן."; e.target.disabled = false; $("#u_ok").textContent = ""; return; }
      const up = async file => { updAssets = updAssets || await claude.use("assets"); if (!updAssets) return ""; const r = await updAssets.upload(await imgSmall(file)); return r.url || (r.id ? "/_blob/" + r.id : ""); };
      if (f) img = await up(f) || img;
      const gallery = UGAL.slice(); for (const g of gf) { const s = await up(g); if (s) gallery.push(s); }
      const E = UPD_EDIT, now = new Date(), dd = $("#u_d").value;
      const fields = { title: t, date: dd || now.toISOString().slice(0, 10), text: $("#u_x").value.trim(), link: l, linkText: $("#u_lt").value.trim(), video: v, img, gallery, tags: $("#u_tags").value.split(",").map(x => x.trim()).filter(Boolean).slice(0, 8) };
      if (E) {
        const keepAt = E.at && String(E.at).slice(0, 10) === fields.date ? E.at : new Date(fields.date + "T" + (E.at ? new Date(E.at).toTimeString().slice(0, 5) : "12:00")).toISOString();
        if (E.id) await Store.db.doc("updates/" + E.id).set(Object.assign({}, fields, { at: keepAt, edited: now.toISOString() }));
        else { await Store.db.doc("updates/u" + Date.now()).set(Object.assign({}, fields, { at: keepAt, edited: now.toISOString(), from: E.sid || "" })); if (E.sid) await Store.db.doc("updates/_hidden").set({ ids: [...new Set(UPD_HID.concat(E.sid))] }); }
        updFormReset(); $("#u_ok").textContent = "השינויים נשמרו ✓"; await loadUpdates();
      } else {
        const id = "u" + Date.now();
        const at = dd && dd !== now.toISOString().slice(0, 10) ? new Date(dd + "T" + now.toTimeString().slice(0, 5)).toISOString() : now.toISOString();
        await Store.db.doc("updates/" + id).set(Object.assign({ at }, fields));
        updFormReset(); $("#u_ok").textContent = "פורסם ✓"; await loadUpdates();
      }
    } catch (x) { console.error("upd", x); err.textContent = /size|bytes|large/i.test(String(x && x.message)) ? "התמונות גדולות מדי לעדכון אחד. נסו פחות תמונות או תמונות קטנות יותר." : "הפרסום נכשל. נסו שוב."; }
    e.target.disabled = false;
  }
  const d = e.target.closest("[data-udel]");
  if (d && isOwner.v && $("#adminp")) { if (!d.dataset.sure) { d.dataset.sure = 1; d.textContent = "למחוק?"; return; }
    try { if (d.dataset.udel) await Store.db.doc("updates/" + d.dataset.udel).delete(); else if (d.dataset.usid) await Store.db.doc("updates/_hidden").set({ ids: [...new Set(UPD_HID.concat(d.dataset.usid))] }); await loadUpdates(); } catch (x) {} }
});
document.addEventListener("store-ready", loadUpdates);
document.addEventListener("owner-ready", () => { refreshWho(); const v = location.hash.slice(1); if (v === "games" || v === "me") route2(); });
loadUpdates();

/* ---------- חיבור לנתב ---------- */
var R_games; const R2 = { games: () => R_games(), signup: () => R_signup(), me: R_me, updates: R_updates, project: () => window.R_project(), press: () => window.R_press() };
window.R2 = R2;
const head = (eyebrow, title, lead) => `<div class="sect-h"><div><div class="eyebrow">${eyebrow}</div><h2>${title}</h2>${lead ? `<p class="lead">${lead}</p>` : ""}</div></div>`;
addEventListener("hashchange", () => { refreshWho(); const v = location.hash.slice(1).split("/")[0]; if (v === "updates" && $("#updpage")) { renderUpd(); window.scrollTo({ top: Math.max(0, $("#updpage").getBoundingClientRect().top + scrollY - 110), behavior: "smooth" }); } else if (R2[v]) route2(); });
refreshWho(); { const v0 = location.hash.slice(1).split("/")[0]; if (R2[v0]) { route2(); if (v0 === "updates") renderUpd(); } }
if (window.ANON) { const b = document.createElement("div"); b.className = "anonbar"; b.innerHTML = `<span>👁 תצוגת מבקר אנונימי – כך רואה את האתר מי שלא מחובר. שום דבר לא נשמר.</span><button type="button" onclick="setAnon(false)">חזרה לתצוגה שלי</button>`; document.body.appendChild(b); }
}
