/* Rätselspiel – Hauptseite mit Kacheln, Rätselseite, Trainingslager, Antworten und Benachrichtigung */
(function () {
  "use strict";
  var CFG = window.FRIDOLIN_CONFIG || {};
  var T = CFG.t || {};
  var PAGES = CFG.pages || { home: "index.html", puzzle: "raetsel.html", training: "training.html" };
  var STORE = (CFG.storage || "fridolin") + ".";
  var DATA = window.FRIDOLIN_DATA || { tiles: {} };
  var SD = window.SchneeDoku, el = SD.el;
  var ORD = ["Erstes", "Zweites", "Drittes", "Viertes", "Fünftes", "Sechstes", "Siebtes", "Achtes", "Neuntes", "Zehntes"];
  var ICONS = ["🔎", "✉️", "🖼️", "✏️", "🧠", "⭐", "🎁", "🔔", "🕯️", "❄️"];
  function tx(k, d) { return T[k] != null ? T[k] : d; }

  /* ---------- Speicher ---------- */
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(STORE + k)); return v == null ? d : v; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(STORE + k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- Code entschlüsseln ---------- */
  function norm(s) {
    return String(s || "").toUpperCase().replace(/Ä/g, "AE").replace(/Ö/g, "OE").replace(/Ü/g, "UE").replace(/ß/g, "SS").replace(/[^A-Z0-9]/g, "");
  }
  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function decrypt(blob, code) {
    if (!blob) return Promise.reject(new Error("keine Daten"));
    if (!window.crypto || !crypto.subtle) return Promise.reject(new Error("Browser kann nicht entschlüsseln"));
    var enc = new TextEncoder();
    return crypto.subtle.importKey("raw", enc.encode(norm(code)), "PBKDF2", false, ["deriveKey"]).then(function (base) {
      return crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(blob.s), iterations: blob.i, hash: "SHA-256" },
        base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    }).then(function (key) {
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(blob.v) }, key, b64(blob.c));
    }).then(function (buf) { return JSON.parse(new TextDecoder().decode(buf)); });
  }

  /* ---------- Benachrichtigung per E-Mail (Web3Forms) ---------- */
  function queueMail(subject, lines) {
    var box = load("outbox", []);
    box.push({ subject: subject, message: lines.join("\n"), t: Date.now() });
    store("outbox", box);
    flushMail();
  }
  function flushMail() {
    if (!CFG.web3formsKey) return;
    var box = load("outbox", []);
    if (!box.length) return;
    var item = box[0];
    fetch("https://api.web3forms.com/submit", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ access_key: CFG.web3formsKey, subject: item.subject, from_name: CFG.fromName || "Rätselspiel", message: item.message })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.success) { var b = load("outbox", []); b.shift(); store("outbox", b); if (b.length) setTimeout(flushMail, 1500); }
    }).catch(function () { /* später nochmals versuchen */ });
  }
  function now() {
    try { return new Date().toLocaleString("de-CH", { timeZone: "Europe/Zurich", dateStyle: "medium", timeStyle: "short" }); }
    catch (e) { return new Date().toString(); }
  }
  function B() { return CFG.base != null ? CFG.base : "fridolin/"; }
  function H(s) { return String(s || "").split("{{BASE}}").join(B()); }
  function garland() { return el("img", { class: "girlande", src: B() + "img/girlande.png", alt: "" }); }
  function tname(i) { return (CFG.tileNames && CFG.tileNames[i]) || (ORD[i - 1] + " Rätsel"); }
  function visible() { return Math.min(CFG.tilesVisible || 1, ORD.length); }
  function puzzleUrl(i) { return PAGES.puzzle + "?n=" + i; }

  /* ---------- Code-Eingabe (Hauptseite und Rätselseite) ---------- */
  function codeBox(i, onOpen) {
    var box = el("div", { class: "lockbox" });
    var id = "code-" + i;
    box.appendChild(el("label", { for: id }, tx("codeLabel", "Code eingeben:")));
    var row = el("div", { class: "lockrow" });
    var inp = el("input", { type: "text", id: id, autocomplete: "off", autocapitalize: "characters", spellcheck: "false", placeholder: "CODE" });
    var btn = el("button", { class: "btn", type: "button" }, tx("startBtn", "Rätsel starten"));
    row.appendChild(inp); row.appendChild(btn); box.appendChild(row);
    var msg = el("div"); box.appendChild(msg);
    function go() {
      var code = inp.value;
      if (!norm(code)) { msg.className = "msg err"; msg.textContent = tx("noCode", "Ohne Code geht es nicht. Schau im Brief nach!"); return; }
      btn.disabled = true; msg.className = "hint-small"; msg.textContent = tx("checking", "Der Code wird geprüft …");
      decrypt(DATA.tiles[i], code).then(function (c) {
        var codes = load("codes", {}); codes[i] = norm(code); store("codes", codes);
        onOpen(c, norm(code));
      }).catch(function () {
        btn.disabled = false; msg.className = "msg err";
        msg.textContent = tx("wrongCode", "Dieser Code stimmt nicht.");
      });
    }
    btn.addEventListener("click", go);
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
    return box;
  }

  /* ---------- Hauptseite: Kacheln ---------- */
  function renderTiles() {
    var wrap = document.getElementById("tiles");
    var codes = load("codes", {}), solved = load("solved", {});
    for (var i = 1; i <= visible(); i++) {
      (function (i) {
        var tile = el("section", { class: "tile", id: "raetsel-" + i });
        var head = el("div", { class: "tile-head" });
        head.appendChild(el("span", { class: "ico" }, "🔒"));
        var ht = el("div"); ht.appendChild(el("h2", null, tname(i)));
        var sub = el("div", { class: "sub" }, tx("lockedSub", "Gesperrt – Code aus dem Brief nötig"));
        ht.appendChild(sub); head.appendChild(ht);
        tile.appendChild(head);
        var body = el("div", { class: "tile-body" });
        tile.appendChild(body);
        wrap.appendChild(tile);
        function unlocked(c) {
          head.querySelector(".ico").textContent = ICONS[i - 1] || "🔓";
          sub.textContent = c.subtitle || "";
          if (solved[i] && !head.querySelector(".badge")) head.appendChild(el("span", { class: "badge" }, "✔ gelöst"));
          body.innerHTML = "";
          body.appendChild(el("p", { class: "hint-small", style: "margin:0 0 10px" }, "🔓 " + tx("unlocked", "Freigeschaltet")));
          body.appendChild(el("a", { class: "btn green", href: puzzleUrl(i) }, tx("openBtn", "Zum Rätsel") + " →"));
        }
        if (codes[i]) {
          decrypt(DATA.tiles[i], codes[i]).then(unlocked).catch(function () { body.appendChild(codeBox(i, function () { location.href = puzzleUrl(i); })); });
        } else {
          body.appendChild(codeBox(i, function () { location.href = puzzleUrl(i); }));
        }
      })(i);
    }
  }

  /* ---------- Rätselseite ---------- */
  function renderPuzzlePage() {
    var box = document.getElementById("puzzle");
    var n = parseInt(new URLSearchParams(location.search).get("n") || "1", 10);
    if (!(n >= 1 && n <= visible())) n = 1;
    document.querySelectorAll("[data-ord]").forEach(function (e) { e.textContent = tname(n); });
    document.title = tname(n);
    document.body.classList.add("framed");
    document.body.style.backgroundImage = "url(" + B() + "img/rahmen" + (((n - 1) % 3) + 1) + ".jpg)";
    var codes = load("codes", {});
    function show(c) {
      box.innerHTML = "";
      document.querySelectorAll("[data-sub]").forEach(function (e) { e.textContent = c.subtitle || ""; });
      if (c.type === "schneedoku") renderSchneeDoku(n, box, c);
      else if (c.type === "geheimschrift") renderGeheim(n, box, c);
      else if (c.type === "rebus") renderRebus(n, box, c);
      else if (c.type === "nonogramm") renderNono(n, box, c);
      else if (c.type === "logik") renderLogik(n, box, c);
      else if (c.type === "finale") renderFinale(n, box, c);
      else box.appendChild(el("div", { class: "section" }, c.html || ""));
    }
    function ask() {
      box.innerHTML = "";
      var s = el("div", { class: "section" });
      s.appendChild(el("p", null, tx("needCode", "Dieses Rätsel ist noch gesperrt.")));
      s.appendChild(codeBox(n, show));
      box.appendChild(s);
    }
    if (codes[n]) decrypt(DATA.tiles[n], codes[n]).then(show).catch(ask); else ask();
  }

  function fillLegend(root) {
    root.querySelectorAll("[data-legend]").forEach(function (box) {
      [["sessel", "Sessel", "ok"], ["teppich", "Teppich", "ok"], ["bett", "Bett", "ok"],
       ["tisch", "Tisch", "no"], ["baum", "Christbaum", "no"], ["geschenke", "Geschenkstapel", "no"], ["regal", "Regal", "no"],
       ["kamin", "Kamin", "no"], ["ofen", "Ofen", "no"], ["klavier", "Klavier", "no"], ["fenster", "Fenster", "win"]].forEach(function (x) {
        var it = el("div", { class: "it " + x[2] });
        it.appendChild(SD.legendIcon(x[0]));
        it.appendChild(el("div", null, "<b>" + x[1] + "</b><br>" + (x[2] === "ok" ? "darf besetzt sein" : x[2] === "no" ? "darf nicht besetzt sein" : "am Rand, zählt zum Feld davor")));
        box.appendChild(it);
      });
    });
  }

  function renderSchneeDoku(n, b, c) {
    var base = CFG.base != null ? CFG.base : "fridolin/";
    var rules = el("div", { class: "section" }, H(c.rules));
    fillLegend(rules);
    b.appendChild(rules);
    var probe = new SD.Puzzle(c.probe, { help: true, check: true });
    b.appendChild(probe.root);
    var div = el("div", { class: "divider" });
    div.appendChild(el("p", null, tx("trainingTeaser", "Noch nicht bereit für das eigentliche Rätsel? Dann trainiere mit zwei weiteren Fällen.")));
    div.appendChild(el("a", { class: "btn green", href: PAGES.training }, "🎿 Zum Trainingslager"));
    b.appendChild(div);
    b.appendChild(garland());
    var fin = new SD.Puzzle(c.final, { help: !!CFG.finalHelp, check: false });
    fin.root.querySelector("h3").innerHTML = "🔐 Das eigentliche Rätsel: " + c.final.title;
    b.appendChild(fin.root);
    answerBox(n, c, fin.root, function () { return c.final.answerName + " hat " + c.final.loot.acc + " bewacht."; });
  }

  function answerBox(n, c, parent, headline) {
    var ab = el("div", { class: "answerbox" });
    var id = "answer-" + n;
    ab.appendChild(el("label", { for: id }, "<b>" + c.final.question + "</b>"));
    var row = el("div", { class: "lockrow" });
    var inp = el("input", { type: "text", id: id, class: "answer", autocomplete: "off", placeholder: c.final.placeholder || "Name" });
    var btn = el("button", { class: "btn", type: "button" }, "Antwort senden");
    row.appendChild(inp); row.appendChild(btn); ab.appendChild(row);
    var msg = el("div", { style: "margin-top:10px" }); ab.appendChild(msg);
    parent.appendChild(ab);
    function successMsg() {
      msg.className = "msg ok celebrate";
      msg.innerHTML = "🎉 <b>Richtig!</b> " + headline() + " " + (c.successText || "");
    }
    function showReveal(anim) {
      if (c.final.reveal && window.Nonogramm) window.Nonogramm.reveal(ab, c.final.reveal.img, c.final.reveal.word || "", anim);
    }
    if (load("solved", {})[n]) { successMsg(); showReveal(false); }
    function send() {
      var v = norm(inp.value).toLowerCase();
      if (!v) { msg.className = "msg err"; msg.textContent = tx("emptyAnswer", "Bitte zuerst eine Antwort eingeben."); return; }
      var tries = load("tries", {});
      if (c.final.answers.indexOf(v) >= 0) {
        var solvedNow = load("solved", {}), before = !!solvedNow[n];
        solvedNow[n] = Date.now(); store("solved", solvedNow);
        successMsg(); showReveal(true);
        queueMail("❄ " + (CFG.game || "Rätselspiel") + ": Rätsel " + n + " gelöst – " + c.subtitle, [
          (CFG.player || "Jemand") + " hat ein Rätsel gelöst!", "",
          "Spiel: " + (CFG.game || "") + " (" + location.host + location.pathname.replace(/[^/]*$/, "") + ")",
          "Rätsel: " + n + " (" + ORD[n - 1] + " Rätsel) – " + c.subtitle + ": " + c.final.title,
          "Eingegebene Antwort: " + inp.value.trim(),
          "Zeit: " + now(),
          "Falsche Versuche vorher: " + (tries[n] || 0),
          "Auf diesem Gerät schon früher gelöst: " + (before ? "JA – also nichts Neues (nur nochmals gelöst)" : "nein, zum ersten Mal"),
          "", "Nächstes Päckchen: " + (c.nextParcel || "–")
        ]);
      } else {
        tries[n] = (tries[n] || 0) + 1; store("tries", tries);
        msg.className = "msg err";
        msg.innerHTML = tx("wrongAnswer", "❌ Leider falsch.");
      }
    }
    btn.addEventListener("click", send);
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") send(); });
  }

  function renderGeheim(n, b, c) {
    var G = window.Geheim;
    b.appendChild(el("div", { class: "section" }, H(c.intro)));
    c.practice.forEach(function (p) { b.appendChild(new G.Decoder(p, { help: true, check: true }).root); });
    b.appendChild(garland());
    var fd = new G.Decoder(c.final.decoder, { help: !!CFG.finalHelp, check: false });
    fd.root.querySelector("h3").innerHTML = "🔐 Das eigentliche Rätsel: " + c.final.title;
    b.appendChild(fd.root);
    answerBox(n, c, fd.root, function () { return c.final.successHead || ""; });
  }

  function renderRebus(n, b, c) {
    var R = window.Rebus;
    b.appendChild(el("div", { class: "section" }, H(c.intro)));
    b.appendChild(new R.RebusSet(c.practice, { help: true, check: true }).root);
    b.appendChild(garland());
    var fs = new R.RebusSet(c.final.set, { help: !!CFG.finalHelp, check: false });
    fs.root.querySelector("h3").innerHTML = "🔐 Das eigentliche Rätsel: " + c.final.title;
    b.appendChild(fs.root);
    answerBox(n, c, fs.root, function () { return c.final.successHead || ""; });
  }

  function renderNono(n, b, c) {
    var N = window.Nonogramm;
    b.appendChild(el("div", { class: "section" }, H(c.intro)));
    c.practice.forEach(function (p) { b.appendChild(new N.Nono(p, { help: true, check: true }).root); });
    b.appendChild(garland());
    var f = new N.Nono(c.final.nono, { help: !!CFG.finalHelp, check: false });
    f.root.querySelector("h3").innerHTML = "🔐 Das eigentliche Rätsel: " + c.final.title;
    b.appendChild(f.root);
    answerBox(n, c, f.root, function () { return c.final.successHead || ""; });
  }

  function renderLogik(n, b, c) {
    var L = window.Logik;
    b.appendChild(el("div", { class: "section" }, H(c.intro)));
    c.practice.forEach(function (p) { p.story = H(p.story); b.appendChild(new L.Gitter(p, { help: true, check: true }).root); });
    c.final.grid.story = H(c.final.grid.story);
    b.appendChild(garland());
    var f = new L.Gitter(c.final.grid, { help: !!CFG.finalHelp, check: false });
    f.root.querySelector("h3").innerHTML = "🔐 Das eigentliche Rätsel: " + c.final.title;
    b.appendChild(f.root);
    answerBox(n, c, f.root, function () { return c.final.successHead || ""; });
  }

  function renderFinale(n, b, c) {
    window.Finale.render(n, b, { story: H(c.story), sceneImg: c.sceneImg, uploadTitle: c.uploadTitle, uploadIntro: H(c.uploadIntro), caption: c.caption, thanks: c.thanks },
      function (data, done) {
        var solvedNow = load("solved", {}), before = !!solvedNow[n];
        solvedNow[n] = Date.now(); store("solved", solvedNow);
        function mail(url) {
          queueMail("📸 " + (CFG.game || "Rätselspiel") + ": Foto vom Schneemann ist da!", [
            (CFG.player || "Jemand") + " hat ein Foto hochgeladen!", "",
            url ? "Foto: " + url : "Foto: (kein Bilddienst eingerichtet – das Foto ist nur auf dem Gerät gespeichert)",
            "Zeit: " + now(),
            "Schon früher ein Foto hochgeladen: " + (before ? "ja" : "nein")
          ]);
        }
        if (!CFG.imgbbKey) { mail(null); done(true); return; }
        var fd = new FormData();
        fd.append("image", data.split(",")[1]);
        fd.append("name", (CFG.game || "schneemann").toLowerCase() + "-" + Date.now());
        fetch("https://api.imgbb.com/1/upload?key=" + encodeURIComponent(CFG.imgbbKey), { method: "POST", body: fd })
          .then(function (r) { return r.json(); })
          .then(function (j) { var url = j && j.data && (j.data.url_viewer || j.data.url); mail(url || null); done(!!url); })
          .catch(function () { mail(null); done(false); });
      });
  }

  /* ---------- Trainingsseite ---------- */
  function renderTraining() {
    var box = document.getElementById("training");
    var codes = load("codes", {});
    function show(c) {
      box.innerHTML = "";
      c.puzzles.forEach(function (p) { box.appendChild(new SD.Puzzle(p, { help: true, check: true }).root); });
    }
    function ask() {
      box.innerHTML = "";
      var s = el("div", { class: "section" });
      s.appendChild(el("p", null, tx("trainingNeedCode", "Das Trainingslager öffnet sich mit dem Code des ersten Rätsels.")));
      var row = el("div", { class: "lockrow" });
      var inp = el("input", { type: "text", autocomplete: "off", placeholder: "CODE" });
      var btn = el("button", { class: "btn", type: "button" }, "Öffnen");
      row.appendChild(inp); row.appendChild(btn); s.appendChild(row);
      var msg = el("div", { style: "margin-top:8px" }); s.appendChild(msg);
      function go() {
        decrypt(DATA.training, inp.value).then(function (c) {
          var cs = load("codes", {}); cs[1] = norm(inp.value); store("codes", cs); show(c);
        }).catch(function () { msg.className = "msg err"; msg.textContent = tx("wrongCode", "Dieser Code stimmt nicht."); });
      }
      btn.addEventListener("click", go);
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
      box.appendChild(s);
    }
    if (codes[1]) decrypt(DATA.training, codes[1]).then(show).catch(ask); else ask();
  }

  /* ---------- Erpresser-Titel ---------- */
  function ransom(node) {
    var text = node.getAttribute("data-text");
    var fonts = ["'Abril Fatface',serif", "'Special Elite',monospace", "'Bebas Neue',sans-serif", "'Rubik Mono One',sans-serif", "'Playfair Display',serif", "Georgia,serif", "'Mountains of Christmas',cursive"];
    var looks = [["#fff", "#b3202a"], ["#b3202a", "#fff"], ["#111", "#e8b64c"], ["#1f6b45", "#fbfaf6"], ["#fbfaf6", "#1b3366"], ["#e8b64c", "#2a2522"], ["#fff", "#111"], ["#d9e8f7", "#b3202a"]];
    var k = 7;
    node.innerHTML = "";
    text.split(" ").forEach(function (word) {
      var w = el("span", { class: "w" });
      word.split("").forEach(function (ch) {
        k = (k * 31 + 17) % 997;
        var s = el("span"); s.textContent = ch;
        var lk = looks[k % looks.length];
        s.style.background = lk[0]; s.style.color = lk[1];
        s.style.fontFamily = fonts[(k >> 2) % fonts.length];
        s.style.transform = "rotate(" + ((k % 13) - 6) + "deg) translateY(" + ((k % 7) - 3) + "px)";
        w.appendChild(s);
      });
      node.appendChild(w);
    });
  }

  /* ---------- Schneefall ---------- */
  function snow() {
    var cv = document.getElementById("snow"); if (!cv || !cv.getContext) return;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var ctx = cv.getContext("2d"), flakes = [], W, H;
    function size() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
    size(); addEventListener("resize", size);
    for (var i = 0; i < 90; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 3, s: .3 + Math.random() * 1.1, d: Math.random() * 6 });
    (function tick() {
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = "rgba(255,255,255,.85)";
      flakes.forEach(function (f) {
        f.y += f.s; f.d += .01; f.x += Math.sin(f.d) * .4;
        if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
      });
      requestAnimationFrame(tick);
    })();
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-ransom]").forEach(ransom);
    document.querySelectorAll("[data-go]").forEach(function (a) {
      var g = a.getAttribute("data-go");
      a.setAttribute("href", g === "home" ? PAGES.home : g === "training" ? PAGES.training : puzzleUrl(1));
    });
    snow();
    flushMail();
    if (document.getElementById("tiles")) renderTiles();
    if (document.getElementById("puzzle")) renderPuzzlePage();
    if (document.getElementById("training")) renderTraining();
  });
})();
