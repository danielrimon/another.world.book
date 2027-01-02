/* ---------- עבודות נוספות: סרטים וסיפורים ---------- */
(() => {
const $ = window.$, esc = window.esc;

const FILMS = [
 { id: "food", n: "אסור לשחק באוכל", en: "All in the Family", year: "2016", len: "23 דקות", genre: "אימה, מתח", role: "תסריט ובימוי", yt: "ShVjJIyZVEs",
   tag: "סרט האימה הקצר שהיה ההשראה לכתיבת סדרת \"עולם אחר\".",
   sum: ["תמי היא נערה מתבגרת שרוצה דבר אחד: להיות כמו כולם. ערב אחד היא מביאה הביתה את החבר החדש שלה, דביר, לארוחת ערב עם ההורים שלה, אלכס ורחלי. ההורים מקבלים אותו בחום, השולחן ערוך והכול נראה רגיל לגמרי. אבל מאחורי החיוכים המשפחה שומרת על סוד אפל, וככל שהערב מתקדם דביר מתחיל להבין שהוא לא סתם אורח.",
     "דניאל רימון כתב וביים את הסרט כסרט גמר בבית הספר לקולנוע שבמדרשה לאמנות בבית ברל. בכורתו הייתה במרץ 2016, ומשם יצא למסע בפסטיבלים לסרטי אימה ופנטזיה בארצות הברית, באירופה, בקנדה וברוסיה. התמות של הסרט, ובמיוחד הדמויות הרעות שאי אפשר להחליט אם לכעוס עליהן, לאהוב אותן או לפחד מהן, המשיכו להעסיק את דניאל והפכו לזרע שממנו צמחה סדרת \"עולם אחר\"."],
   cast: [["עודד מנסטר", "אלכס, אביה של תמי"], ["הילה די קאסטרו", "רחלי, אמה של תמי"], ["נטע חן־טוב", "תמי"], ["אלי מועלם", "דביר, החבר של תמי"]],
   crew: [["תסריט ובימוי", "דניאל רימון"], ["הפקה", "תומאס ברגר"], ["צילום", "ויטלי אגרונוב"], ["עריכה", "מירי כהן"], ["מוזיקה", "רותם מואב"], ["בית ספר", "בית הספר לקולנוע, המדרשה לאמנות בבית ברל"]],
   wins: [["World Horror Con Film Festival", "יוטה, ארצות הברית", "סרט האימה הקצר הזר הטוב ביותר"], ["Bloody Horror International Film Festival", "קנדה", "השחקן הטוב ביותר – עודד מנסטר"], ["Anatomy Crime & Horror International Film Festival", "יוון", "שחקן המשנה הטוב ביותר בסרט אימה קצר – עודד מנסטר"], ["Horror Hullabaloo Film Fest", "סקוטלנד", "המשחק הטוב ביותר"]],
   noms: [["Something Wicked Film Festival", "ג'ורג'יה, ארצות הברית", "סרט האימה הקצר, השחקנית (הילה די קאסטרו) והבמאי הטובים ביותר"], ["Spotlight Horror Film Awards", "ג'ורג'יה, ארצות הברית", "סרט האימה הקצר הטוב ביותר"], ["Independent Horror Movie Awards", "ארצות הברית", "אווירת האימה בסרט קצר"], ["Northeast Wisconsin Horror Film Festival", "ויסקונסין, ארצות הברית", "פיינליסט"], ["Tula International Film Festival", "טולה, רוסיה", "סרט הסטודנטים הקצר הטוב ביותר"], ["LeglessCorpse Halloween Short Horror Film Festival", "אלבמה, ארצות הברית", "סרט האימה הקצר הטוב ביותר"], ["NEPA Horror Film Festival", "פנסילבניה, ארצות הברית", "פרס בחירת הקהל"], ["Diabolical Horror Film Festival", "ארצות הברית", "סרט האימה הקצר הטוב ביותר"], ["Bloodstained Indie Film Festival", "קליפורניה, ארצות הברית", "סרט הסטודנטים הקצר הטוב ביותר"], ["Fantasturka – Turkish Fantastic and Horror Film Festival", "טורקיה", "סרט הסטודנטים הקצר הטוב ביותר"], ["The Lost Sanity Horror & Sci-Fi Film Festival", "ניו ג'רזי, ארצות הברית", "סרט הסטודנטים הקצר הטוב ביותר"]],
   fests: [["Scream in the Dark Film Festival", "נברסקה, ארצות הברית"], ["Apocalypse Later International Fantastic Film Festival", "אריזונה, ארצות הברית"]],
   press: [["knowauthor", "aurot", "הכר את הסופר: דניאל רימון", "אורות הצפון · ראיון"], ["behind", "aurot", "מאחורי הדפים: דניאל רימון", "אורות הצפון · ראיון"], ["bhdreams", "news", "חלומות צריך להגשים", "עלון בת חפר"]],
   links: [["הסרט ב־IMDb", "https://www.imdb.com/title/tt5843668/"], ["הערך בוויקיפדיה", "https://he.wikipedia.org/wiki/%D7%90%D7%A1%D7%95%D7%A8_%D7%9C%D7%A9%D7%97%D7%A7_%D7%91%D7%90%D7%95%D7%9B%D7%9C"], ["הסרט ביוטיוב", "https://www.youtube.com/watch?v=ShVjJIyZVEs"], ["iHorrorDB", "http://www.ihorrordb.com/movies/55155-all-in-the-family"], ["KinoPoisk (ברוסית)", "https://www.kinopoisk.ru/film/1078032"], ["עמוד הסרט בפייסבוק", "https://www.facebook.com/allinthefamilyshort"]] },
 { id: "nordau", n: "נורדאו שטראסה", en: "Nordau Strasse", year: "2025", len: "5 דקות", genre: "דרמה", role: "צילום ראשי", yt: "fvhHBoKhvZk",
   tag: "שתי מלכות דראג, דור אחד ביניהן, ומדרחוב אחד בחיפה שזוכר ימים טובים יותר.",
   sum: ["סוזי סופלה היא מלכת דראג ותיקה ומצליחה. בדרך להופעה היא פוגשת את סימה סנסציה, מלכה צעירה עם הרבה שאפתנות. השתיים צועדות יחד לאורך מדרחוב נורדאו בחיפה ומשוות בין המצב העגום שלו היום לבין ימי הזוהר שלו. תוך כדי ההליכה סוזי מבינה שסימה לא רק מתעניינת בעבר, אלא מאיימת על המקום שלה בהווה.",
     "את הסרט יצר, כתב וביים חגי אייד. דניאל רימון הוא הצלם הראשי של הסרט. הסרט הוקרן בפסטיבל חיפה הבינלאומי לקולנוע ובפסטיבל TLVFest, ועודד זאזא צדוק זכה על תפקיד סוזי סופלה בפרס השחקן הטוב ביותר בפסטיבל הקולנוע העצמאי של ניו יורק."],
   cast: [["עודד זאזא צדוק", "סוזי סופלה"], ["עוז שפר", "סימה סנסציה"]],
   crew: [["יצירה, תסריט ובימוי", "חגי אייד"], ["צילום ראשי", "דניאל רימון"], ["עריכה וצבע", "בני יופה"], ["צילום נוסף", "תומר לנדרמן"], ["הקלטת סאונד ועיצוב פסקול", "דניאל אגונין"], ["מוזיקה מקורית", "אביב אלתר"], ["עוזר הפקה", "ניקולאי ליטבינוב"], ["עוזרת במאי", "לינה פלאח"]],
   wins: [["New York City Independent Film Festival 2026", "ניו יורק, ארצות הברית", "השחקן הטוב ביותר בסרט קצר־קצר – עודד זאזא צדוק"], ["פסטיבל חיפה הבינלאומי לקולנוע 2024", "חיפה, ישראל", "ציון לשבח (מקום שני) – תחרות הסרט הקצר העצמאי"]],
   noms: [], fests: [["TLVFest – פסטיבל הקולנוע הגאה של תל אביב", "תל אביב, ישראל"]],
   press: [],
   links: [["הסרט ב־IMDb", "https://www.imdb.com/title/tt35734767/"], ["הסרט באתר TLVFest", "https://www.tlvfest.com/en/fest_movie/nordau-strasse/"], ["הסרט ביוטיוב", "https://www.youtube.com/watch?v=fvhHBoKhvZk"]] }
];

const STORIES = [
 { id: "control", n: "הכול בשליטה!", cover: "img/works/control_i2.jpg", bookCover: "img/works/control_i3.jpg", age: "לילדים ולנוער צעיר", genre: "פנטזיה",
   tag: "ביום ההולדת השתים־עשרה שלה נוגה אמורה לקבל את הכוחות הקסומים שלה. היא בטוחה שהכול יעבוד כמו שעון. מה כבר עלול לקרות?",
   comic: [1, 2, 3, 4, 5, 6, 7].map(i => `img/works/control_c${i}.jpg${i === 3 ? "?v=3" : ""}`),
   credit: "הגהה: מיקי מלץ", logo: 1, dedic: "לכל מי שפעם ניסה להיות מושלם,<br>וגילה שהקסם נמצא דווקא בבלגן.",
   src: "מתוך אנתולוגיה של אורות הצפון<br>לחגיגות שנתיים להיווסדה<br><span>הגהה: מיקי מלץ</span>", other: ["pillow", "✨ לסיפור ההמשך"],
   file: "works_control.json?v=3", imgs: { 1: "img/works/control_i2.jpg", 26: "img/works/control_i3.jpg", 49: "img/works/control_i1.jpg" }, text: null },
 { id: "pillow", n: "הקסם שמתחת לכרית", cover: "img/works/pillow_1.jpg?v=5", bookCover: "img/works/pillow_cover.jpg", age: "לילדים ולנוער צעיר", genre: "פנטזיה", long: 1,
   sub: "סיפור המשך ל\"הכול בשליטה!\"",
   tag: "הלחש הכי פשוט בספר של אמא אמור לסדר את החדר בתוך דקה. אז למה הגרביים מסרבות להתקפל, החולצות רוקדות ולס, ונוגה נשארת עם בלגן גדול עוד יותר?",
   other: ["control", "📖 לסיפור הראשון: הכול בשליטה!"],
   file: "works_pillow.json?v=1", text: null,
   pics: { 2: ["pillow_1", "נוגה כועסת על גרב מפוספסת שיושבת על כיסא ומצביעה"], 6: ["pillow_2", "סבתא אגוזיה מניפה תות נוצץ מעל סיר מבעבע, ונוגה ופיקסל מביטים בפליאה"], 7: ["pillow_3", "פיקסל יורק את התות, ונוגה, סבתא ודוד זיגזג נדהמים"], 10: ["pillow_4", "סבתא מספרת על שוק הלילה, וכולם מקשיבים מרותקים"],
    11: ["pillow_5", "סבא וסבתא הצעירים בשוק הלילה, ודרקון כיס מעיף צנצנות וארגזים"], 12: ["pillow_6", "סבא וסבתא הצעירים על אבני הרחוב, והמכחול שבור לשניים"], 13: ["pillow_7", "סבתא מנסה לאחות את המכחול השבור בקסם"],
    17: ["pillow_8", "הבגדים עפים בקסם אל הארון בחדר של נוגה"], brk: ["pillow_9", "נוגה ופיקסל ישנים על הכרית"] }, brk: 71 },
 { id: "fate", n: "יד הגורל", cover: "img/works/fate_1.jpg", bookCover: "img/works/fate_cover.jpg", fullCover: 1, age: "לנוער בוגר ולמבוגרים", genre: "פנטזיה אפלה", theme: "dark", plain: 1,
   tag: "הוא מעולם לא איחר לעבודתו. השמות נצרבים על כף ידו, הוא קוצר את הנשמות וחוזר הביתה אל האישה שהוא אוהב. היא לא יודעת מי הוא באמת, והוא כבר רוצה לפרוש. אבל אי אפשר לרמות את הגורל.",
   file: "works_fate.json?v=1", text: null,
   pics: { 2: ["fate_1", "גבר בעל כנפיים שחורות מציץ מעבר לעיתון באישה שחוצה את הרחוב בלילה", "tall"], 7: ["fate_2", "המוות עומד מול הגורל, שיושב על ספסל בבית הקברות", "tall"] } }
];
const chips = s => `<p class="wkchips"><span class="wkage">👤 ${esc(s.age)}</span><span class="wkgen">${esc(s.genre)}</span></p>`;

/* ---------- ניתוב פנימי ---------- */
const parts = () => location.hash.slice(1).split("/");
const tabs = cur => `<nav class="pjtabs wktabs" aria-label="סוגי עבודות"><a class="btn ${cur === "films" ? "fire" : "ghost"}" href="#works/films"${cur === "films" ? ' aria-current="page"' : ""}>🎬 סרטים שלי</a><a class="btn ${cur === "stories" ? "fire" : "ghost"}" href="#works/stories"${cur === "stories" ? ' aria-current="page"' : ""}>📖 סיפורים</a></nav>`;
const head = (sub) => `<div class="band"><div class="wrap"><div class="eyebrow">דניאל רימון</div><h2 class="wkh">עבודות נוספות</h2><p class="lead">מעבר לסדרת "עולם אחר": סרטים שכתבתי, ביימתי וצילמתי, וסיפורים חדשים לקריאה ולדפדוף.</p>${sub}`;
const thumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

const filmCard = f => `<div class="card proj wkproj"><a class="wkpthumb" href="#works/films/${f.id}" aria-label="${esc(f.n)} – לעמוד הסרט"><img src="${thumb(f.yt)}" alt="" loading="lazy"><span class="pjplay">▶</span></a><h4>${esc(f.n)}</h4><small class="projsub">${f.year} · ${esc(f.genre)} · ${esc(f.len)}</small><p>${esc(f.tag)}</p>
 ${f.wins.length ? `<p class="wkwin">🏆 ${f.wins.length} ${f.wins.length === 1 ? "זכייה" : "זכיות"} בפסטיבלים</p>` : ""}<p class="projrole"><b>התפקיד שלי:</b> ${esc(f.role)}</p><div class="wkbtns"><a class="btn fire" href="#works/films/${f.id}">לקריאה מורחבת</a><a class="btn ghost" href="#works/films/${f.id}/watch">▶ צפייה</a></div></div>`;

const FT = [["about", "תקציר וקרדיטים"], ["watch", "▶ צפייה בסרט"], ["awards", "🏆 פרסים ופסטיבלים"], ["press", "כתבות וקישורים"]];
function filmPage(f, t) {
  t = FT.some(x => x[0] === t) ? t : "about";
  const nav = `<nav class="pjtabs wkft" role="tablist" aria-label="${esc(f.n)}">${FT.map(([k, n]) => `<a role="tab" class="btn ${k === t ? "fire" : "ghost"}" href="#works/films/${f.id}/${k}" aria-selected="${k === t}">${n}</a>`).join("")}</nav>`;
  let body = "";
  if (t === "about") body = `<div class="wksum">${f.sum.map(p => `<p>${esc(p)}</p>`).join("")}</div>
    <div class="projs wkcreds"><div class="card proj"><h4>🎭 שחקנים</h4><dl>${f.cast.map(([a, b]) => `<dt>${esc(b)}</dt><dd>${esc(a)}</dd>`).join("")}</dl></div>
    <div class="card proj"><h4>🎬 צוות</h4><dl>${f.crew.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl></div>
    <div class="card proj"><h4>📋 פרטים</h4><dl><dt>שנה</dt><dd>${f.year}</dd><dt>אורך</dt><dd>${esc(f.len)}</dd><dt>סוגה</dt><dd>${esc(f.genre)}</dd><dt>שם באנגלית</dt><dd><bdi>${esc(f.en)}</bdi></dd></dl><a class="btn fire" href="#works/films/${f.id}/watch">▶ לצפייה בסרט</a></div></div>`;
  if (t === "watch") body = `<div class="pjvid wkvid"><iframe src="https://www.youtube-nocookie.com/embed/${f.yt}?rel=0" title="${esc(f.n)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>
    <p class="note">${f.id === "food" ? "הסרט מיועד לבני 13 ומעלה ויש בו סצנות מפחידות." : "הסרט מוצג באדיבות היוצר, חגי אייד."} אפשר לצפות גם <a href="https://www.youtube.com/watch?v=${f.yt}" target="_blank" rel="noopener">ישירות ביוטיוב</a>.</p>`;
  if (t === "awards") body = `${f.wins.length ? `<h4 class="wksub">🏆 זכיות</h4><div class="projs wkaw win">${f.wins.map(([a, c, w]) => `<div class="card proj"><h4>🏆 ${esc(w)}</h4><small class="projsub">${esc(c)}</small><p class="wklat">${esc(a)}</p></div>`).join("")}</div>` : ""}
    ${f.noms.length ? `<h4 class="wksub">מועמדויות</h4><div class="projs wkaw">${f.noms.map(([a, c, w]) => `<div class="card proj"><h4>${esc(w)}</h4><small class="projsub">${esc(c)}</small><p class="wklat">${esc(a)}</p></div>`).join("")}</div>` : ""}
    ${f.fests.length ? `<h4 class="wksub">הקרנות בפסטיבלים</h4><div class="projs wkaw">${f.fests.map(([a, c]) => `<div class="card proj"><h4>הקרנה רשמית</h4><small class="projsub">${esc(c)}</small><p class="wklat">${esc(a)}</p></div>`).join("")}</div>` : ""}
    <p class="note">${f.wins.length + f.noms.length + f.fests.length} פסטיבלים ותחרויות בסך הכול.</p>`;
  if (t === "press") body = `${f.press.length ? `<h4 class="wksub">בתקשורת</h4><div class="wklinks wkpressl">${f.press.map(([id, cat, n, p]) => `<a class="wklink" href="#press/${cat}" data-goart="${id}"><span class="wkli">📰</span><span class="wklt"><b>${esc(n)}</b><small>${esc(p)}</small></span><span class="wkla" aria-hidden="true">←</span></a>`).join("")}</div>` : `<p class="note">כתבות על הסרט יתווספו כאן בקרוב.</p>`}
    <h4 class="wksub">לקריאה נוספת</h4><div class="wklinks">${f.links.map(([n, u]) => { const d = u.replace(/^https?:\/\/(www\.)?/, "").split("/")[0], ic = /youtube/.test(d) ? "▶" : /imdb/.test(d) ? "🎬" : /wikipedia/.test(d) ? "W" : /facebook/.test(d) ? "f" : /tlvfest/.test(d) ? "🏳️‍🌈" : /kinopoisk/.test(d) ? "К" : "🔗"; return `<a class="wklink" href="${u}" target="_blank" rel="noopener"><span class="wkli">${ic}</span><span class="wklt"><b>${esc(n)}</b><small dir="ltr">${esc(d)}</small></span><span class="wkla" aria-hidden="true">↗</span></a>`; }).join("")}</div>`;
  return `<article class="card wkpage"><a class="wkback" href="#works/films">→ לכל הסרטים</a><div class="wkph"><img src="${thumb(f.yt)}" alt="" loading="lazy"><div><h3>${esc(f.n)}</h3><p class="wkmeta"><span>${f.year}</span><span>${esc(f.genre)}</span><span>${esc(f.len)}</span><span>התפקיד שלי: ${esc(f.role)}</span></p><p>${esc(f.tag)}</p></div></div>${nav}<div class="wkbody" role="tabpanel">${body}</div></article>`;
}

const storyCard = s => `<div class="card proj wkproj"><a class="wkpthumb" href="#works/stories/${s.id}/book" aria-label="${esc(s.n)} – לקריאה"><img src="${s.cover}" alt="איור מתוך ${esc(s.n)}" loading="lazy"></a><h4>${esc(s.n)}</h4><small class="projsub">סיפור קצר · ${s.comic ? "ספר מאויר וקומיקס" : "ספר מאויר"}</small>${chips(s)}${s.sub ? `<p class="wkseq">${esc(s.sub)}</p>` : ""}<p>${esc(s.tag)}</p>
 <p class="projrole"><b>התפקיד שלי:</b> כתיבה${s.credit ? " · <b>הגהה:</b> מיקי מלץ" : ""}</p><div class="wkbtns"><a class="btn fire" href="#works/stories/${s.id}/book">📖 קריאה בספר</a>${s.comic ? `<a class="btn ghost" href="#works/stories/${s.id}/comic">💬 גרסת קומיקס</a>` : ""}</div></div>`;

function storyPage(s, mode) {
  mode = mode === "comic" && s.comic ? "comic" : "book";
  return `<article class="card wkpage wkread"><a class="wkback" href="#works/stories">→ לכל הסיפורים</a><h3 class="wkst">${esc(s.n)}</h3><p class="wkmeta" style="justify-content:center"><span>מאת דניאל רימון</span>${s.sub ? `<span>${esc(s.sub)}</span>` : ""}<span class="wkage">👤 ${esc(s.age)}</span><span class="wkgen">${esc(s.genre)}</span></p>
  ${s.comic ? `<nav class="pjtabs wkft" aria-label="גרסה"><a class="btn ${mode === "book" ? "fire" : "ghost"}" href="#works/stories/${s.id}/book">📖 הספר</a><a class="btn ${mode === "comic" ? "fire" : "ghost"}" href="#works/stories/${s.id}/comic">💬 הקומיקס</a></nav>` : ""}
  <div class="fbk${s.theme ? " fb" + s.theme : ""}" id="fbk" data-story="${s.id}" data-mode="${mode}"><div class="fbstage"><div class="fbbook" id="fbbook"></div></div>
   <div class="fbctl"><button type="button" class="btn ghost" data-fb="prev" aria-label="העמוד הקודם">→ הקודם</button><span id="fbpos" aria-live="polite"></span><button type="button" class="btn fire" data-fb="next" aria-label="העמוד הבא">הבא ←</button></div>
   <p class="note fbhint">אפשר לדפדף בלחיצה על העמוד, בחיצים במקלדת או בהחלקה באצבע.</p></div></article>`;
}

function R_works() {
  const [, sec, id, sub] = parts();
  const S = sec === "stories" ? "stories" : "films";
  let inner;
  if (S === "films") { const f = FILMS.find(x => x.id === id); inner = f ? filmPage(f, sub) : `<div class="projs wkprojs">${FILMS.map(filmCard).join("")}</div>`; }
  else { const s = STORIES.find(x => x.id === id); inner = s ? storyPage(s, sub) : `<div class="projs wkprojs wkst3">${STORIES.map(storyCard).join("")}</div>`; if (s) setTimeout(fbInit, 0); }
  return head(tabs(S)) + inner + `</div></div>`;
}

/* ---------- ספר מדפדף ---------- */
const PW = 450, PH = 600;
let FB = null;
const storyText = async s => { if (s.text) return s.text; const r = await fetch(s.file); s.text = await r.json(); return s.text; };

/* עימוד הטקסט לעמודים בגודל קבוע */
const em = t => esc(t).replace(/\*([^*\s]+)\*/g, "<em>$1</em>");   /* מילים בנטוי: *מילה* */
function paginate(P, imgs, pics, brk, plain) {
  const m = document.createElement("div"); m.className = "fbpage fbtext fbmeasure"; m.style.cssText = `position:absolute;visibility:hidden;left:-9999px;top:0;width:${PW}px;height:${PH}px`;
  m.innerHTML = `<div class="fbin"></div>`; document.body.appendChild(m); const box = m.firstChild;
  const pages = []; let cur = []; let pend = [];
  /* pics: איור ברוחב העמוד בראש העמוד, לפי מספר העמוד המודפס; brk: פסקה שפותחת עמוד חדש עם האיור pics.brk */
  let pic = null; const top = p => { pic = p || (pics && pics[pages.length + 2]) || null; m.classList.toggle("haspic", !!pic); m.classList.toggle("tall", !!pic && pic[2] === "tall"); }; top();
  const fits = () => box.scrollHeight <= box.clientHeight;
  const flush = () => { if (cur.length) pages.push({ t: "text", h: cur.join(""), pic }); cur = []; top(); box.innerHTML = ""; while (pend.length) pages.push({ t: "img", src: pend.shift() }); };
  P.forEach((p, i) => {
    if (brk && i === brk) { flush(); top(pics.brk); }
    if (p === "***") { if (!cur.length) return; const h = '<p class="fbsep">✦</p>'; box.insertAdjacentHTML("beforeend", h); if (fits()) cur.push(h); else flush(); return; }   /* מעבר בין סצנות */
    const cls = !plain && p.length < 40 && !/^"/.test(p) ? ' class="fbshort"' : "";
    const html = `<p${cls}>${em(p)}</p>`; box.insertAdjacentHTML("beforeend", html);
    if (fits()) cur.push(html);
    else { box.lastChild.remove(); let w = p.split(" "), first = true, guard = 0;
      /* פסקה ארוכה מתחלקת לכמה עמודים שצריך */
      while (w.length && guard++ < 50) {
        const full = first ? html : `<p class="fbrest">${em(w.join(" "))}</p>`, put = n => `<p class="fbcont${first ? "" : " fbrest"}">${em(w.slice(0, n).join(" "))}</p>`;
        box.insertAdjacentHTML("beforeend", full); if (fits()) { cur.push(full); break; } box.lastChild.remove();
        let k = first && cls ? 0 : w.length - 1;   /* שורה קצרה במרכז לא נחתכת באמצע */
        for (; k > 0; k--) { box.insertAdjacentHTML("beforeend", put(k)); const ok = fits(); box.lastChild.remove(); if (ok) break; }
        if (k) { cur.push(put(k)); w = w.slice(k); first = false; }
        flush(); } }
    if (imgs && imgs[i]) pend.push(imgs[i]);
  });
  flush(); m.remove(); return pages;
}

async function buildPages(s, mode) {
  if (mode === "comic") return [{ t: "comic", src: s.comic[0], cover: 1 }, ...s.comic.slice(1).map(src => ({ t: "comic", src })), { t: "end" }];
  const P = await storyText(s); /* העימוד חייב את הגופן עצמו: טוענים אותו במפורש לפני המדידה */
  try { await Promise.race([Promise.all(['16.5px "Frank Ruhl Libre"', 'italic 16.5px "Frank Ruhl Libre"'].map(f => document.fonts.load(f, "אבגd1.,\"' " + P.join("").slice(0, 4000)))), new Promise(r => setTimeout(r, 5000))]); await document.fonts.ready; } catch (e) {}
  const body = paginate(P, s.imgs, s.pics, s.brk, s.plain);
  return [{ t: "cover", src: s.bookCover || s.cover, n: s.n, s }, { t: "title", n: s.n, s }, ...body, { t: "end" }];
}

const pageHtml = (p, i, total) => {
  if (!p) return `<div class="fbpage fbblank"></div>`;
  const num = i > 1 && p.t === "text" ? `<span class="fbnum">${i}</span>` : "";
  if (p.t === "cover") return `<div class="fbpage fbcover${p.s.long ? " long" : ""}${p.s.fullCover ? " full" : ""}"><img src="${p.src}" alt="${p.s.fullCover ? `כריכת ${esc(p.n)}, מאת דניאל רימון` : ""}" draggable="false">${p.s.fullCover ? "" : `<div class="fbct"><h4>${esc(p.n)}</h4><span>מאת דניאל רימון</span></div>`}</div>`;
  if (p.t === "title") return `<div class="fbpage fbtitle${p.s.long ? " long" : ""}"><div><small>סיפור מאת</small><span>דניאל רימון</span><h4>${esc(p.n)}</h4><i>✦ ✦ ✦</i><p>${p.s.dedic || esc(p.s.sub || p.s.genre)}</p>${p.s.credit ? `<div class="fbcred"><span>${esc(p.s.credit)}</span><b class="fblogo" role="img" aria-label="הלוגו של קהילת אורות הצפון">\uE027</b></div>` : ""}</div></div>`;
  if (p.t === "text") return `<div class="fbpage fbtext${p.pic ? " haspic" + (p.pic[2] ? " " + p.pic[2] : "") : ""}">${p.pic ? `<img class="fbpic" src="img/works/${p.pic[0]}.jpg?v=5" alt="${esc(p.pic[1])}" draggable="false">` : `<div class="fbhead">${esc(FB.s.n)}</div>`}<div class="fbin">${p.h}</div>${num}</div>`;
  if (p.t === "img") return `<div class="fbpage fbimg"><img src="${p.src}" alt="איור מתוך הסיפור" loading="lazy" draggable="false"></div>`;
  if (p.t === "comic") return `<div class="fbpage fbcomic"><img src="${p.src}" alt="עמוד ${i + 1} בקומיקס" ${i > 2 ? 'loading="lazy"' : ""} draggable="false"></div>`;
  const st = FB.s, cm = FB.mode === "comic";
  return `<div class="fbpage fbend"><div><h4>סוף</h4><p>אהבתם את הסיפור?<br>ספרו לנו מה חשבתם.</p><a class="btn fire" href="#contact">לכתוב לדניאל</a>${st.comic ? `<a class="btn ghost" href="#works/stories/${st.id}/${cm ? "book" : "comic"}">${cm ? "📖 לקריאה בגרסת הספר" : "💬 לגרסת הקומיקס"}</a>` : ""}${st.other ? `<a class="btn ghost" href="#works/stories/${st.other[0]}/book">${esc(st.other[1])}</a>` : `<a class="btn ghost" href="#works/stories">📚 לכל הסיפורים</a>`}${!cm && st.src ? `<p class="fbsrc">${st.src}</p>` : ""}</div></div>`;
};

const single = () => innerWidth < 820;
function fbRender() {
  const el = $("#fbbook"); if (!el || !FB) return; const P = FB.pages, sg = single();
  el.classList.toggle("one", sg);
  if (sg) { el.innerHTML = `<div class="fbleaf1">${pageHtml(P[FB.i], FB.i, P.length)}</div>`; }
  else { const n = Math.ceil(P.length / 2); let h = "";
    for (let k = 0; k < n; k++) { const fl = k < FB.leaf; h += `<div class="fbleaf${fl ? " flip" : ""}" data-k="${k}" style="z-index:${fl ? k + 1 : n - k}"><div class="fbf">${pageHtml(P[2 * k], 2 * k, P.length)}</div><div class="fbb">${pageHtml(P[2 * k + 1], 2 * k + 1, P.length)}</div></div>`; }
    el.innerHTML = h; }
  fbScale(); fbPos();
}
function fbPos() { const P = FB.pages, sg = single(), pos = $("#fbpos"); if (!pos) return;
  const last = sg ? P.length - 1 : Math.floor(P.length / 2);
  const at = sg ? FB.i : FB.leaf;
  pos.textContent = sg ? `עמוד ${FB.i + 1} מתוך ${P.length}` : FB.leaf === 0 ? "כריכה" : 2 * FB.leaf - 1 >= P.length - 1 ? `עמוד ${P.length - 1} מתוך ${P.length - 1}` : `עמודים ${2 * FB.leaf - 1}–${2 * FB.leaf} מתוך ${P.length - 1}`;
  document.querySelectorAll("[data-fb=prev]").forEach(b => b.disabled = at <= 0);
  document.querySelectorAll("[data-fb=next]").forEach(b => b.disabled = at >= last);
  $("#fbbook").classList.toggle("closed", !sg && FB.leaf === 0);
  $("#fbbook").classList.toggle("ended", !sg && FB.leaf >= Math.ceil(P.length / 2)); fbScale();
}
function fbScale() { const st = document.querySelector(".fbstage"), el = $("#fbbook"); if (!st || !el) return;
  const w = single() ? PW : PW * 2, avail = Math.min(st.clientWidth, innerWidth - 24), hAvail = Math.max(320, innerHeight - (single() ? 200 : 250));
  const s = Math.min(avail / w, hAvail / PH, 1.2), tx = single() || !FB ? 0 : FB.leaf === 0 ? PW / 2 : FB.leaf >= Math.ceil(FB.pages.length / 2) ? -PW / 2 : 0; el.style.transform = `scale(${s}) translateX(${tx}px)`; st.style.height = PH * s + "px"; el.style.width = w + "px"; }
function fbGo(d) { if (!FB || FB.busy) return; const P = FB.pages;
  if (single()) { const ni = FB.i + d; if (ni < 0 || ni >= P.length) return; const lf = document.querySelector(".fbleaf1"); FB.busy = 1;
    lf.classList.add(d > 0 ? "outn" : "outp"); setTimeout(() => { FB.i = ni; fbRender(); const l2 = document.querySelector(".fbleaf1"); l2.classList.add(d > 0 ? "inn" : "inp"); requestAnimationFrame(() => requestAnimationFrame(() => l2.classList.remove("inn", "inp"))); FB.busy = 0; }, 260); return; }
  const n = Math.ceil(P.length / 2), nl = FB.leaf + d; if (nl < 0 || nl > Math.floor(P.length / 2)) return;
  const k = d > 0 ? FB.leaf : FB.leaf - 1, leaf = document.querySelector(`.fbleaf[data-k="${k}"]`); FB.busy = 1;
  leaf.style.zIndex = 100; leaf.classList.toggle("flip", d > 0); FB.leaf = nl; FB.i = Math.max(0, 2 * nl - 1);
  setTimeout(() => { leaf.style.zIndex = d > 0 ? k + 1 : n - k; FB.busy = 0; }, 720); fbPos(); }

async function fbInit() {
  const box = $("#fbk"); if (!box) return; const s = STORIES.find(x => x.id === box.dataset.story), mode = box.dataset.mode;
  const key = s.id + mode;
  if (!FB || FB.key !== key) { $("#fbbook").innerHTML = `<p class="fbload">טוען את הספר…</p>`; FB = { key, mode, s, pages: await buildPages(s, mode), i: 0, leaf: 0 }; }
  if (!$("#fbbook")) return; fbRender();
  setTimeout(() => { const t = $(".wkread .wkft"); if (t) scrollTo({ top: Math.max(0, t.getBoundingClientRect().top + scrollY - 80), behavior: "smooth" }); }, 80);
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-fb]"); if (b) { fbGo(b.dataset.fb === "next" ? 1 : -1); return; }
  const pg = e.target.closest("#fbbook"); if (pg && !e.target.closest("a,button")) { const r = pg.getBoundingClientRect(); fbGo(e.clientX < r.left + r.width / 2 ? 1 : -1); return; }
  const g = e.target.closest("[data-goart]"); if (g) window._art = g.dataset.goart;
});
addEventListener("keydown", e => { if (!$("#fbk") || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || "")) return; if (e.key === "ArrowLeft") { e.preventDefault(); fbGo(1); } if (e.key === "ArrowRight") { e.preventDefault(); fbGo(-1); } });
let tx = null; addEventListener("touchstart", e => { if (e.target.closest && e.target.closest("#fbbook")) tx = e.touches[0].clientX; }, { passive: true });
addEventListener("touchend", e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 40) fbGo(dx > 0 ? 1 : -1); }, { passive: true });
let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if ($("#fbk") && FB) { if (single()) FB.i = Math.min(FB.i, FB.pages.length - 1); else FB.leaf = Math.ceil(FB.i / 2); fbRender(); } }, 150); });

window.R_works = R_works; window.WORKS = { FILMS, STORIES };
if (window.R2) { window.R2.works = R_works; }
const v0 = location.hash.slice(1).split("/")[0]; if (v0 === "works" && $("#v-works")) $("#v-works").innerHTML = R_works();
})();
