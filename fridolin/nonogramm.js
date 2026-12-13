/* Nonogramm (Bilder-Logikrätsel) */
(function () {
  "use strict";
  var SD = window.SchneeDoku, el = SD.el;
  function skey() { return ((window.FRIDOLIN_CONFIG && window.FRIDOLIN_CONFIG.storage) || "fridolin") + ".nono."; }

  function clues(arr) { var out = [], c = 0; arr.forEach(function (v) { if (v) c++; else if (c) { out.push(c); c = 0; } }); if (c) out.push(c); return out; }
  // alle Belegungen einer Zeile, die zu known passen (known: 1, 0 oder null)
  function fits(n, cl, known) {
    var res = [];
    function ok(line) { for (var i = 0; i < line.length; i++) if (known[i] != null && known[i] !== line[i]) return false; return true; }
    function rec(i, cur) {
      if (i === cl.length) { var l = cur.slice(); while (l.length < n) l.push(0); if (ok(l)) res.push(l); return; }
      var rest = 0; for (var j = i + 1; j < cl.length; j++) rest += cl[j] + 1;
      for (var s = cur.length; s + cl[i] + rest <= n; s++) {
        var l2 = cur.slice(); while (l2.length < s) l2.push(0);
        for (var k = 0; k < cl[i]; k++) l2.push(1);
        if (i < cl.length - 1) l2.push(0);
        if (ok(l2)) rec(i + 1, l2);
        if (res.length > 4000) return;
      }
    }
    rec(0, []);
    return res;
  }
  function deduce(n, cl, known) {
    var f = fits(n, cl, known), out = [];
    if (!f.length) return null;
    for (var i = 0; i < n; i++) {
      if (known[i] != null) continue;
      var v = f[0][i], same = true;
      for (var j = 1; j < f.length; j++) if (f[j][i] !== v) { same = false; break; }
      if (same) out.push([i, v]);
    }
    return out;
  }

  // p: {id,title,story,intro,pic:[strings],tips}
  function Nono(p, opts) {
    this.p = p; this.opts = opts || {};
    this.h = p.pic.length; this.w = p.pic[0].length;
    this.sol = p.pic.map(function (r) { return r.split("").map(function (c) { return c === "#" ? 1 : 0; }); });
    var self = this;
    this.rc = this.sol.map(clues);
    this.cc = []; for (var x = 0; x < this.w; x++) this.cc.push(clues(this.sol.map(function (r) { return r[x]; })));
    this.key = skey() + p.id;
    var saved = null; try { saved = JSON.parse(localStorage.getItem(this.key) || "null"); } catch (e) {}
    this.st = (saved && saved.g && saved.g.length === this.h) ? saved : { g: this.sol.map(function (r) { return r.map(function () { return 0; }); }), pend: null };
    this.root = el("div", { class: "section nono", id: "nono-" + p.id });
    this.build();
  }
  Nono.prototype.save = function () { try { localStorage.setItem(this.key, JSON.stringify(this.st)); } catch (e) {} };
  Nono.prototype.build = function () {
    var self = this, p = this.p, r = this.root;
    r.appendChild(el("h3", null, p.title));
    if (p.story) r.appendChild(el("p", { class: "story" }, p.story));
    if (p.intro) r.appendChild(el("div", null, p.intro));
    r.appendChild(el("div", { class: "hint-small" }, "Tippe ein Feld einmal: ausmalen ■ · zweimal: Kreuz ✕ · dreimal: leer. Du kannst auch über mehrere Felder ziehen."));
    var wrap = el("div", { class: "nono-wrap" });
    var t = el("table", { class: "nono-grid" });
    var maxC = Math.max.apply(null, this.cc.map(function (c) { return c.length; }));
    var maxR = Math.max.apply(null, this.rc.map(function (c) { return c.length; }));
    var thead = el("thead"), tr = el("tr");
    tr.appendChild(el("th", { class: "corner" }));
    this.colTh = [];
    for (var x = 0; x < this.w; x++) {
      var th = el("th", { class: "cclue" + (x % 5 === 4 && x < this.w - 1 ? " b5" : "") });
      th.innerHTML = (this.cc[x].length ? this.cc[x] : [0]).map(function (n) { return "<span>" + n + "</span>"; }).join("");
      this.colTh.push(th); tr.appendChild(th);
    }
    thead.appendChild(tr); t.appendChild(thead);
    var tb = el("tbody");
    this.cells = []; this.rowTh = [];
    for (var y = 0; y < this.h; y++) {
      var row = el("tr", { class: y % 5 === 4 && y < this.h - 1 ? "b5" : "" });
      var rth = el("th", { class: "rclue" }, this.rc[y].length ? this.rc[y].join(" ") : "0");
      this.rowTh.push(rth); row.appendChild(rth);
      var cr = [];
      for (var x2 = 0; x2 < this.w; x2++) {
        var td = el("td", { class: x2 % 5 === 4 && x2 < this.w - 1 ? "b5" : "" });
        td.dataset.x = x2; td.dataset.y = y;
        cr.push(td); row.appendChild(td);
      }
      this.cells.push(cr); tb.appendChild(row);
    }
    t.appendChild(tb); wrap.appendChild(t); r.appendChild(wrap);
    // Zeichnen mit Maus/Finger
    var drawing = false, target = 0;
    function cellFrom(e) {
      var pt = e.touches ? e.touches[0] : e;
      var n = document.elementFromPoint(pt.clientX, pt.clientY);
      return n && n.tagName === "TD" && t.contains(n) ? n : null;
    }
    t.addEventListener("pointerdown", function (e) {
      var c = cellFrom(e); if (!c) return;
      e.preventDefault();
      var x = +c.dataset.x, y = +c.dataset.y;
      target = (self.st.g[y][x] + 1) % 3; drawing = true;
      self.set(x, y, target);
    });
    t.addEventListener("pointermove", function (e) {
      if (!drawing) return; var c = cellFrom(e); if (!c) return;
      self.set(+c.dataset.x, +c.dataset.y, target);
    });
    document.addEventListener("pointerup", function () { if (drawing) { drawing = false; self.save(); self.refreshClues(); } });
    var act = el("div", { class: "pz-actions" });
    if (this.opts.help !== false) {
      var hb = el("button", { class: "btn gold", type: "button" }, "💡 Hilfe");
      hb.addEventListener("click", function () { self.help(); }); act.appendChild(hb);
    }
    if (this.opts.check !== false) {
      var cb = el("button", { class: "btn green", type: "button" }, "✔ Prüfen");
      cb.addEventListener("click", function () { self.check(); }); act.appendChild(cb);
    }
    var pb = el("button", { class: "btn ghost", type: "button" }, "🖨️ Drucken");
    pb.addEventListener("click", function () { self.print(); }); act.appendChild(pb);
    var rb = el("button", { class: "btn ghost", type: "button" }, "↺ Neu anfangen");
    rb.addEventListener("click", function () {
      if (!rb._armed) { rb._armed = true; rb.textContent = "Wirklich alles löschen?"; setTimeout(function () { rb._armed = false; rb.textContent = "↺ Neu anfangen"; }, 3000); return; }
      rb._armed = false; rb.textContent = "↺ Neu anfangen";
      self.st = { g: self.sol.map(function (r) { return r.map(function () { return 0; }); }), pend: null };
      self.save(); self.refreshAll(); self.box.style.display = "none";
    });
    act.appendChild(rb);
    r.appendChild(act);
    this.box = el("div", { class: "helpbox" }); this.box.style.display = "none"; r.appendChild(this.box);
    this.refreshAll();
  };
  Nono.prototype.set = function (x, y, v) {
    this.st.g[y][x] = v;
    var td = this.cells[y][x];
    td.classList.toggle("on", v === 1); td.classList.toggle("x", v === 2); td.classList.remove("hl");
  };
  Nono.prototype.refreshAll = function () {
    for (var y = 0; y < this.h; y++) for (var x = 0; x < this.w; x++) this.set(x, y, this.st.g[y][x]);
    this.refreshClues();
  };
  Nono.prototype.refreshClues = function () {
    var self = this;
    function same(a, b) { return a.length === b.length && a.every(function (v, i) { return v === b[i]; }); }
    for (var y = 0; y < this.h; y++) {
      var c = clues(this.st.g[y].map(function (v) { return v === 1 ? 1 : 0; }));
      this.rowTh[y].classList.toggle("done", same(c, this.rc[y]));
    }
    for (var x = 0; x < this.w; x++) {
      var c2 = clues(this.st.g.map(function (r) { return r[x] === 1 ? 1 : 0; }));
      this.colTh[x].classList.toggle("done", same(c2, this.cc[x]));
    }
  };
  Nono.prototype.wrongCells = function () {
    var out = [];
    for (var y = 0; y < this.h; y++) for (var x = 0; x < this.w; x++) {
      var v = this.st.g[y][x];
      if ((v === 1 && !this.sol[y][x]) || (v === 2 && this.sol[y][x])) out.push([x, y]);
    }
    return out;
  };
  Nono.prototype.nextLine = function () {
    // Wissensstand aus den (richtigen) Einträgen
    var self = this, K = this.st.g.map(function (r, y) { return r.map(function (v, x) { return v === 1 ? 1 : v === 2 ? 0 : null; }); });
    var best = null;
    for (var y = 0; y < this.h; y++) {
      var d = deduce(this.w, this.rc[y], K[y]);
      var nf = d ? d.filter(function (a) { return a[1] === 1; }) : [];
      if (d && d.length && (!best || nf.length > best.nf)) { best = { kind: "Zeile", i: y, cells: d.map(function (a) { return [a[0], y, a[1]]; }), nf: nf.length }; }
    }
    for (var x = 0; x < this.w; x++) {
      var col = K.map(function (r) { return r[x]; });
      var d2 = deduce(this.h, this.cc[x], col);
      var nf2 = d2 ? d2.filter(function (a) { return a[1] === 1; }) : [];
      if (d2 && d2.length && (!best || nf2.length > best.nf)) { best = { kind: "Spalte", i: x, cells: d2.map(function (a) { return [x, a[0], a[1]]; }), nf: nf2.length }; }
    }
    return best;
  };
  Nono.prototype.highlight = function (line) {
    for (var y = 0; y < this.h; y++) for (var x = 0; x < this.w; x++) this.cells[y][x].classList.remove("hl");
    if (!line) return;
    if (line.kind === "Zeile") this.cells[line.i].forEach(function (td) { td.classList.add("hl"); });
    else for (var y2 = 0; y2 < this.h; y2++) this.cells[y2][line.i].classList.add("hl");
  };
  Nono.prototype.solved = function () {
    for (var y = 0; y < this.h; y++) for (var x = 0; x < this.w; x++) if ((this.st.g[y][x] === 1) !== !!this.sol[y][x]) return false;
    return true;
  };
  Nono.prototype.help = function () {
    var self = this, b = this.box; b.style.display = "block"; b.innerHTML = "";
    var wrong = this.wrongCells();
    if (wrong.length) {
      wrong.forEach(function (c) { self.cells[c[1]][c[0]].classList.add("hl"); });
      b.appendChild(el("div", { class: "msg err" }, "⚠️ " + wrong.length + (wrong.length > 1 ? " Felder sind" : " Feld ist") + " falsch markiert – ich habe sie hervorgehoben. Korrigiere sie zuerst."));
      this.st.pend = null; this.save(); return;
    }
    if (this.solved()) { b.appendChild(el("div", { class: "msg ok" }, "🎉 Das Bild ist fertig!")); return; }
    var line = this.nextLine();
    if (!line) { b.appendChild(el("div", { class: "msg info" }, "Hier komme ich auch nicht weiter.")); return; }
    var name = line.kind + " " + (line.i + 1);
    var box = el("div", { class: "next" });
    if (!this.st.pend || this.st.pend !== name) {
      this.st.pend = name;
      this.highlight(line);
      box.appendChild(el("div", null, "💡 Schau dir <b>" + name + "</b> an (gelb markiert). Vergleiche die Zahlen mit dem, was schon feststeht: " +
        (line.nf ? "Dort kannst du sicher " + line.nf + (line.nf > 1 ? " Felder" : " Feld") + " ausmalen." : "Dort kannst du sicher Kreuze setzen.")));
      if (this.p.tips && this.p.tips.length) box.appendChild(el("div", { class: "hint-small", style: "margin-top:6px" }, this.p.tips[0]));
      box.appendChild(el("div", { class: "hint-small", style: "margin-top:6px" }, "Drückst du nochmals auf «Hilfe», trage ich diese Felder für dich ein."));
    } else {
      line.cells.forEach(function (c) { self.set(c[0], c[1], c[2] === 1 ? 1 : 2); self.cells[c[1]][c[0]].classList.add("hl"); });
      this.st.pend = null; this.refreshClues();
      box.appendChild(el("div", null, "🔑 Ich habe in <b>" + name + "</b> alles eingetragen, was dort sicher ist."));
    }
    this.save();
    b.appendChild(box);
  };
  Nono.prototype.check = function () {
    var b = this.box; b.style.display = "block"; b.innerHTML = "";
    var wrong = this.wrongCells();
    if (this.solved()) {
      b.appendChild(el("div", { class: "msg ok celebrate" }, "🎉 Gelöst! " + (this.p.done || "")));
      if (this.p.reveal) reveal(b, this.p.reveal.img, this.p.reveal.word, true);
      return;
    }
    if (wrong.length) b.appendChild(el("div", { class: "msg err" }, wrong.length + (wrong.length > 1 ? " Felder sind" : " Feld ist") + " falsch markiert. Tipp: Drücke auf «Hilfe»."));
    else b.appendChild(el("div", { class: "msg info" }, "Bisher stimmt alles – es fehlen aber noch Felder."));
  };
  Nono.prototype.print = function () {
    var area = document.getElementById("print-area");
    if (!area) { area = el("div", { id: "print-area" }); document.body.appendChild(area); }
    area.innerHTML = "";
    var clone = this.root.cloneNode(true);
    clone.classList.add("print-me", "print-nono"); clone.removeAttribute("id");
    clone.querySelectorAll("td").forEach(function (td) { td.classList.remove("on", "x", "hl"); });
    clone.querySelectorAll("th").forEach(function (th) { th.classList.remove("done"); });
    area.appendChild(clone);
    document.body.classList.add("printing");
    var done = function () { document.body.classList.remove("printing"); area.innerHTML = ""; window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    setTimeout(function () { window.print(); }, 50);
  };

  /* ---------- Bild-Enthüllung: verpixelt → scharf ---------- */
  function imgDir() { var c = window.FRIDOLIN_CONFIG || {}; return (c.base != null ? c.base : "fridolin/") + "img/"; }
  function reveal(container, file, word, animate) {
    var old = container.querySelector(".reveal"); if (old) old.remove();
    var box = el("div", { class: "reveal" });
    var cv = document.createElement("canvas"); box.appendChild(cv);
    var cap = el("div", { class: "reveal-word" }, word || ""); if (!word) cap.style.display = "none";
    box.appendChild(cap);
    container.appendChild(box);
    var img = new Image();
    img.onload = function () {
      var W = img.naturalWidth, H = img.naturalHeight;
      cv.width = W; cv.height = H;
      var ctx = cv.getContext("2d");
      var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!animate || reduce) { ctx.drawImage(img, 0, 0); box.classList.add("done"); return; }
      var steps = [64, 48, 36, 28, 22, 17, 13, 10, 8, 6, 4, 3, 2], i = 0;
      var tmp = document.createElement("canvas"), tc = tmp.getContext("2d");
      box.scrollIntoView({ behavior: "smooth", block: "center" });
      (function frame() {
        if (i >= steps.length) { ctx.imageSmoothingEnabled = true; ctx.drawImage(img, 0, 0); box.classList.add("done"); return; }
        var b = steps[i++], w = Math.max(1, Math.round(W / b)), h = Math.max(1, Math.round(H / b));
        tmp.width = w; tmp.height = h; tc.imageSmoothingEnabled = true; tc.drawImage(img, 0, 0, w, h);
        ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, W, H); ctx.drawImage(tmp, 0, 0, w, h, 0, 0, W, H);
        setTimeout(frame, i < 4 ? 260 : 170);
      })();
    };
    img.src = imgDir() + file;
    return box;
  }

  window.Nonogramm = { Nono: Nono, reveal: reveal };
})();
