/* חיבור האתר ל־Firebase (במקום המאגר של Claude) */
window.FB_CONFIG = {
  apiKey: "AIzaSyBCqu-ct77x0v1Dkku69FUSSDtT10Pq5Pc",
  authDomain: "anotherworldbook-3b1ce.firebaseapp.com",
  projectId: "anotherworldbook-3b1ce",
  storageBucket: "anotherworldbook-3b1ce.firebasestorage.app",
  messagingSenderId: "961776949300",
  appId: "1:961776949300:web:bfbdf60d699e5068b25261"
};
window.FB_OWNER = "UYBoSTxEuCSmcaG7Dn8S7k0P2Kn2";
(function () {
  if (!window.firebase) return;
  firebase.initializeApp(window.FB_CONFIG);
  const auth = firebase.auth(), db = firebase.firestore();
  const ready = new Promise(res => {
    const un = auth.onAuthStateChanged(u => {
      if (u) { un(); res(u); }
      else auth.signInAnonymously().catch(() => { un(); res(null); });
    });
  });
  /* תמונה מוקטנת שנשמרת ישירות במאגר */
  const shrink = f => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => {
      const k = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      res(c.toDataURL("image/jpeg", 0.8)); }; im.onerror = rej; im.src = r.result; };
    r.onerror = rej; r.readAsDataURL(f);
  });
  window.claude = {
    use: async name => {
      const u = await ready; if (!u) return null;
      if (name === "db") return db;
      if (name === "user") return { id: async () => u.uid, isOwner: async () => u.uid === window.FB_OWNER };
      if (name === "assets") return { upload: async f => ({ id: "", url: await shrink(f) }) };
      return null;
    }
  };
  /* כניסת מנהל: כתובת האתר + #admin */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function adminBox() {
    if (location.hash !== "#admin") return;
    let o = document.getElementById("fbadm"); if (o) o.remove();
    o = document.createElement("div"); o.id = "fbadm";
    o.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(5,8,16,.85);display:grid;place-items:center;padding:20px;direction:rtl;font-family:inherit";
    const u = auth.currentUser, isOwn = u && !u.isAnonymous;
    o.innerHTML = `<div style="background:#121a2e;border:1px solid #b08a4a;border-radius:16px;padding:24px;max-width:360px;width:100%;color:#efe3c6">
      <h3 style="margin:0 0 12px;color:#e8c27a">כניסת מנהל</h3>
      ${isOwn ? `<p>מחובר כ־${esc(u.email || "")}${u.uid === window.FB_OWNER ? " (מנהל האתר)" : " – אבל זה לא חשבון המנהל"}.</p>
        <button id="fbout" style="padding:10px 16px;border-radius:10px;border:0;background:#c0392b;color:#fff;cursor:pointer">יציאה</button>`
      : `<label style="display:block;margin-bottom:8px">מייל<input id="fbm" type="email" autocomplete="username" style="width:100%;padding:10px;border-radius:8px;border:1px solid #555;margin-top:4px"></label>
        <label style="display:block;margin-bottom:12px">סיסמה<input id="fbp" type="password" autocomplete="current-password" style="width:100%;padding:10px;border-radius:8px;border:1px solid #555;margin-top:4px"></label>
        <button id="fbin" style="padding:10px 16px;border-radius:10px;border:0;background:#e8843c;color:#1a0f05;font-weight:700;cursor:pointer">כניסה</button>
        <p id="fberr" style="color:#ff9a8a;min-height:1.2em"></p>`}
      <p style="margin-top:12px"><a href="#portal" style="color:#e8c27a">חזרה לאתר</a></p></div>`;
    document.body.appendChild(o);
    const go = document.getElementById("fbin");
    if (go) go.onclick = async () => {
      const e = document.getElementById("fberr"); e.textContent = "מתחבר...";
      try { await auth.signInWithEmailAndPassword(document.getElementById("fbm").value.trim(), document.getElementById("fbp").value); location.hash = "#portal"; location.reload(); }
      catch (err) { e.textContent = "המייל או הסיסמה לא נכונים."; }
    };
    const out = document.getElementById("fbout");
    if (out) out.onclick = async () => { await auth.signOut(); location.hash = "#portal"; location.reload(); };
  }
  window.addEventListener("hashchange", () => { const o = document.getElementById("fbadm"); if (o && location.hash !== "#admin") o.remove(); adminBox(); });
  ready.then(adminBox);
})();
