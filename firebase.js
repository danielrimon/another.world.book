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

  /* חשבונות במייל וסיסמה + הורדת פונטים שנרכשו */
  const uid = () => auth.currentUser && auth.currentUser.uid;
  const b64 = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(f); });
  window.FBA = {
    ready,
    email: () => { const u = auth.currentUser; return u && !u.isAnonymous ? u.email : ""; },
    signUp: async (email, pass, name) => {
      const u = auth.currentUser, cred = firebase.auth.EmailAuthProvider.credential(email, pass);
      const r = u && u.isAnonymous ? await u.linkWithCredential(cred) : await auth.createUserWithEmailAndPassword(email, pass);
      await db.collection("members").doc(r.user.uid).set({ email, name: String(name || "").slice(0, 40), at: new Date().toISOString() });
    },
    signIn: (e, p) => auth.signInWithEmailAndPassword(e, p),
    signOut: () => auth.signOut(),
    reset: e => auth.sendPasswordResetEmail(e),
    myFonts: async () => { const g = await db.collection("grants").doc(uid()).get(); return (g.exists && g.data().fonts) || []; },
    index: async fid => { const d = await db.collection("fontindex").doc(fid).get(); return (d.exists && d.data().files) || []; },
    download: async (id, name, chunks) => {
      const ids = [id].concat(Array.from({ length: Math.max(0, (chunks || 1) - 1) }, (_, i) => id + "__c" + (i + 1)));
      const parts = await Promise.all(ids.map(async x => { const d = await db.collection("fontfiles").doc(x).get(); if (!d.exists) throw 0;
        const bin = atob(d.data().data), a8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a8[i] = bin.charCodeAt(i); return a8; }));
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(parts)); a.download = name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    },
    /* מנהל בלבד */
    members: async () => (await db.collection("members").get()).docs.map(d => Object.assign({ id: d.id }, d.data())),
    grants: async () => { const o = {}; (await db.collection("grants").get()).docs.forEach(d => o[d.id] = d.data().fonts || []); return o; },
    setGrant: (id, fonts) => db.collection("grants").doc(id).set({ fonts, at: new Date().toISOString() }),
    upload: async (fid, file, onProg) => {
      if (file.size > 30e6) throw new Error("big");
      const CH = 600000, n = Math.max(1, Math.ceil(file.size / CH));
      const id = fid + "__" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      for (let i = 0; i < n; i++) {
        const part = file.slice(i * CH, (i + 1) * CH);
        await db.collection("fontfiles").doc(i ? id + "__c" + i : id).set({ font: fid, name: file.name, part: i, data: await b64(part) });
        if (onProg) onProg(i + 1, n);
      }
      const files = await window.FBA.index(fid); files.push({ id, name: file.name, size: file.size, chunks: n });
      await db.collection("fontindex").doc(fid).set({ files });
    },
    remove: async (fid, id) => {
      const files = await window.FBA.index(fid), f = files.find(x => x.id === id) || {};
      for (let i = 0; i < (f.chunks || 1); i++) await db.collection("fontfiles").doc(i ? id + "__c" + i : id).delete();
      await db.collection("fontindex").doc(fid).set({ files: files.filter(x => x.id !== id) });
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
