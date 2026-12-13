// =====================================================================
//  MAQAAR — server-ka lacag-bixinta Sifalo Pay (Cloudflare Worker)
//
//  1) App-ku wuxuu u soo diraa  POST /start {bookingId}
//     → server-ku wuxuu Sifalo ka furaa bog lacag-bixin (EVC, Zaad,
//       Sahal, eDahab, kaadh), wuxuuna app-ka u celiyaa link-ga.
//  2) Marka macmiilku bixiyo, Sifalo wuxuu ku soo celinayaa
//     GET /return/<bookingId>?sid=...  → server-ku wuxuu Sifalo ka
//     hubiyaa (verify), kadibna ballanta Firebase-ka ku calaamadiyaa
//     "paid: true", kadibna macmiilka dib ugu celiyaa app-ka.
//
//  3) Lacag toos ah (PIN taleefanka):  POST /charge {bookingId, account}
//     iyo  POST /status {bookingId}  (hubin inta PIN-ka la sugayo)
//
//  Sirta (Settings → Variables and Secrets) — HA KU QORIN KOODHKAN:
//    SIFALO_USER      API username-ka Sifalo (su_...)
//    SIFALO_KEY       API key-ga Sifalo            (Secret)
//    SIFALO_MODE      "live" ama "sandbox"
//    FB_API_KEY       Firebase apiKey
//    FB_PROJECT       maqaar
//    PAY_EMAIL        email-ka koontada lacag-bixinta (Firebase user)
//    PAY_PASSWORD     furaha sirta ah ee koontadaas  (Secret)
//    APP_URL          https://maqaar.com/
//
//  4) Ogeysiisyada taleefanka (Web Push) — sir cusub looma baahna:
//     GET  /push/key       furaha guud (VAPID) — worker-ka ayaa abuura mar keliya
//     POST /push/sub       {pid, endpoint, idToken}  milkiile/shaqaale ayaa is-diiwaangeliya
//     POST /push/notify    {bookingId, idToken}      bukaanka kadib ballanta
//     POST /push/test      {pid, idToken}            tijaabo
//     GET  /push/msg?id=   service worker-ka ayaa fariinta akhriya
// =====================================================================

const SIFALO = {
  live: {
    gateway: "https://api.sifalopay.com/gateway/",
    verify: "https://api.sifalopay.com/gateway/verify.php",
    checkout: "https://pay.sifalo.com/checkout/",
  },
  sandbox: {
    gateway: "https://spay-api.sifalo.net/gateway/",
    verify: "https://spay-api.sifalo.net/gateway/verify.php",
    checkout: "https://pay.sifalo.net/checkout/",
  },
};
const ID_RE = /^[A-Za-z0-9_\-]{6,200}$/;

export default {
  // Maalin kasta (cron): sawirrada la-tashiga si toos ah u tirtir · 30 maalmood kadib jawaabta, 60 maalmood haddii aan laga jawaabin
  async scheduled(event, env, ctx) { ctx.waitUntil(purgeOld(env).catch(() => {})); ctx.waitUntil(backupAll(env).catch(() => {})); },
  // /charge wuxuu sii socdaa xitaa haddii macmiilku xiriirka gooyo (tusaale marka fariinta PIN-ka furanto)
  async fetch(req, env, ctx) {
    const p = this.main(req, env);
    try { if (ctx && new URL(req.url).pathname === "/charge") ctx.waitUntil(p.catch(() => {})); } catch (e) {}
    return p;
  },
  async main(req, env) {
    const url = new URL(req.url);
    // Domain-ka rasmiga ah: maqaar.com (github.io wuxuu si toos ah ugu wareejinayaa)
    const app0 = env.APP_URL || "https://maqaar.com/";
    const app = /github\.io/.test(app0) ? "https://maqaar.com/" : app0;
    const ORIGINS = [new URL(app).origin, "https://maqaar.com", "https://www.maqaar.com", "https://rijaal503-prog.github.io"];
    const reqOrigin = req.headers.get("Origin") || "";
    const appOrigin = ORIGINS.includes(reqOrigin) ? reqOrigin : new URL(app).origin;
    const cors = {
      "Access-Control-Allow-Origin": appOrigin,
      "Vary": "Origin",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };
    const reply = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, "Content-Type": "application/json" } });
    const back = (q) => Response.redirect(`${app}${app.includes("?") ? "&" : "?"}${q}`, 302);
    const sf = SIFALO[env.SIFALO_MODE === "sandbox" ? "sandbox" : "live"];

    if (req.method === "OPTIONS") return new Response(null, { headers: cors });

    // ---------- 4) Ogeysiisyada taleefanka ----------
    if (url.pathname.startsWith("/push/")) {
      try { return await pushRoute(req, env, url, reply, app); }
      catch (e) { return reply({ ok: false, msg: "Ogeysiiska khalad ayaa ka dhacay.", err: String(e && e.message || e).slice(0, 160) }, 500); }
    }

    // ---------- 5) Xarun cusub ayaa is-diiwaangelisay → WhatsApp + ogeysiis maamulka ----------
    if (req.method === "POST" && url.pathname === "/notify/reg") {
      try { return await regRoute(req, env, reply, app); }
      catch (e) { return reply({ ok: false, err: String(e && e.message || e).slice(0, 160) }, 500); }
    }

    // ---------- 1) Bilow lacag-bixinta ----------
    if (req.method === "POST" && (url.pathname === "/" || url.pathname === "/start")) {
      let body;
      try { body = await req.json(); } catch (e) { return reply({ ok: false, msg: "Codsi khaldan." }, 400); }
      const bookingId = String(body.bookingId || "");
      if (!ID_RE.test(bookingId)) return reply({ ok: false, msg: "Ballan lama helin." }, 400);
      try {
        const token = await fbSignIn(env);
        const b = await getBooking(env, token, bookingId);
        if (!b) return reply({ ok: false, msg: "Ballan lama helin." }, 404);
        if (b.paid === true) return reply({ ok: true, already: true, msg: "Lacagta horay ayaa loo bixiyay ✓" });
        if (b.status === "cancelled") return reply({ ok: false, msg: "Ballantan waa la joojiyay." }, 400);
        const amount = await serverAmount(env, token, bookingId, b);
        if (amount == null) return reply({ ok: false, msg: "Adeegga ballanta lama helin. Dib u ballanso." }, 400);
        if (!(amount > 0)) return reply({ ok: false, msg: "Ballantan lacag online uma baahna." }, 400);

        const returnUrl = `${url.origin}/return/${bookingId}`;
        const s = await sifaloStart(env, sf, { amount, orderId: `${bookingId}_${Date.now().toString(36)}`, returnUrl, webhookUrl: `${url.origin}/hook/${bookingId}` });
        if (!s.ok) return reply({ ok: false, msg: s.msg || "Sifalo lama gaari karo hadda. Isku day mar kale." }, 502);
        return reply({ ok: true, url: s.url });
      } catch (e) {
        return reply({ ok: false, msg: "Khalad ayaa dhacay. Isku day mar kale.", err: String(e && e.message || e).slice(0, 160) }, 500);
      }
    }

    // ---------- 1b) Lacag toos ah: PIN ayaa taleefanka macmiilka ku soo booda ----------
    if (req.method === "POST" && (url.pathname === "/charge" || url.pathname === "/status")) {
      let body;
      try { body = await req.json(); } catch (e) { return reply({ ok: false, msg: "Codsi khaldan." }, 400); }
      const bookingId = String(body.bookingId || "");
      if (!ID_RE.test(bookingId)) return reply({ ok: false, msg: "Ballan lama helin." }, 400);
      try {
        const token = await fbSignIn(env);
        const b = await getBooking(env, token, bookingId);
        if (!b) return reply({ ok: false, msg: "Ballan lama helin." }, 404);
        if (b.paid === true) return reply({ ok: true, paid: true, msg: "Lacagta waa la helay ✓" });
        if (b.status === "cancelled") return reply({ ok: false, msg: "Ballantan waa la joojiyay." }, 400);
        // /status: lacagta horay loo xisaabiyay (snapshot) · /charge: server-ka ayaa dib u xisaabiya oo kaydiya
        const amount = url.pathname === "/status" ? Number(b.fee) : await serverAmount(env, token, bookingId, b);
        if (amount == null) return reply({ ok: false, msg: "Adeegga ballanta lama helin. Dib u ballanso." }, 400);
        if (!(amount > 0)) return reply({ ok: false, msg: "Ballantan lacag online uma baahna." }, 400);

        // --- /status: hubi lacag sugaysa ---
        if (url.pathname === "/status") {
          // paySid weli lama kaydin (codsigu wuu socdaa ama webhook ayaa iman doona): sug, ha u sheegin fashil
          if (!b.paySid) return reply({ ok: true, pending: true, msg: "Weli waa la sugayaa xaqiijinta lacagta." });
          const v = await sifaloVerify(sf, b.paySid);
          const okAmount = v.amount == null || Math.abs(Number(v.amount) - amount) < 0.01;
          if (v.success && okAmount) { await markPaid(env, token, bookingId, b.paySid, v.method, b.status); return reply({ ok: true, paid: true, msg: "Lacagta waa la helay ✓" }); }
          if (v.code === "603" || v.code == null) return reply({ ok: true, pending: true, msg: "Weli waa la sugayaa PIN-ka." });
          return reply({ ok: false, msg: codeMsg(v.code, v.response) });
        }

        // --- /charge: ilaali lacag laba jeer la jaro: codsi PIN ah oo 2 daqiiqo gudahood la diray → hubi, ha dirin mid cusub ---
        if (b.paySid && b.payAt && Date.now() - Date.parse(b.payAt) < 120000) {
          const v0 = await sifaloVerify(sf, b.paySid);
          const ok0 = v0.amount == null || Math.abs(Number(v0.amount) - amount) < 0.01;
          if (v0.success && ok0) { await markPaid(env, token, bookingId, b.paySid, v0.method, b.status); return reply({ ok: true, paid: true, msg: "Lacagta waa la helay ✓" }); }
          if (v0.code === "603" || v0.code == null) return reply({ ok: true, pending: true, msg: "Codsi lacag ayaa horay loo diray. Geli PIN-ka ama sug daqiiqad." });
        }
        // --- /charge: dir codsiga PIN-ka ---
        let acc = walletAccount(body.account || b.payFrom || b.phone);
        // Premier Wallet (Premier Bank): Sifalo waxay rabtaa 00252 + lambarka, gateway "pbwallet"
        if (acc && body.wallet === "pbwallet") acc = { account: "00252" + acc.local, local: acc.local, gateway: "pbwallet" };
        else if (!acc && body.wallet === "pbwallet") { const x = String(body.account || "").replace(/\D/g, "").replace(/^(00)?252/, "").replace(/^0/, ""); if (/^[679]\d{8}$/.test(x)) acc = { account: "00252" + x, local: x, gateway: "pbwallet" }; }
        if (!acc) return reply({ ok: false, msg: "Lambarka lacagta sax ma aha. Tusaale: 615123456, 634123456, 907123456 ama 625123456." }, 400);
        // 252 + lambarka (eDahab iyo Waafi labadaba waa la xaqiijiyay inay gaaraan shirkadda)
        const forms = [acc.account];
        let j = {}, code = "";
        for (const account of forms) {
          const orderId = `${bookingId}_${Date.now().toString(36)}`; // order_id cusub isku day kasta
          const r = await fetch(sf.gateway, {
            method: "POST",
            headers: { Authorization: basicAuth(env), "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              account, gateway: acc.gateway, amount: amount.toFixed(2), currency: "USD",
              order_id: orderId, webhook_url: `${url.origin}/hook/${bookingId}`,
            }),
          });
          j = {};
          try { j = JSON.parse(await r.text()); } catch (e) {}
          code = String(j.code ?? "");
          console.log("charge", JSON.stringify({ gw: acc.gateway, fmt: account.length, http: r.status, code, resp: String(j.response || j.message || "").slice(0, 120) }));
        }
        const sid = String(j.sid || "");
        if (sid) await patchFields(env, token, bookingId, { paySid: { stringValue: sid.slice(0, 80) }, payFrom: { stringValue: acc.account }, payAt: { timestampValue: new Date().toISOString() }, payStatus: { stringValue: "processing" } });
        if (acc.gateway === "edahab" && code === "600") return reply({ ok: false, msg: codeMsg("600", "Receiver is not available") });
        if (code === "601") { await markPaid(env, token, bookingId, sid, acc.gateway, b.status); return reply({ ok: true, paid: true, msg: "Lacagta waa la helay ✓" }); }
        if (code === "603") return reply({ ok: true, pending: true, msg: "Geli PIN-ka taleefankaaga." });
        try { await patchFields(env, token, bookingId, { payStatus: { stringValue: "failed" } }); } catch (e) {}
        return reply({ ok: false, msg: codeMsg(code, j.response) });
      } catch (e) {
        return reply({ ok: false, msg: "Khalad ayaa dhacay. Isku day mar kale.", err: String(e && e.message || e).slice(0, 160) }, 500);
      }
    }

    // ---------- 1c) Webhook-ka Sifalo: had iyo jeer waa la hubiyaa (verify) ----------
    if (req.method === "POST" && url.pathname.startsWith("/hook/")) {
      const bookingId = url.pathname.slice("/hook/".length);
      if (!ID_RE.test(bookingId)) return new Response("bad", { status: 400 });
      try {
        let sid = "";
        try { const t = await req.text(); try { sid = JSON.parse(t).sid || ""; } catch (e) { sid = new URLSearchParams(t).get("sid") || ""; } } catch (e) {}
        const token = await fbSignIn(env);
        const b = await getBooking(env, token, bookingId);
        if (!b || b.paid === true) return new Response("ok");
        sid = sid || b.paySid || "";
        if (!sid) return new Response("ok");
        const v = await sifaloVerify(sf, sid);
        const okAmount = v.amount == null || Math.abs(Number(v.amount) - Number(b.fee)) < 0.01;
        const okOrder = v.orderId == null || String(v.orderId) === bookingId || String(v.orderId).startsWith(bookingId + "_");
        if (v.success && okAmount && okOrder) await markPaid(env, token, bookingId, sid, v.method, b.status);
        return new Response("ok");
      } catch (e) { return new Response("err", { status: 500 }); }
    }

    // ---------- 2) Sifalo ayaa macmiilka soo celinaya ----------
    if (req.method === "GET" && url.pathname.startsWith("/return/")) {
      // Sifalo waxay ku dari kartaa ?sid=...&order_id=... ; si ammaan ah u akhri
      const rawId = decodeURIComponent(url.pathname.slice("/return/".length)).split(/[?&]/)[0];
      const bookingId = ID_RE.test(rawId) ? rawId : String(url.searchParams.get("order_id") || "");
      const sid = String(url.searchParams.get("sid") || (url.pathname.match(/sid=([^&/]+)/) || [])[1] || "");
      if (!ID_RE.test(bookingId)) return back("payfail=1");
      try {
        const token = await fbSignIn(env);
        let b = await getBooking(env, token, bookingId);
        if (!b) return back("payfail=1");
        if (b.paid !== true && !sid) { await new Promise((r) => setTimeout(r, 2500)); b = await getBooking(env, token, bookingId) || b; } // webhook-ga ayaa laga yaabaa inuu horay u yimid
        if (b.paid === true) return back(`paid=${encodeURIComponent(bookingId)}`);
        if (!sid) return back(`payfail=${encodeURIComponent(bookingId)}`);
        const v = await sifaloVerify(sf, sid);
        const okAmount = v.amount == null || Math.abs(Number(v.amount) - Number(b.fee)) < 0.01;
        const okOrder = v.orderId == null || String(v.orderId) === bookingId || String(v.orderId).startsWith(bookingId + "_");
        if (!(v.success && okAmount && okOrder)) return back(`payfail=${encodeURIComponent(bookingId)}`);
        await markPaid(env, token, bookingId, sid, v.method, b.status);
        return back(`paid=${encodeURIComponent(bookingId)}`);
      } catch (e) {
        return back(`payfail=${encodeURIComponent(bookingId)}`);
      }
    }

    return reply({ ok: true, msg: "Maqaar payments (Sifalo)" });
  },
};

// ---------------- Khidmadda ballanta (server-ka ayaa go'aamiya) ----------------
// Qiimaha adeegga waxaa laga akhriyaa xarunta (doctors/{id}); boqolleyda waxaa laga akhriyaa cfg/fees (maamulka oo keliya ayaa beddeli kara).
// Kala horreynta: adeeg > xarun > qayb > guud (5%). Xarunta/Guriga: online = khidmadda; Online/Sawir: online = adeegga + khidmadda.
const TZ_OFF = 3 * 3600e3;
const r2 = (x) => Math.round(Number(x) * 100) / 100;
function dec(v) {
  if (!v || typeof v !== "object") return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(dec);
  if ("mapValue" in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = dec(x); return o; }
  return null;
}
async function fsGetFull(env, token, path) {
  const r = await fetch(`${fsBase(env)}/${path}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const f = (await r.json()).fields || {}; const o = {};
  for (const [k, v] of Object.entries(f)) o[k] = dec(v);
  return o;
}
function feePctFor(cfg, p, svc) {
  const ok = (x) => x != null && x !== "" && isFinite(Number(x)) && Number(x) >= 0 && Number(x) <= 50;
  const sv = (cfg.svc || {})[`${p.id}|${svc}`]; if (ok(sv)) return Number(sv);
  const pv = (cfg.prov || {})[p.id]; if (ok(pv)) return Number(pv);
  const cv = (cfg.cat || {})[p.kind]; if (ok(cv)) return Number(cv);
  return ok(cfg.global) ? Number(cfg.global) : 5;
}
async function quote(env, token, b) {
  const pid = String(b.doctorId || "");
  if (!ID_RE.test(pid)) return null;
  const p = await fsGetFull(env, token, `doctors/${pid}`);
  if (!p) return null;
  p.id = pid;
  const cfg = (await fsGetFull(env, token, "cfg/fees")) || {};
  const td = new Date(Date.now() + TZ_OFF).toISOString().slice(0, 10);
  const free = !!p.freeOn && (!p.freeEnd || p.freeEnd >= td);
  const dOn = Number(p.disc) > 0 && Number(p.disc) <= 90 && (!p.discEnd || p.discEnd >= td);
  const dP = (x) => { x = Number(x) || 0; if (free) return 0; return dOn ? Math.round(x * (100 - Number(p.disc))) / 100 : x; };
  const svcs = Array.isArray(p.services) ? p.services : [];
  let price;
  // Xirmo (package): qiimaha xirmada ee bixiyaha ayaa la isticmaalayaa
  if (b.pkgBuy) {
    const pk = (Array.isArray(p.pkgs) ? p.pkgs : []).find((x) => x && String(x.id || "") === String(b.pkgBuy));
    if (!pk || !(Number(pk.price) > 0)) return null;
    price = Number(pk.price);
  } else if (b.service === "La-tashi sawir") price = free ? 0 : (Number(p.telePrice) || 10);
  else if (b.service === "La-tashi degdeg ah (online)") {
    const pr = svcs.map((s) => dP(s && s.price)).filter((x) => x >= 0);
    price = free ? 0 : (Number(p.telePrice) || (pr.length ? Math.min(...pr) : 9999) || 10);
  } else {
    const s = svcs.find((s) => s && String(s.name || "") === String(b.service || ""));
    if (!s) return null;
    price = dP(s.price);
  }
  price = r2(price);
  // Koodh dalacsiin (xarunta ayaa bixisa): server-ka ayaa hubiya koodhka iyo taariikhda
  let promoPct = 0;
  const pc = String(b.promo || "").trim().toUpperCase();
  if (pc && !b.pkgBuy) {
    const pr = (Array.isArray(p.promos) ? p.promos : []).find((x) => x && String(x.c || "").trim().toUpperCase() === pc && Number(x.pct) > 0 && Number(x.pct) <= 50 && (!x.end || String(x.end) >= td));
    if (pr) { promoPct = Number(pr.pct); price = r2(price * (100 - promoPct) / 100); }
  }
  const pct = feePctFor(cfg, p, b.service);
  let fee = Math.round(price * pct) / 100;
  // Habka lacag-bixinta nooc kasta (maamulka): "fee" = khidmadda oo keliya online, "all" = adeegga + khidmadda online
  const M0 = { Xarunta: "fee", Guriga: "fee", Online: "all", Sawir: "all" };
  const mv = (cfg.modes || {})[b.mode];
  const all = (mv === "all" || mv === "fee" ? mv : (M0[b.mode] || "fee")) === "all";
  // Dhimista "saaxiib keen" ($1, khidmadda Maqaar laga jaro) · ugu yaraan $0.10 online ayaa la bixiyaa
  let refCredit = 0;
  if (b.useRef === true && /^[A-Za-z0-9]{10,64}$/.test(String(b.uid || ""))) {
    const rf = (await fsGetFull(env, token, `refs/${b.uid}`)) || {};
    if ((Number(rf.earned) || 0) - (Number(rf.used) || 0) >= 1) {
      const c = all ? Math.min(1, fee) : Math.min(1, r2(fee - 0.1));
      if (c > 0) { refCredit = r2(c); fee = r2(fee - refCredit); }
    }
  }
  return { price, pct, fee, promoPct, refCredit, total: r2(price + fee), collect: all ? "all" : "fee", amount: r2(all ? price + fee : fee) };
}
// Lacagta online ee la qaadayo: had iyo jeer server-ka; ballanta waxaa lagu kaydiyaa snapshot aan isbeddelin
async function serverAmount(env, token, id, b) {
  const q = await quote(env, token, b);
  if (!q) return null;
  const same = b.feeModel === "pct" && Math.abs(Number(b.fee) - q.amount) < 0.005 && Math.abs(Number(b.bkFee) - q.fee) < 0.005
    && Math.abs(Number(b.svcPrice) - q.price) < 0.005 && Number(b.feePct) === q.pct && b.collect === q.collect
    && Number(b.promoPct || 0) === q.promoPct && Math.abs(Number(b.refCredit || 0) - q.refCredit) < 0.005;
  if (!same) {
    await patchFields(env, token, id, {
      fee: { doubleValue: q.amount }, svcPrice: { doubleValue: q.price }, feePct: { doubleValue: q.pct }, bkFee: { doubleValue: q.fee },
      total: { doubleValue: q.total }, collect: { stringValue: q.collect }, feeModel: { stringValue: "pct" },
      promoPct: { doubleValue: q.promoPct }, refCredit: { doubleValue: q.refCredit },
    });
  }
  return q.amount;
}

// ---------------- Sifalo ----------------
function basicAuth(env) {
  return "Basic " + btoa(`${env.SIFALO_USER}:${env.SIFALO_KEY}`);
}

async function sifaloStart(env, sf, { amount, orderId, returnUrl, webhookUrl }) {
  const payload = { amount: amount.toFixed(2), gateway: "checkout", currency: "USD", return_url: returnUrl, order_id: orderId, ...(webhookUrl ? { webhook_url: webhookUrl } : {}) };
  // Marka hore JSON, haddii aysan shaqeyn form-urlencoded
  const tries = [
    { "Content-Type": "application/json", body: JSON.stringify(payload) },
    { "Content-Type": "application/x-www-form-urlencoded", body: new URLSearchParams(payload).toString() },
  ];
  let lastMsg = "";
  for (const t of tries) {
    const r = await fetch(sf.gateway, {
      method: "POST",
      headers: { Authorization: basicAuth(env), "Content-Type": t["Content-Type"], Accept: "application/json" },
      body: t.body,
    });
    const txt = await r.text();
    let j = {};
    try { j = JSON.parse(txt); } catch (e) {}
    const d = j.data && typeof j.data === "object" ? j.data : j;
    const key = d.key || d.payment_key || j.key;
    const token = d.token || d.payment_token || j.token;
    if (key && token) {
      return { ok: true, url: `${sf.checkout}?key=${encodeURIComponent(key)}&token=${encodeURIComponent(token)}` };
    }
    const link = d.checkout_url || d.url || d.link;
    if (link && /^https:\/\//.test(link)) return { ok: true, url: link };
    if (r.status === 401 || r.status === 403) return { ok: false, msg: "Furayaasha Sifalo waa khalad (401). Hubi SIFALO_USER iyo SIFALO_KEY." };
    lastMsg = String(j.message || j.msg || j.error || "").slice(0, 160);
  }
  return { ok: false, msg: lastMsg ? `Sifalo: ${lastMsg}` : "" };
}

async function sifaloVerify(sf, sid) {
  const tries = [
    { ct: "application/json", body: JSON.stringify({ sid }) },
    { ct: "application/x-www-form-urlencoded", body: new URLSearchParams({ sid }).toString() },
  ];
  for (const t of tries) {
    const r = await fetch(sf.verify, { method: "POST", headers: { "Content-Type": t.ct, Accept: "application/json" }, body: t.body });
    let j = {};
    try { j = JSON.parse(await r.text()); } catch (e) { continue; }
    const d = j.data && typeof j.data === "object" ? { ...j, ...j.data } : j;
    if (d.status == null && d.code == null) continue;
    return {
      success: String(d.status).toLowerCase() === "success" && String(d.code) === "601",
      amount: d.amount ?? null,
      orderId: d.order_id ?? null,
      method: d.payment_type || d.gateway || d.payment_method || d.method || "",
      code: d.code == null ? null : String(d.code),
      response: d.response || "",
    };
  }
  return { success: false };
}

// 61/63/90 (Waafi: EVC, Zaad, Sahal) ama 62/65 (eDahab) → 2526xxxxxxxx
function walletAccount(p) {
  let x = String(p || "").replace(/\D/g, "");
  if (x.startsWith("00")) x = x.slice(2);
  if (x.startsWith("252")) x = x.slice(3);
  if (x.startsWith("0")) x = x.slice(1);
  if (!/^\d{9}$/.test(x)) return null;
  const pre = x.slice(0, 2);
  if (pre === "62" || pre === "65") return { account: "252" + x, local: x, gateway: "edahab" };
  if (["61", "63", "90", "77", "68"].includes(pre)) return { account: "252" + x, local: x, gateway: "waafi" };
  return null;
}

function codeMsg(code, response) {
  if (/receiver is not available/i.test(String(response || ""))) return "Habkan lacag-bixinta (eDahab) hadda kuma shaqaynayo Maqaar. Fadlan isticmaal EVC Plus, Zaad ama Sahal.";
  if (code === "604") return "Haraaga lacagta kuma filna. Ku shubo, kadib isku day mar kale.";
  if (code === "600") return `Lacag-bixinta waa la diiday${response ? ": " + String(response).slice(0, 80) : "."} Isku day mar kale.`;
  if (code === "0" || code === "404") return "Server-ka lacagta khalad ayaa ka dhacay. Maamulka la xiriir.";
  return "Lacag-bixinta lama dhammaystirin. Isku day mar kale.";
}

// ---------------- Firebase ----------------
async function fbSignIn(env) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${env.FB_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: env.PAY_EMAIL, password: env.PAY_PASSWORD, returnSecureToken: true }),
  });
  const j = await r.json();
  if (!j.idToken) throw new Error("firebase-signin: " + ((j.error && j.error.message) || r.status));
  return j.idToken;
}

function docUrl(env, id) {
  return `https://firestore.googleapis.com/v1/projects/${env.FB_PROJECT || "maqaar"}/databases/(default)/documents/bookings/${id}`;
}

async function getBooking(env, token, id) {
  const r = await fetch(docUrl(env, id), { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const f = (await r.json()).fields || {};
  const out = {};
  for (const [k, v] of Object.entries(f)) out[k] = v.stringValue ?? v.integerValue ?? v.doubleValue ?? v.booleanValue ?? v.timestampValue ?? null;
  return out;
}

async function patchFields(env, token, id, fields) {
  const mask = Object.keys(fields).map((k) => `updateMask.fieldPaths=${k}`).join("&");
  const r = await fetch(`${docUrl(env, id)}?${mask}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  if (!r.ok) throw new Error("firestore-update");
}

// Lacag la helay → ballanta si toos ah ayaa loo xaqiijinayaa (dhakhtarku gacanta kuma xaqiijiyo)
async function markPaid(env, token, id, sid, method, status) {
  const confirm = status === "pending" || status == null;
  const mask = ["paid", "payRef", "payNet", "paidAt", "payStatus", ...(confirm ? ["status", "confirmedAt"] : [])].map((k) => `updateMask.fieldPaths=${k}`).join("&");
  const r = await fetch(`${docUrl(env, id)}?${mask}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: {
      paid: { booleanValue: true },
      payRef: { stringValue: String(sid).slice(0, 80) },
      payNet: { stringValue: `Sifalo${method ? " · " + String(method).slice(0, 20) : ""}` },
      paidAt: { timestampValue: new Date().toISOString() },
      payStatus: { stringValue: "paid" },
      ...(confirm ? { status: { stringValue: "confirmed" }, confirmedAt: { timestampValue: new Date().toISOString() } } : {}),
    } }),
  });
  if (!r.ok) throw new Error("firestore-update");
  // Isla markiiba dhakhtarka iyo qaabilaadda u dir ogeysiis: lacagta waa la bixiyay (hal mar oo keliya)
  try { await notifyPaid(env, token, id); } catch (e) {}
  try { await refAfterPaid(env, token, id); } catch (e) {}
}

// "Saaxiib keen": (1) dhimista la isticmaalay waa la diiwaangeliyaa, (2) qofkii keenay wuxuu helaa $1 marka saaxiibku bixiyo ballantiisa koowaad
async function refAfterPaid(env, token, id) {
  const b = await getBooking(env, token, id); if (!b) return;
  const U = /^[A-Za-z0-9]{10,64}$/, uid = String(b.uid || "");
  if (!U.test(uid)) return;
  if (Number(b.refCredit) > 0 && (await fsSet(env, token, `refmark/use_${id}`, { at: Date.now() }, true))) {
    const rf = (await fsGetFull(env, token, `refs/${uid}`)) || {};
    await fsSet(env, token, `refs/${uid}`, { earned: Number(rf.earned) || 0, used: (Number(rf.used) || 0) + 1, at: Date.now() });
  }
  const ref = String(b.ref || "");
  if (!U.test(ref) || ref === uid) return;
  const prevU = (await fsWhere(env, token, "bookings", "uid", uid)).filter((x) => x.id !== id && x.paid === true);
  const ph = String(b.phone || "");
  const prevP = ph ? (await fsWhere(env, token, "bookings", "phone", ph)).filter((x) => x.id !== id && x.paid === true) : [];
  if (prevU.length || prevP.length) return;
  if (!(await fsSet(env, token, `refmark/earn_${uid}`, { at: Date.now(), by: ref, bid: id }, true))) return;
  if (ph && !(await fsSet(env, token, `refmark/earnp_${ph.replace(/[^0-9]/g, "")}`, { at: Date.now(), by: ref }, true))) return;
  const rf = (await fsGetFull(env, token, `refs/${ref}`)) || {};
  await fsSet(env, token, `refs/${ref}`, { earned: (Number(rf.earned) || 0) + 1, used: Number(rf.used) || 0, at: Date.now() });
}

async function notifyPaid(env, token, id) {
  if (!(await fsSet(env, token, `pushmsg/paid_${String(id).slice(0, 120)}`, { at: Date.now() }, true))) return;
  const b = await getBooking(env, token, id);
  if (!b || !b.doctorId) return;
  const app0 = env.APP_URL || "https://maqaar.com/";
  const app = /github\.io/.test(app0) ? "https://maqaar.com/" : app0;
  const first = String(b.name || "Bukaan").trim().split(/\s+/)[0].slice(0, 20);
  const fee = Number(b.fee) || 0;
  const what = b.mode === "Sawir" ? "📸 Su'aal sawir" : b.mode === "Online" ? "📹 La-tashi online" : String(b.service || "Ballan").slice(0, 40);
  await deliver(env, token, String(b.doctorId), { title: `💰 Lacag la bixiyay · $${fee}`, body: `${first} · ${what}${b.date ? ` · ${b.date} ${b.time || ""}` : ""} · ✓ Ballantu waa la xaqiijiyay`, url: `${app}?tab=admin`, tag: "paid-" + id, urgent: b.mode === "Online" && /degdeg/i.test(String(b.service || "")) }, app);
}

// ---------------- Ogeysiisyada (Web Push, payload la'aan) ----------------
const PUSH_HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com)$/;
const b64u = (u8) => btoa(String.fromCharCode(...new Uint8Array(u8))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64uStr = (s) => b64u(new TextEncoder().encode(s));
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 40);
function jwtPayload(t) { try { return JSON.parse(atob(String(t).split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch (e) { return {}; } }

function fsBase(env) { return `https://firestore.googleapis.com/v1/projects/${env.FB_PROJECT || "maqaar"}/databases/(default)/documents`; }
function unwrap(fields) {
  const out = {};
  for (const [k, v] of Object.entries(fields || {})) out[k] = v.stringValue ?? v.integerValue ?? v.doubleValue ?? v.booleanValue ?? v.timestampValue ?? null;
  return out;
}
function wrap(obj) {
  const f = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === "boolean") f[k] = { booleanValue: v };
    else if (typeof v === "number") f[k] = Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    else f[k] = { stringValue: String(v) };
  }
  return f;
}
async function fsGet(env, token, path) {
  const r = await fetch(`${fsBase(env)}/${path}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  return unwrap((await r.json()).fields);
}
async function fsSet(env, token, path, obj, mustNotExist) {
  const r = await fetch(`${fsBase(env)}/${path}${mustNotExist ? "?currentDocument.exists=false" : ""}`, {
    method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ fields: wrap(obj) }),
  });
  return r.ok;
}
async function fsDel(env, token, path) { await fetch(`${fsBase(env)}/${path}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }); }
async function fsWhere(env, token, coll, field, value) {
  const r = await fetch(`${fsBase(env)}:runQuery`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: coll }], where: { fieldFilter: { field: { fieldPath: field }, op: "EQUAL", value: { stringValue: value } } }, limit: 50 } }),
  });
  if (!r.ok) return [];
  return (await r.json()).filter((x) => x.document).map((x) => ({ id: x.document.name.split("/").pop(), ...unwrap(x.document.fields) }));
}

async function getVapid(env, token) {
  let d = await fsGet(env, token, "pushcfg/vapid");
  if (d && d.pub && d.jwk) return { pub: d.pub, jwk: JSON.parse(d.jwk) };
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const j = await crypto.subtle.exportKey("jwk", kp.privateKey);
  const jwk = { kty: j.kty, crv: j.crv, x: j.x, y: j.y, d: j.d };
  const pub = b64u(await crypto.subtle.exportKey("raw", kp.publicKey));
  const ok = await fsSet(env, token, "pushcfg/vapid", { pub, jwk: JSON.stringify(jwk) }, true);
  if (!ok) { d = await fsGet(env, token, "pushcfg/vapid"); if (d && d.pub) return { pub: d.pub, jwk: JSON.parse(d.jwk) }; throw new Error("vapid"); }
  return { pub, jwk };
}

async function vapidJwt(v, aud, app) {
  const key = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = b64uStr(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const body = b64uStr(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: app }));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(`${head}.${body}`));
  return `${head}.${body}.${b64u(sig)}`;
}

async function sendPush(v, endpoint, urgent, app) {
  const jwt = await vapidJwt(v, new URL(endpoint).origin, app);
  const r = await fetch(endpoint, {
    method: "POST",
    headers: { TTL: urgent ? "600" : "86400", Urgency: urgent ? "high" : "normal", Authorization: `vapid t=${jwt}, k=${v.pub}`, "Content-Length": "0" },
  });
  return r.status;
}

// Milkiile ama shaqaale ma yahay? Waxaa la akhrinayaa isagoo isticmaalaya token-kiisa (xeerarka Firestore ayaa go'aaminaya)
async function canManage(env, idToken, pid) {
  if (pid === "__admin") {
    const uid = String(jwtPayload(idToken).user_id || jwtPayload(idToken).sub || "");
    return !!(uid && /^[A-Za-z0-9]{1,128}$/.test(uid) && (await fsGet(env, idToken, `admins/${uid}`)));
  }
  if (await fsGet(env, idToken, `owners/${pid}`)) return true;
  const em = String(jwtPayload(idToken).email || "").toLowerCase();
  if (em && (await fsGet(env, idToken, `staff/${encodeURIComponent(pid + "_" + em)}`))) return true;
  return false;
}

async function deliver(env, token, pid, msg, app) {
  const v = await getVapid(env, token);
  const subs = await fsWhere(env, token, "pushsubs", "pid", pid);
  let sent = 0;
  for (const s of subs) {
    await fsSet(env, token, `pushmsg/${s.id}`, { ...msg, at: Date.now() });
    try {
      const st = await sendPush(v, s.endpoint, !!msg.urgent, app);
      if (st === 404 || st === 410) await fsDel(env, token, `pushsubs/${s.id}`);
      else if (st >= 200 && st < 300) sent++;
    } catch (e) {}
  }
  return { sent, subs: subs.length };
}

async function pushRoute(req, env, url, reply, app) {
  const P = url.pathname;
  if (req.method === "GET" && P === "/push/key") {
    const token = await fbSignIn(env);
    return reply({ ok: true, key: (await getVapid(env, token)).pub });
  }
  if (req.method === "GET" && P === "/push/msg") {
    const id = String(url.searchParams.get("id") || "");
    if (!/^[a-f0-9]{40}$/.test(id)) return reply({ ok: false }, 400);
    const token = await fbSignIn(env);
    const m = await fsGet(env, token, `pushmsg/${id}`);
    return reply(m ? { ok: true, title: m.title, body: m.body, url: m.url, tag: m.tag, urgent: m.urgent === true } : { ok: false });
  }
  if (req.method !== "POST") return reply({ ok: false }, 405);
  let body;
  try { body = await req.json(); } catch (e) { return reply({ ok: false, msg: "Codsi khaldan." }, 400); }
  const idToken = String(body.idToken || "");
  if (idToken.split(".").length !== 3) return reply({ ok: false, msg: "Fadlan gal." }, 401);

  if (P === "/push/sub" || P === "/push/test") {
    const pid = String(body.pid || "");
    if (!/^[A-Za-z0-9_\-]{1,200}$/.test(pid)) return reply({ ok: false, msg: "Xarun lama helin." }, 400);
    if (!(await canManage(env, idToken, pid))) return reply({ ok: false, msg: "Xaruntan uma lihid oggolaansho." }, 403);
    const token = await fbSignIn(env);
    if (P === "/push/test") {
      const r = await deliver(env, token, pid, { title: "🔔 Maqaar · Tijaabo", body: "Ogeysiisyadu way shaqaynayaan ✓ Ballan kasta oo cusub halkan ayay kaaga imanaysaa.", url: `${app}?tab=admin`, tag: "test" }, app);
      return reply({ ok: true, ...r });
    }
    let ep;
    try { ep = new URL(String(body.endpoint || "")); } catch (e) { return reply({ ok: false, msg: "Endpoint khaldan." }, 400); }
    if (ep.protocol !== "https:" || !PUSH_HOSTS.test(ep.hostname)) return reply({ ok: false, msg: "Endpoint lama aqbali karo." }, 400);
    const id = await sha(ep.href);
    await fsSet(env, token, `pushsubs/${id}`, { pid, endpoint: ep.href, at: Date.now() });
    return reply({ ok: true, id });
  }

  if (P === "/push/notify") {
    const bid = String(body.bookingId || "");
    if (!ID_RE.test(bid)) return reply({ ok: false }, 400);
    // Bukaanka keliya ayaa akhriyi kara ballantiisa: tani waxay caddaynaysaa inuu isagu sameeyay
    const mine = await fsGet(env, idToken, `bookings/${bid}`);
    if (!mine) return reply({ ok: false, msg: "Ballan lama helin." }, 404);
    const token = await fbSignIn(env);
    const b = await getBooking(env, token, bid);
    if (!b || b.status === "cancelled") return reply({ ok: false });
    const n = Number(b.pushN || 0);
    if (n >= 2) return reply({ ok: true, skip: true });
    // Haddii lacagta la bixiyay, ogeysiiska "💰 Lacag la bixiyay" ayaa horay loo diray
    if (b.paid === true && (await fsGet(env, token, `pushmsg/paid_${bid.slice(0, 120)}`))) return reply({ ok: true, skip: true, paid: true });
    const autoOk = b.status === "pending" && !(Number(b.fee) > 0);
    await patchFields(env, token, bid, { pushN: { integerValue: String(n + 1) }, ...(autoOk ? { status: { stringValue: "confirmed" } } : {}) });
    const first = String(b.name || "Bukaan").trim().split(/\s+/)[0].slice(0, 20);
    const fee = Number(b.fee) || 0;
    const pay = b.paid === true ? " · ✓ La bixiyay" : fee > 0 ? "" : " · 🎁 Bilaash";
    let msg;
    if (b.mode === "Online" && /degdeg/i.test(String(b.service || ""))) msg = { title: "📹 Bukaan ayaa hadda kula hadlaya", body: `${first} · La-tashi degdeg ah${pay} · Fur Maqaar oo gal wicitaanka`, urgent: true, tag: "now-" + bid };
    else if (b.mode === "Sawir") msg = { title: "📸 Su'aal sawir cusub", body: `${first} · ka jawaab 24 saac gudahood${pay}`, tag: "sawir-" + bid };
    else msg = { title: "📅 Ballan cusub", body: `${first} · ${String(b.service || "").slice(0, 40)} · ${b.date} ${b.time}${pay}`, tag: "bk-" + bid };
    const r = await deliver(env, token, String(b.doctorId || ""), { ...msg, url: `${app}?tab=admin` }, app);
    return reply({ ok: true, ...r });
  }
  return reply({ ok: false }, 404);
}

// Xarun cusub: kaliya milkiilaha xarunta (owners/{pid}) ayaa codsan kara, hal mar oo keliya
async function regRoute(req, env, reply, app) {
  let body;
  try { body = await req.json(); } catch (e) { return reply({ ok: false }, 400); }
  const idToken = String(body.idToken || ""), pid = String(body.pid || "");
  if (idToken.split(".").length !== 3 || !/^[A-Za-z0-9]{10,40}$/.test(pid)) return reply({ ok: false }, 400);
  if (!(await fsGet(env, idToken, `owners/${pid}`))) return reply({ ok: false }, 403);
  const token = await fbSignIn(env);
  const d = await fsGet(env, token, `doctors/${pid}`);
  if (!d || d.pending !== true) return reply({ ok: false, skip: true });
  // hal mar oo keliya xarun kasta
  if (!(await fsSet(env, token, `pushmsg/reg_${pid}`, { at: Date.now() }, true))) return reply({ ok: true, skip: true });
  const c = (await fsGet(env, token, `contacts/${pid}`)) || {};
  const when = new Date().toLocaleString("en-GB", { timeZone: "Africa/Nairobi", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const name = String(d.name || "").slice(0, 60), clinic = String(d.clinic || "").slice(0, 60), city = String(d.city || "").slice(0, 30);
  const tel = String(c.phone || c.whatsapp || "").slice(0, 30);
  const text = `🆕 Maqaar: ${name} ayaa is-diiwaangeliyay${clinic ? ` (${clinic}, ${city})` : city ? ` (${city})` : ""} · ${when}${tel ? ` · Tel ${tel}` : ""}. Ansixi: ${app}?tab=admin`;
  const out = { ok: true, wa: false, push: 0 };
  if (env.WA_PHONE && env.WA_KEY) {
    try {
      const r = await fetch(`https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(env.WA_PHONE)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(env.WA_KEY)}`);
      out.wa = r.ok;
    } catch (e) {}
  }
  try { const r = await deliver(env, token, "__admin", { title: "🆕 Xarun cusub ayaa is-diiwaangelisay", body: `${name}${clinic ? ` · ${clinic}` : ""} · ${when}`, url: `${app}?tab=admin`, tag: "reg-" + pid }, app); out.push = r.sent; } catch (e) {}
  return reply(out);
}

// ---------- Kayd (backup) habeen kasta → Cloudflare KV (BACKUP) · 7-dii maalmood ee ugu dambeeyay ----------
// Sawirrada la-tashiga (consultData/*/ph) lama kaydiyo · xog bukaan ayuu ku jiraa: KV-ga waxaa geli kara milkiilaha akoonka Cloudflare oo keliya
async function fsListAll(env, token, path) {
  const out = []; let pt = "";
  for (let i = 0; i < 40; i++) {
    const r = await fetch(`${fsBase(env)}/${path}?pageSize=300${pt ? "&pageToken=" + encodeURIComponent(pt) : ""}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) break;
    const j = await r.json();
    for (const d of j.documents || []) { const o = { id: d.name.split("/").pop() }; for (const [k, v] of Object.entries(d.fields || {})) o[k] = dec(v); out.push(o); }
    if (!j.nextPageToken) break; pt = j.nextPageToken;
  }
  return out;
}
async function backupAll(env) {
  if (!env.BACKUP) return;
  const token = await fbSignIn(env);
  const C = ["doctors", "bookings", "reviews", "owners", "staff", "admins", "payouts", "cfg", "audit", "qa", "complaints", "wait", "reports", "rx", "refs", "stats", "contacts", "consultData", "pushsub", "ev", "errs"];
  const data = {};
  for (const c of C) { try { data[c] = await fsListAll(env, token, c); } catch (e) { data[c] = { error: String(e && e.message || e) }; } }
  data.biz = {};
  for (const p of Array.isArray(data.doctors) ? data.doctors : []) {
    for (const sub of ["sales", "stock", "moves", "exp", "notes"]) {
      try { const L = await fsListAll(env, token, `biz/${p.id}/${sub}`); if (L.length) (data.biz[p.id] = data.biz[p.id] || {})[sub] = L; } catch (e) {}
    }
  }
  const day = new Date(Date.now() + TZ_OFF).toISOString().slice(0, 10);
  const body = JSON.stringify({ at: new Date().toISOString(), data });
  await env.BACKUP.put(`bk-${day}`, body, { metadata: { bytes: body.length, n: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Array.isArray(v) ? v.length : 0])) } });
  const keys = (await env.BACKUP.list({ prefix: "bk-" })).keys.map((k) => k.name).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - 7))) await env.BACKUP.delete(k);
}

// ---------- Tirtirka tooska ah ee sawirrada (xog xasaasi ah) ----------
async function fsRange(env, token, coll, field, fromIso, toIso) {
  const r = await fetch(`${fsBase(env)}:runQuery`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: coll }], where: { compositeFilter: { op: "AND", filters: [
      { fieldFilter: { field: { fieldPath: field }, op: "GREATER_THAN_OR_EQUAL", value: { timestampValue: fromIso } } },
      { fieldFilter: { field: { fieldPath: field }, op: "LESS_THAN", value: { timestampValue: toIso } } } ] } }, limit: 100 } }),
  });
  if (!r.ok) return [];
  return (await r.json()).filter((x) => x.document).map((x) => ({ id: x.document.name.split("/").pop(), f: x.document.fields || {} }));
}
async function purgeOne(env, token, id) {
  // Sawirrada lama akhriyo (xitaa server-ku) · si toos ah ayaa loo tirtiraa 0..9
  for (let i = 0; i < 10; i++) await fsDel(env, token, `consultData/${id}/ph/${i}`);
  await fetch(`${fsBase(env)}/consultData/${id}?updateMask.fieldPaths=purged&updateMask.fieldPaths=photos`, {
    method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { purged: { booleanValue: true }, photos: { arrayValue: {} } } }),
  });
}
async function purgeOld(env) {
  const token = await fbSignIn(env), now = Date.now(), D = 864e5, iso = (t) => new Date(t).toISOString();
  let n = 0;
  // 1) La jawaabay: 30 maalmood kadib
  for (const c of await fsRange(env, token, "consultData", "answeredAt", iso(now - 120 * D), iso(now - 30 * D))) {
    if (c.f.purged && c.f.purged.booleanValue) continue;
    await purgeOne(env, token, c.id); n++;
  }
  // 2) Aan laga jawaabin: 60 maalmood kadib
  for (const c of await fsRange(env, token, "consultData", "createdAt", iso(now - 180 * D), iso(now - 60 * D))) {
    if ((c.f.purged && c.f.purged.booleanValue) || c.f.answer) continue;
    await purgeOne(env, token, c.id); n++;
  }
  return n;
}
