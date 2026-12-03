/* Geheimschrift – Decoder, Code-Schieber und Freimaurer-Schrift */
(function () {
  "use strict";
  var SD = window.SchneeDoku, el = SD.el;
  var NS = "http://www.w3.org/2000/svg";
  var ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  function svg(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function store() { return (window.FRIDOLIN_CONFIG && window.FRIDOLIN_CONFIG.storage) || "fridolin"; }

  /* ---------- Freimaurer-Schrift (Pigpen) ---------- */
  // Rand je Feld im #-Gitter: t,r,b,l
  var GRID = { A: "rb", B: "lrb", C: "lb", D: "trb", E: "trbl", F: "tlb", G: "tr", H: "ltr", I: "tl" };
  var XSHAPE = { S: "V", T: ">", U: "<", V: "^" };
  function pigShape(ch) {
    var i = ABC.indexOf(ch);
    if (i < 0) return null;
    if (i < 9) return { kind: "g", sides: GRID[ABC[i]], dot: false };
    if (i < 18) return { kind: "g", sides: GRID[ABC[i - 9]], dot: true };
    if (i < 22) return { kind: "x", shape: XSHAPE[ABC[i]], dot: false };
    return { kind: "x", shape: XSHAPE[ABC[i - 4]], dot: true };
  }
  function pigGlyph(ch, size) {
    var s = svg("svg", { viewBox: "0 0 40 40", width: size || 34, height: size || 34, class: "glyph" });
    var p = pigShape(ch); if (!p) return s;
    var st = { stroke: "#2a2522", "stroke-width": 3.2, "stroke-linecap": "round", fill: "none" };
    function line(x1, y1, x2, y2) { var a = { x1: x1, y1: y1, x2: x2, y2: y2 }; for (var k in st) a[k] = st[k]; s.appendChild(svg("line", a)); }
    if (p.kind === "g") {
      if (p.sides.indexOf("t") >= 0) line(7, 7, 33, 7);
      if (p.sides.indexOf("b") >= 0) line(7, 33, 33, 33);
      if (p.sides.indexOf("l") >= 0) line(7, 7, 7, 33);
      if (p.sides.indexOf("r") >= 0) line(33, 7, 33, 33);
      if (p.dot) s.appendChild(svg("circle", { cx: 20, cy: 20, r: 3.6, fill: "#2a2522" }));
    } else {
      var dot = { V: [20, 13], ">": [13, 20], "<": [27, 20], "^": [20, 27] }[p.shape];
      if (p.shape === "V") { line(6, 6, 20, 32); line(20, 32, 34, 6); }
      if (p.shape === "^") { line(6, 34, 20, 8); line(20, 8, 34, 34); }
      if (p.shape === ">") { line(6, 6, 32, 20); line(32, 20, 6, 34); }
      if (p.shape === "<") { line(34, 6, 8, 20); line(8, 20, 34, 34); }
      if (p.dot) s.appendChild(svg("circle", { cx: dot[0], cy: dot[1], r: 3.6, fill: "#2a2522" }));
    }
    return s;
  }
  // Schlüsseltabelle: groups = ["grid","griddot","x","xdot"]
  function pigKey(groups) {
    var wrap = el("div", { class: "pigkey" });
    function gridBox(offset, dot) {
      var s = svg("svg", { viewBox: "0 0 150 150", class: "pigkey-grid" });
      var st = { stroke: "#2a2522", "stroke-width": 4, "stroke-linecap": "round" };
      [[50, 8, 50, 142], [100, 8, 100, 142], [8, 50, 142, 50], [8, 100, 142, 100]].forEach(function (c) {
        var a = { x1: c[0], y1: c[1], x2: c[2], y2: c[3] }; for (var k in st) a[k] = st[k]; s.appendChild(svg("line", a));
      });
      for (var i = 0; i < 9; i++) {
        var cx = 25 + (i % 3) * 50, cy = 25 + Math.floor(i / 3) * 50;
        var t = svg("text", { x: cx, y: cy + (dot ? -2 : 7), "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "#b3202a", "font-family": "Nunito,sans-serif" });
        t.textContent = ABC[offset + i]; s.appendChild(t);
        if (dot) s.appendChild(svg("circle", { cx: cx, cy: cy + 12, r: 4, fill: "#2a2522" }));
      }
      return s;
    }
    function xBox(offset, dot) {
      var s = svg("svg", { viewBox: "0 0 150 150", class: "pigkey-grid" });
      var st = { stroke: "#2a2522", "stroke-width": 4, "stroke-linecap": "round" };
      [[14, 14, 136, 136], [136, 14, 14, 136]].forEach(function (c) {
        var a = { x1: c[0], y1: c[1], x2: c[2], y2: c[3] }; for (var k in st) a[k] = st[k]; s.appendChild(svg("line", a));
      });
      [[75, 34], [32, 80], [118, 80], [75, 124]].forEach(function (p, i) {
        var t = svg("text", { x: p[0], y: p[1] + (dot ? -2 : 6), "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "#b3202a", "font-family": "Nunito,sans-serif" });
        t.textContent = ABC[offset + i]; s.appendChild(t);
        if (dot) s.appendChild(svg("circle", { cx: p[0], cy: p[1] + 12, r: 4, fill: "#2a2522" }));
      });
      return s;
    }
    groups.forEach(function (g) {
      var fig = el("figure", { class: "pigkey-item" });
      if (g === "grid") fig.appendChild(gridBox(0, false));
      if (g === "griddot") fig.appendChild(gridBox(9, true));
      if (g === "x") fig.appendChild(xBox(18, false));
      if (g === "xdot") fig.appendChild(xBox(22, true));
      fig.appendChild(el("figcaption", null, { grid: "A–I", griddot: "J–R (mit Punkt)", x: "S–V", xdot: "W–Z (mit Punkt)" }[g]));
      wrap.appendChild(fig);
    });
    return wrap;
  }

  /* ---------- Code-Schieber (Verschiebe-Code) ---------- */
  function slider(id) {
    var key = store() + ".slider." + id, shift = 0;
    try { shift = parseInt(localStorage.getItem(key) || "0", 10) || 0; } catch (e) {}
    var box = el("div", { class: "slider" });
    var top = el("div", { class: "srow" }), bot = el("div", { class: "srow shifted" });
    var lab = el("div", { class: "slabel" });
    function draw() {
      top.innerHTML = ""; bot.innerHTML = "";
      for (var i = 0; i < 26; i++) {
        top.appendChild(el("span", null, ABC[i]));
        bot.appendChild(el("span", null, ABC[(i + shift) % 26]));
      }
      lab.innerHTML = "Verschiebung: <b>" + shift + "</b> &nbsp; (A → " + ABC[shift % 26] + ")";
      try { localStorage.setItem(key, shift); } catch (e) {}
    }
    var ctr = el("div", { class: "sctr" });
    var minus = el("button", { class: "btn ghost", type: "button" }, "◀");
    var plus = el("button", { class: "btn ghost", type: "button" }, "▶");
    minus.addEventListener("click", function () { shift = (shift + 25) % 26; draw(); });
    plus.addEventListener("click", function () { shift = (shift + 1) % 26; draw(); });
    ctr.appendChild(minus); ctr.appendChild(lab); ctr.appendChild(plus);
    box.appendChild(el("div", { class: "hint-small" }, "Obere Reihe: richtiger Buchstabe · untere Reihe: so steht er in der Geheimschrift"));
    box.appendChild(top); box.appendChild(bot); box.appendChild(ctr);
    draw();
    return box;
  }

  /* ---------- Decoder ---------- */
  // p: {id,title,story,mode:'caesar'|'pig',cipher:[[glyph,...] per word], plain:[[letter,...] per word], key:groups|null, slider:bool, tips:[...], check:bool, help:bool}
  function Decoder(p, opts) {
    this.p = p; this.opts = opts || {};
    this.key = store() + ".dec." + p.id;
    var saved = null; try { saved = JSON.parse(localStorage.getItem(this.key) || "null"); } catch (e) {}
    this.st = saved || { map: {}, tipsSeen: 0, revealed: {} };
    this.sol = {};
    var self = this;
    p.cipher.forEach(function (w, wi) { w.forEach(function (g, i) { self.sol[g] = p.plain[wi][i]; }); });
    this.order = []; var seen = {};
    p.cipher.forEach(function (w) { w.forEach(function (g) { if (!seen[g]) { seen[g] = 1; self.order.push(g); } }); });
    this.root = el("div", { class: "section decoder", id: "dec-" + p.id });
    this.build();
  }
  Decoder.prototype.save = function () { try { localStorage.setItem(this.key, JSON.stringify(this.st)); } catch (e) {} };
  Decoder.prototype.glyph = function (g) {
    if (this.p.mode === "pig") return pigGlyph(g.slice(2), 34);
    return el("span", { class: "cglyph" }, g.slice(2));
  };
  Decoder.prototype.build = function () {
    var self = this, p = this.p, r = this.root;
    r.appendChild(el("h3", null, p.title));
    if (p.story) r.appendChild(el("p", { class: "story" }, p.story));
    if (p.intro) r.appendChild(el("div", { class: "dec-intro" }, p.intro));
    if (p.key) r.appendChild(pigKey(p.key));
    if (p.slider) r.appendChild(slider(p.id));
    var msg = el("div", { class: "message" });
    this.inputs = {};
    p.cipher.forEach(function (w) {
      var word = el("div", { class: "word" });
      w.forEach(function (g) {
        var cell = el("div", { class: "gcell" });
        cell.appendChild(self.glyph(g));
        var inp = el("input", { type: "text", maxlength: 1, autocomplete: "off", autocapitalize: "characters", spellcheck: "false", "aria-label": "Buchstabe" });
        inp.addEventListener("input", function () {
          var v = inp.value.toUpperCase().replace(/[^A-ZÄÖÜ]/g, "").slice(-1);
          if (v) self.st.map[g] = v; else delete self.st.map[g];
          delete self.st.revealed[g];
          self.save(); self.refresh();
          if (v) { var all = Array.prototype.slice.call(msg.querySelectorAll("input")); var i = all.indexOf(inp); if (all[i + 1]) all[i + 1].focus(); }
        });
        inp.addEventListener("keydown", function (e) {
          if (e.key === "Backspace" && !inp.value) {
            var all = Array.prototype.slice.call(msg.querySelectorAll("input")); var i = all.indexOf(inp); if (all[i - 1]) all[i - 1].focus();
          }
        });
        (self.inputs[g] = self.inputs[g] || []).push(inp);
        cell.appendChild(inp);
        word.appendChild(cell);
      });
      msg.appendChild(word);
    });
    r.appendChild(el("div", { class: "hint-small" }, "Schreib unter ein Zeichen einen Buchstaben – er erscheint automatisch überall, wo dasselbe Zeichen vorkommt."));
    r.appendChild(msg);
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
      self.st = { map: {}, tipsSeen: 0, revealed: {} }; self.save(); self.refresh(); self.box.style.display = "none";
    });
    act.appendChild(rb);
    r.appendChild(act);
    this.box = el("div", { class: "helpbox" }); this.box.style.display = "none"; r.appendChild(this.box);
    this.refresh();
  };
  Decoder.prototype.refresh = function () {
    var self = this;
    Object.keys(this.inputs).forEach(function (g) {
      self.inputs[g].forEach(function (inp) {
        var v = self.st.map[g] || "";
        if (inp.value !== v) inp.value = v;
        inp.classList.toggle("revealed", !!self.st.revealed[g]);
      });
    });
  };
  Decoder.prototype.stats = function () {
    var self = this, ok = 0, wrong = [], empty = 0;
    this.order.forEach(function (g) {
      var v = self.st.map[g];
      if (!v) empty++; else if (v === self.sol[g]) ok++; else wrong.push(g);
    });
    return { ok: ok, wrong: wrong, empty: empty, total: this.order.length };
  };
  Decoder.prototype.help = function () {
    var self = this, s = this.stats(), b = this.box, tips = this.p.tips || [];
    b.style.display = "block"; b.innerHTML = "";
    b.appendChild(el("h5", null, "Stand: " + s.ok + " von " + s.total + " verschiedenen Zeichen richtig."));
    if (s.wrong.length) {
      var w = el("div", { class: "msg err" }, "⚠️ Diese Zeichen stimmen noch nicht: ");
      s.wrong.forEach(function (g) { var sp = el("span", { class: "inlineglyph" }); sp.appendChild(self.glyph(g)); w.appendChild(sp); });
      b.appendChild(w);
      return;
    }
    if (s.ok === s.total) { b.appendChild(el("div", { class: "msg ok" }, "🎉 Alles entschlüsselt! " + (this.opts.check !== false ? "Drücke auf «Prüfen»." : "Lies die Nachricht genau."))); return; }
    var box = el("div", { class: "next" });
    if (this.st.tipsSeen < tips.length) {
      box.appendChild(el("div", null, "💡 " + tips[this.st.tipsSeen]));
      this.st.tipsSeen++;
      if (this.st.tipsSeen < tips.length) box.appendChild(el("div", { class: "hint-small", style: "margin-top:6px" }, "Brauchst du mehr Hilfe? Drück nochmals auf «Hilfe»."));
      else box.appendChild(el("div", { class: "hint-small", style: "margin-top:6px" }, "Wenn du nochmals auf «Hilfe» drückst, verrate ich dir einen Buchstaben."));
    } else {
      var g = null;
      for (var i = 0; i < this.order.length; i++) if (!this.st.map[this.order[i]]) { g = this.order[i]; break; }
      this.st.map[g] = this.sol[g]; this.st.revealed[g] = 1;
      var d = el("div", null, "🔑 Verraten: Dieses Zeichen ");
      var sp = el("span", { class: "inlineglyph" }); sp.appendChild(this.glyph(g)); d.appendChild(sp);
      d.appendChild(document.createTextNode(" ist ein " + this.sol[g] + ". Ich habe es überall eingesetzt."));
      box.appendChild(d);
      this.refresh();
    }
    this.save();
    b.appendChild(box);
  };
  Decoder.prototype.check = function () {
    var s = this.stats(), b = this.box;
    b.style.display = "block"; b.innerHTML = "";
    if (s.empty) { b.appendChild(el("div", { class: "msg info" }, "Es fehlen noch " + s.empty + " Zeichen.")); return; }
    if (s.wrong.length) { b.appendChild(el("div", { class: "msg err" }, s.wrong.length + (s.wrong.length > 1 ? " Zeichen stimmen" : " Zeichen stimmt") + " noch nicht. Tipp: Drücke auf «Hilfe».")); return; }
    b.appendChild(el("div", { class: "msg ok celebrate" }, "🎉 Entschlüsselt! " + (this.p.done || "")));
  };
  Decoder.prototype.print = function () {
    var area = document.getElementById("print-area");
    if (!area) { area = el("div", { id: "print-area" }); document.body.appendChild(area); }
    area.innerHTML = "";
    var clone = this.root.cloneNode(true);
    clone.classList.add("print-me", "print-dec"); clone.removeAttribute("id");
    clone.querySelectorAll("input").forEach(function (i) { i.value = ""; i.removeAttribute("value"); });
    area.appendChild(clone);
    document.body.classList.add("printing");
    var done = function () { document.body.classList.remove("printing"); area.innerHTML = ""; window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    setTimeout(function () { window.print(); }, 50);
  };

  window.Geheim = { Decoder: Decoder, pigGlyph: pigGlyph, pigKey: pigKey };
})();
