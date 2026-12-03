/* Schnee-Doku – Darstellung, Bedienung und Hilfe */
(function () {
  "use strict";

  var GANG = {
    rudi:   { name: "Rudi",   kind: "Rentier",     emoji: "🦌", c: "#a0522d", g: "m" },
    pina:   { name: "Pina",   kind: "Pinguin",     emoji: "🐧", c: "#2b4c7e", g: "f" },
    bruno:  { name: "Bruno",  kind: "Eisbär",      emoji: "🐻‍❄️", c: "#5f7f99", g: "m" },
    fips:   { name: "Fips",   kind: "Fuchs",       emoji: "🦊", c: "#d2691e", g: "m" },
    gina:   { name: "Gina",   kind: "Gämse",       emoji: "🐐", c: "#7a6a3a", g: "f" },
    sina:   { name: "Sina",   kind: "Schneeeule",  emoji: "🦉", c: "#7d5ba6", g: "f" },
    moritz: { name: "Moritz", kind: "Murmeltier",  emoji: "🐿️", c: "#8b6b3e", g: "m" },
    hugo:   { name: "Hugo",   kind: "Schneehase",  emoji: "🐇", c: "#2f8a5c", g: "m" }
  };
  var BASE = (window.FRIDOLIN_CONFIG && window.FRIDOLIN_CONFIG.base != null) ? window.FRIDOLIN_CONFIG.base : "fridolin/";
  var IMG_DIR = BASE + "img/";

  var OBJ = { s: "sessel", t: "teppich", b: "bett", T: "tisch", B: "baum", G: "geschenke", R: "regal",
              K: "kamin", P: "klavier", O: "ofen" };
  var BLOCKED = { tisch: 1, baum: 1, geschenke: 1, regal: 1, kamin: 1, klavier: 1, ofen: 1 };
  var ROOM_COL = ["#efe5cb", "#e2e8d9", "#e6e5ed", "#efded7", "#e9dfee", "#f3ebd4", "#dce9e7", "#ece8dc"];
  var CS = 60; // Zellgrösse im SVG
  var PAD = 26;

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) { if (k === "class") e.className = attrs[k]; else e.setAttribute(k, attrs[k]); }
    if (html != null) e.innerHTML = html;
    return e;
  }
  function svgEl(tag, attrs) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function toast(t) {
    var d = document.querySelector(".toast");
    if (!d) { d = el("div", { class: "toast" }); document.body.appendChild(d); }
    d.textContent = t; d.classList.add("show");
    clearTimeout(d._t); d._t = setTimeout(function () { d.classList.remove("show"); }, 1800);
  }
  function avatar(key, letter) {
    var g = GANG[key];
    var a = el("div", { class: "avatar" });
    a.style.setProperty("--c", g.c);
    a.textContent = g.emoji;
    var img = new Image();
    img.alt = g.name;
    img.onload = function () { a.textContent = ""; a.appendChild(img); if (letter) a.appendChild(ini); };
    img.src = IMG_DIR + key + ".png?v=2";
    var ini = el("span", { class: "ini" }, letter || g.name[0]);
    if (letter) a.appendChild(ini);
    return a;
  }

  /* ---------- Objekt-Zeichnungen im Stil des Rätselbuchs ---------- */
  var INK = "#34312e";
  var SYM = { sessel: "sessel", teppich: "teppich", bett: "bett-quer", tisch: "tisch", baum: "christbaum",
              geschenke: "geschenke", regal: "regal", kamin: "kamin", klavier: "klavier", ofen: "ofen", fenster: "fenster", sack: "sack" };
  function symImage(g, name, x, y, w, h, scale) {
    var s = Math.min(w, h) * (scale || 0.84);
    var im = svgEl("image", { x: x + (w - s) / 2, y: y + (h - s) / 2, width: s, height: s, preserveAspectRatio: "xMidYMid meet" });
    im.setAttributeNS("http://www.w3.org/1999/xlink", "href", IMG_DIR + "symbole/" + name + ".png");
    im.setAttribute("href", IMG_DIR + "symbole/" + name + ".png");
    g.appendChild(im);
  }
  function R(g, x, y, w, h, rx, fill, sw) {
    g.appendChild(svgEl("rect", { x: x, y: y, width: Math.max(0, w), height: Math.max(0, h), rx: rx, fill: fill, stroke: INK, "stroke-width": sw == null ? 2.5 : sw }));
  }
  function drawObject(g, type, x, y, w, h, single) {
    if (single) { symImage(g, SYM[type], x, y, w, h); return; }
    var m = 7, X = x + m, Y = y + m, W = w - 2 * m, H = h - 2 * m, horiz = w >= h;
    switch (type) {
      case "bett":
        R(g, X, Y + (horiz ? 6 : 0), W, H - (horiz ? 12 : 0), 8, "#7c6658");
        if (horiz) { R(g, X + 7, Y + 13, 22, H - 26, 5, "#f8f0de", 2); R(g, X + 33, Y + 11, W - 40, H - 22, 6, "#9ca8bf", 2); }
        else { R(g, X + 13, Y + 7, W - 26, 22, 5, "#f8f0de", 2); R(g, X + 11, Y + 33, W - 22, H - 40, 6, "#9ca8bf", 2); }
        break;
      case "tisch":
        R(g, X, Y, W, H, 8, "#9c7654");
        R(g, X + 5, Y + 5, W - 10, H - 10, 5, "#c3a477", 2);
        for (var i = 1; i < 3; i++) {
          var yy = Y + 5 + (H - 10) * i / 3;
          g.appendChild(svgEl("path", { d: "M" + (X + 9) + " " + yy + " q " + (W / 4) + " -3 " + (W / 2 - 9) + " 0 t " + (W / 2 - 9) + " 0", fill: "none", stroke: "#a5825c", "stroke-width": 1.5 }));
        }
        var cx = x + w / 2, cy = y + h / 2;
        g.appendChild(svgEl("rect", { x: cx - 3, y: cy - 7, width: 6, height: 17, rx: 2, fill: "#fff0c8", stroke: INK, "stroke-width": 1.5 }));
        g.appendChild(svgEl("ellipse", { cx: cx, cy: cy - 12, rx: 3, ry: 5, fill: "#e9a749", stroke: INK, "stroke-width": 1 }));
        break;
      case "ofen":
        R(g, X, Y, W, H, 8, "#686970");
        var nx = Math.max(2, Math.round(w / CS) * 2), ny = Math.max(2, Math.round(h / CS) * 2);
        if (horiz) ny = 2; else nx = 2;
        for (var a = 0; a < nx; a++) for (var b = 0; b < ny; b++) {
          g.appendChild(svgEl("ellipse", { cx: X + W * (a + .5) / nx, cy: Y + H * (b + .5) / ny, rx: Math.min(W / nx, H / ny) * .36, ry: Math.min(W / nx, H / ny) * .3,
            fill: b === 0 ? "#c58362" : "#a9adb0", stroke: INK, "stroke-width": 1.8 }));
        }
        break;
      case "regal":
        R(g, X, Y, W, H, 3, "#96765d");
        var books = ["#a96857", "#ddbb77", "#899677", "#8396a6", "#ede1c7"];
        if (horiz) {
          var nb = Math.round(W / 11);
          for (var r = 0; r < 2; r++) for (var k = 0; k < nb; k++) {
            var bw = (W - 8) / nb;
            R(g, X + 4 + k * bw + 1, Y + 4 + r * (H - 8) / 2 + 1, bw - 3, (H - 8) / 2 - 3, 1, books[(k + r * 2) % 5], 1.5);
          }
        } else {
          var nr = Math.round(H / 11);
          for (var c2 = 0; c2 < 2; c2++) for (var k2 = 0; k2 < nr; k2++) {
            var bh = (H - 8) / nr;
            R(g, X + 4 + c2 * (W - 8) / 2 + 1, Y + 4 + k2 * bh + 1, (W - 8) / 2 - 3, bh - 3, 1, books[(k2 + c2 * 2) % 5], 1.5);
          }
        }
        break;
      case "teppich":
        R(g, X, Y, W, H, 2, "#a65f58");
        R(g, X + 6, Y + 6, W - 12, H - 12, 1, "#e3c591", 2);
        R(g, X + 12, Y + 12, W - 24, H - 24, 1, "#b7776a", 2);
        var mx = x + w / 2, my = y + h / 2, dx = (W - 24) * .38, dy = (H - 24) * .38;
        g.appendChild(svgEl("path", { d: "M" + mx + " " + (my - dy) + "L" + (mx + dx) + " " + my + "L" + mx + " " + (my + dy) + "L" + (mx - dx) + " " + my + "Z", fill: "none", stroke: "#f3ddae", "stroke-width": 3 }));
        break;
      default:
        symImage(g, SYM[type], x, y, w, h);
    }
  }

  function groups(pz) {
    // zusammenhängende gleiche Objekte im selben Raum (für Tische, Betten, Öfen, Regale, Teppiche)
    var n = pz.n, seen = {}, out = [];
    var merge = { tisch: 1, bett: 1, ofen: 1, regal: 1, teppich: 1 };
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      var ch = pz.objs[r][c]; if (ch === ".") continue;
      var t = OBJ[ch], key = r + "," + c;
      if (seen[key]) continue;
      var cells = [[r, c]]; seen[key] = 1;
      if (merge[t]) {
        for (var i = 0; i < cells.length; i++) {
          var cr = cells[i][0], cc = cells[i][1];
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
            var rr = cr + d[0], c2 = cc + d[1];
            if (rr < 0 || c2 < 0 || rr >= n || c2 >= n) return;
            if (pz.objs[rr][c2] === ch && pz.rows[rr][c2] === pz.rows[r][c] && !seen[rr + "," + c2]) {
              seen[rr + "," + c2] = 1; cells.push([rr, c2]);
            }
          });
        }
      }
      out.push({ type: t, cells: cells });
    }
    return out;
  }

  /* ---------- Rätsel-Widget ---------- */
  function Puzzle(pz, opts) {
    this.pz = pz; this.opts = opts || {};
    this.key = ((window.FRIDOLIN_CONFIG && window.FRIDOLIN_CONFIG.storage) || "fridolin") + ".pz." + pz.id;
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(this.key) || "null"); } catch (e) {}
    this.state = saved || { pieces: {}, crosses: {}, done: {}, helpOpen: {} };
    this.letters = Object.keys(pz.cast).sort().concat(["O"]);
    this.tool = this.letters[0];
    this.root = el("div", { class: "section puzzle", id: "pz-" + pz.id });
    this.build();
  }
  Puzzle.prototype.save = function () {
    try { localStorage.setItem(this.key, JSON.stringify(this.state)); } catch (e) {}
  };
  Puzzle.prototype.nameOf = function (L) {
    return L === "O" ? this.pz.loot.nom : GANG[this.pz.cast[L]].name;
  };
  Puzzle.prototype.colorOf = function (L) { return L === "O" ? "#c08a1e" : GANG[this.pz.cast[L]].c; };
  Puzzle.prototype.build = function () {
    var self = this, pz = this.pz;
    this.root.appendChild(el("h3", null, pz.title));
    this.root.appendChild(el("p", { class: "story" }, pz.story));
    var lay = el("div", { class: "pz-layout" });
    // Karten
    var left = el("div");
    left.appendChild(el("div", { class: "hint-small" }, "Tippe auf eine Karte, um die Figur auszuwählen. Mit einem zweiten Tipp auf die Karte streichst du den Hinweis als erledigt durch."));
    var cards = el("div", { class: "cards" });
    this.cardEls = {};
    this.letters.forEach(function (L) {
      var card = el("div", { class: "card" + (L === "O" ? " loot" : "") });
      if (L === "O") {
        var a = el("div", { class: "avatar" }, pz.loot.sym ? "<img src='" + IMG_DIR + "symbole/" + pz.loot.sym + ".png' alt=''>" : pz.loot.emoji); a.style.setProperty("--c", "#c08a1e");
        card.appendChild(a);
        var t = el("div"); t.appendChild(el("div", { class: "nm" }, pz.loot.nom));
        t.appendChild(el("div", { class: "clue" }, pz.lootClue)); card.appendChild(t);
      } else {
        var key = pz.cast[L], g = GANG[key];
        card.appendChild(avatar(key, L));
        var t2 = el("div"); t2.appendChild(el("div", { class: "nm" }, g.name + " <span class='hint-small'>(" + g.kind + ")</span>"));
        t2.appendChild(el("div", { class: "clue" }, pz.clues[L])); card.appendChild(t2);
      }
      card.addEventListener("click", function () {
        if (self.tool === L) { self.state.done[L] = !self.state.done[L]; self.save(); }
        self.tool = L; self.refresh();
      });
      self.cardEls[L] = card; cards.appendChild(card);
    });
    left.appendChild(cards);
    if (pz.extra && pz.extra.length) {
      var note = el("div", { class: "note" }, "<b>📌 Zusätzliche Hinweise</b>");
      var ul = el("ul"); pz.extra.forEach(function (x) { ul.appendChild(el("li", null, x)); });
      note.appendChild(ul); left.appendChild(note);
    }
    // Raster
    var right = el("div");
    var tb = el("div", { class: "toolbar" });
    this.toolEls = {};
    this.letters.forEach(function (L) {
      var b = el("button", { class: "tool", type: "button", title: self.nameOf(L) });
      if (L === "O") b.innerHTML = pz.loot.sym ? "<img src='" + IMG_DIR + "symbole/" + pz.loot.sym + ".png' alt='' style='width:22px;height:22px;vertical-align:middle'>" : pz.loot.emoji;
      else { var d = el("span", { class: "dot" }, L === "O" ? "" : GANG[pz.cast[L]].name[0]); d.style.setProperty("--c", self.colorOf(L)); b.appendChild(d); }
      b.addEventListener("click", function () { self.tool = L; self.refresh(); });
      self.toolEls[L] = b; tb.appendChild(b);
    });
    [["_cross", "✕", "Kreuz setzen (hier ist sicher niemand)"], ["_erase", "🧽", "Radierer"]].forEach(function (x) {
      var b = el("button", { class: "tool", type: "button", title: x[2] }, x[1]);
      b.addEventListener("click", function () { self.tool = x[0]; self.refresh(); });
      self.toolEls[x[0]] = b; tb.appendChild(b);
    });
    right.appendChild(tb);
    var box = el("div", { class: "gridbox" });
    this.svg = this.drawBoard();
    box.appendChild(this.svg);
    right.appendChild(box);
    right.appendChild(el("div", { class: "hint-small" }, "Z = Zeile (von oben), S = Spalte (von links). Wähle oben eine Figur, ✕ oder den Radierer und tippe dann auf ein Feld."));
    var act = el("div", { class: "pz-actions" });
    if (this.opts.help !== false) {
      var hb = el("button", { class: "btn gold", type: "button" }, "💡 Hilfe");
      hb.addEventListener("click", function () { self.showHelp(); });
      act.appendChild(hb);
    }
    if (this.opts.check !== false) {
      var cb = el("button", { class: "btn green", type: "button" }, "✔ Prüfen");
      cb.addEventListener("click", function () { self.check(); });
      act.appendChild(cb);
    }
    var pb = el("button", { class: "btn ghost", type: "button", title: "Dieses Rätsel auf A4 quer ausdrucken" }, "🖨️ Drucken");
    pb.addEventListener("click", function () { self.print(); });
    act.appendChild(pb);
    var rb = el("button", { class: "btn ghost", type: "button" }, "↺ Neu anfangen");
    rb.addEventListener("click", function () {
      if (!confirmReset(rb)) return;
      self.state = { pieces: {}, crosses: {}, done: {}, helpOpen: {} }; self.save(); self.refresh();
      self.helpBox.innerHTML = ""; self.helpBox.style.display = "none";
    });
    act.appendChild(rb);
    right.appendChild(act);
    this.helpBox = el("div", { class: "helpbox" }); this.helpBox.style.display = "none";
    right.appendChild(this.helpBox);
    lay.appendChild(left); lay.appendChild(right);
    this.root.appendChild(lay);
    this.root.appendChild(el("div", { class: "print-only answerline" }, (pz.question || "Wer war's?") + " <span></span>"));
    this.refresh();
  };
  function confirmReset(btn) {
    // zweistufig statt Browser-Dialog
    if (btn._armed) { btn._armed = false; btn.textContent = "↺ Neu anfangen"; return true; }
    btn._armed = true; btn.textContent = "Wirklich alles löschen?";
    setTimeout(function () { btn._armed = false; btn.textContent = "↺ Neu anfangen"; }, 3000);
    return false;
  }

  Puzzle.prototype.drawBoard = function () {
    var self = this, pz = this.pz, n = pz.n, W = PAD + n * CS + 6;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + W, role: "img", "aria-label": "Grundriss " + pz.title });
    var letters = []; Object.keys(pz.rooms).forEach(function (k) { letters.push(k); });
    var colorOf = {}; letters.forEach(function (k, i) { colorOf[k] = ROOM_COL[i % ROOM_COL.length]; });
    var g0 = svgEl("g", { transform: "translate(" + PAD + "," + PAD + ")" });
    svg.appendChild(g0);
    // Boden mit Holzdielen
    var defs = svgEl("defs", {}); svg.appendChild(defs);
    letters.forEach(function (k) {
      var p = svgEl("pattern", { id: "pl-" + pz.id + "-" + k, width: CS, height: CS * 2 / 3, patternUnits: "userSpaceOnUse" });
      var hh = CS / 3;
      p.appendChild(svgEl("rect", { width: CS, height: CS * 2 / 3, fill: colorOf[k] }));
      p.appendChild(svgEl("path", { d: "M0 " + hh + "H" + CS + "M0 " + (2 * hh) + "H" + CS + "M" + (CS * .3) + " 0V" + hh + "M" + (CS * .8) + " " + hh + "V" + (2 * hh), stroke: "#d7cebf", "stroke-width": 1.2 }));
      defs.appendChild(p);
    });
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      var rm = pz.rows[r][c];
      g0.appendChild(svgEl("rect", { x: c * CS, y: r * CS, width: CS, height: CS, fill: "url(#pl-" + pz.id + "-" + rm + ")" }));
    }
    for (var gi = 1; gi < n; gi++) {
      g0.appendChild(svgEl("line", { x1: gi * CS, y1: 0, x2: gi * CS, y2: n * CS, stroke: "#948c81", "stroke-width": 1.3 }));
      g0.appendChild(svgEl("line", { x1: 0, y1: gi * CS, x2: n * CS, y2: gi * CS, stroke: "#948c81", "stroke-width": 1.3 }));
    }
    // Objekte
    groups(pz).forEach(function (gr) {
      var r0 = 1e9, c0 = 1e9, r1 = -1, c1 = -1;
      gr.cells.forEach(function (x) { r0 = Math.min(r0, x[0]); c0 = Math.min(c0, x[1]); r1 = Math.max(r1, x[0]); c1 = Math.max(c1, x[1]); });
      var rect = (r1 - r0 + 1) * (c1 - c0 + 1) === gr.cells.length;
      var g = svgEl("g", {});
      if (rect) drawObject(g, gr.type, c0 * CS, r0 * CS, (c1 - c0 + 1) * CS, (r1 - r0 + 1) * CS, gr.cells.length === 1);
      else gr.cells.forEach(function (x) { drawObject(g, gr.type, x[1] * CS, x[0] * CS, CS, CS, true); });
      g0.appendChild(g);
    });
    // Raumwände
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) {
      var me = pz.rows[r][c];
      if (c + 1 < n && pz.rows[r][c + 1] !== me) g0.appendChild(svgEl("line", { x1: (c + 1) * CS, y1: r * CS, x2: (c + 1) * CS, y2: (r + 1) * CS, stroke: INK, "stroke-width": 5, "stroke-linecap": "square" }));
      if (r + 1 < n && pz.rows[r + 1][c] !== me) g0.appendChild(svgEl("line", { x1: c * CS, y1: (r + 1) * CS, x2: (c + 1) * CS, y2: (r + 1) * CS, stroke: INK, "stroke-width": 5, "stroke-linecap": "square" }));
    }
    g0.appendChild(svgEl("rect", { x: 0, y: 0, width: n * CS, height: n * CS, fill: "none", stroke: INK, "stroke-width": 8 }));
    // Fenster
    pz.windows.forEach(function (w) {
      var r = w[0], c = w[1], s = w[2], a;
      if (s === "N") a = { x: c * CS + 10, y: -6, width: CS - 20, height: 12 };
      if (s === "S") a = { x: c * CS + 10, y: n * CS - 6, width: CS - 20, height: 12 };
      if (s === "W") a = { x: -6, y: r * CS + 10, width: 12, height: CS - 20 };
      if (s === "E") a = { x: n * CS - 6, y: r * CS + 10, width: 12, height: CS - 20 };
      a.fill = "#b5ced4"; a.stroke = INK; a["stroke-width"] = 2.5; a.rx = 4;
      g0.appendChild(svgEl("rect", a));
    });
    // Raumnamen
    letters.forEach(function (k) {
      var cells = [];
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (pz.rows[r][c] === k) cells.push([r, c]);
      var maxR = Math.max.apply(null, cells.map(function (x) { return x[0]; }));
      var bottom = cells.filter(function (x) { return x[0] === maxR; });
      var cmin = Math.min.apply(null, bottom.map(function (x) { return x[1]; })), cmax = Math.max.apply(null, bottom.map(function (x) { return x[1]; }));
      var cx = (cmin + cmax + 1) / 2 * CS, cy = (maxR + 1) * CS;
      var label = pz.rooms[k].toUpperCase();
      var wpx = label.length * 7.2 + 14;
      g0.appendChild(svgEl("rect", { x: cx - wpx / 2, y: cy - 10, width: wpx, height: 18, rx: 9, fill: "#fff", stroke: "#2a2522", "stroke-width": 1.5 }));
      var t = svgEl("text", { x: cx, y: cy + 3.5, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#2a2522", "font-family": "Nunito,sans-serif" });
      t.textContent = label; g0.appendChild(t);
    });
    // Beschriftung Z/S
    for (var i = 0; i < n; i++) {
      var tz = svgEl("text", { x: PAD - 14, y: PAD + i * CS + CS / 2 + 4, "text-anchor": "middle", "font-size": 12, fill: "#6d655e", "font-weight": 700 });
      tz.textContent = "Z" + (i + 1); svg.appendChild(tz);
      var ts = svgEl("text", { x: PAD + i * CS + CS / 2, y: 13, "text-anchor": "middle", "font-size": 12, fill: "#6d655e", "font-weight": 700 });
      ts.textContent = "S" + (i + 1); svg.appendChild(ts);
    }
    // Markierungen + Klickflächen
    this.marks = svgEl("g", { transform: "translate(" + PAD + "," + PAD + ")", class: "marks" });
    svg.appendChild(this.marks);
    var hits = svgEl("g", { transform: "translate(" + PAD + "," + PAD + ")" });
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) {
      (function (r, c) {
        var h = svgEl("rect", { x: c * CS, y: r * CS, width: CS, height: CS, fill: "transparent", class: "cell-hit" });
        h.addEventListener("click", function () { self.clickCell(r, c); });
        hits.appendChild(h);
      })(r, c);
    }
    svg.appendChild(hits);
    return svg;
  };
  Puzzle.prototype.blocked = function (r, c) {
    var ch = this.pz.objs[r][c]; return ch !== "." && BLOCKED[OBJ[ch]];
  };
  Puzzle.prototype.pieceAt = function (r, c) {
    var p = this.state.pieces;
    for (var L in p) if (p[L][0] === r && p[L][1] === c) return L;
    return null;
  };
  Puzzle.prototype.clickCell = function (r, c) {
    var t = this.tool, k = r + "," + c, here = this.pieceAt(r, c);
    if (t === "_erase") { if (here) delete this.state.pieces[here]; delete this.state.crosses[k]; }
    else if (t === "_cross") {
      if (here) { toast("Hier steht schon jemand – nimm zuerst den Radierer."); return; }
      if (this.state.crosses[k]) delete this.state.crosses[k]; else this.state.crosses[k] = 1;
    } else {
      if (this.blocked(r, c)) { toast("Auf diesem Feld kann niemand stehen."); return; }
      if (here === t) delete this.state.pieces[t];
      else {
        if (here) delete this.state.pieces[here];
        this.state.pieces[t] = [r, c]; delete this.state.crosses[k];
      }
    }
    this.save(); this.refresh();
  };
  Puzzle.prototype.refresh = function () {
    var self = this, pz = this.pz;
    for (var L in this.cardEls) {
      this.cardEls[L].classList.toggle("sel", this.tool === L);
      this.cardEls[L].classList.toggle("done", !!this.state.done[L]);
    }
    for (var T in this.toolEls) this.toolEls[T].classList.toggle("sel", this.tool === T);
    var m = this.marks; while (m.firstChild) m.removeChild(m.firstChild);
    Object.keys(this.state.crosses).forEach(function (k) {
      var p = k.split(","), r = +p[0], c = +p[1], x = c * CS, y = r * CS;
      m.appendChild(svgEl("path", { d: "M" + (x + 18) + " " + (y + 18) + "L" + (x + CS - 18) + " " + (y + CS - 18) + "M" + (x + CS - 18) + " " + (y + 18) + "L" + (x + 18) + " " + (y + CS - 18), stroke: "#9a4b43", "stroke-width": 4.5, "stroke-linecap": "round" }));
    });
    Object.keys(this.state.pieces).forEach(function (L) {
      var rc = self.state.pieces[L], x = rc[1] * CS + CS / 2, y = rc[0] * CS + CS / 2;
      if (L === "O") {
        m.appendChild(svgEl("circle", { cx: x, cy: y, r: 22, fill: "#faf5e9", stroke: INK, "stroke-width": 2.5 }));
        if (pz.loot.sym) { var gg = svgEl("g", {}); symImage(gg, pz.loot.sym, x - 22, y - 22, 44, 44, .8); m.appendChild(gg); }
        else { var e = svgEl("text", { x: x, y: y + 8, "text-anchor": "middle", "font-size": 22 }); e.textContent = pz.loot.emoji; m.appendChild(e); }
        return;
      }
      m.appendChild(svgEl("circle", { cx: x, cy: y, r: 21, fill: self.colorOf(L), stroke: INK, "stroke-width": 2.5 }));
      m.appendChild(svgEl("circle", { cx: x, cy: y, r: 15.5, fill: "none", stroke: "#faf5e9", "stroke-width": 2 }));
      var t = svgEl("text", { x: x, y: y + 6.5, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#fff", "font-family": "Nunito,sans-serif" });
      t.textContent = GANG[pz.cast[L]].name[0];
      m.appendChild(t);
    });
  };
  Puzzle.prototype.print = function () {
    var area = document.getElementById("print-area");
    if (!area) { area = el("div", { id: "print-area" }); document.body.appendChild(area); }
    area.innerHTML = "";
    var clone = this.root.cloneNode(true);
    clone.classList.add("print-me"); clone.removeAttribute("id");
    // eigene IDs für die Bodenmuster, sonst zeigt der Druck die Böden nicht
    clone.querySelectorAll("pattern").forEach(function (p) { p.id = "pr-" + p.id; });
    clone.querySelectorAll("[fill^='url(#pl-']").forEach(function (r) { r.setAttribute("fill", r.getAttribute("fill").replace("url(#pl-", "url(#pr-pl-")); });
    var left = clone.querySelector(".pz-layout > div"), al = clone.querySelector(".answerline");
    if (left && al) left.appendChild(al);
    area.appendChild(clone);
    document.body.classList.add("printing");
    var done = function () {
      document.body.classList.remove("printing"); area.innerHTML = "";
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    setTimeout(function () { window.print(); }, 50);
  };
  Puzzle.prototype.correct = function (L) {
    var a = this.state.pieces[L], b = this.pz.solution[L];
    return a && a[0] === b[0] && a[1] === b[1];
  };
  Puzzle.prototype.cellName = function (rc) { return "Z" + (rc[0] + 1) + " S" + (rc[1] + 1); };
  Puzzle.prototype.showHelp = function () {
    var self = this, pz = this.pz, steps = pz.steps, hb = this.helpBox;
    hb.style.display = "block"; hb.innerHTML = "";
    var wrong = this.letters.filter(function (L) { return self.state.pieces[L] && !self.correct(L); });
    var k = -1;
    for (var i = 0; i < steps.length; i++) if (!this.correct(steps[i].who)) { k = i; break; }
    if (wrong.length) {
      hb.appendChild(el("div", { class: "msg err" }, "⚠️ Achtung: " + wrong.map(function (L) { return "<b>" + self.nameOf(L) + "</b>"; }).join(", ") +
        (wrong.length > 1 ? " stehen" : " steht") + " noch nicht am richtigen Ort. Nimm " + (wrong.length > 1 ? "diese Figuren" : "die Figur") + " am besten wieder vom Feld."));
    }
    var doneSteps = steps.filter(function (s, i) { return (k === -1 || i < k); });
    if (doneSteps.length) {
      hb.appendChild(el("h5", null, k === -1 ? "Alles richtig gelöst:" : "Das hast du schon richtig:"));
      var ul = el("ul");
      doneSteps.forEach(function (s) { ul.appendChild(el("li", null, "✔ " + s.short)); });
      hb.appendChild(ul);
    }
    var ahead = k === -1 ? [] : steps.slice(k + 1).filter(function (s) { return self.correct(s.who); });
    if (ahead.length) hb.appendChild(el("div", { class: "hint-small" }, "Auch schon richtig gesetzt: " + ahead.map(function (s) { return self.nameOf(s.who); }).join(", ") + "."));
    if (k === -1) {
      hb.appendChild(el("div", { class: "msg ok" }, "🎉 Alle stehen am richtigen Ort! " + (this.opts.check !== false ? "Drücke auf «Prüfen»." : "Wer war allein mit " + pz.loot.dat + " im Raum?")));
      return;
    }
    var s = steps[k];
    var box = el("div", { class: "next" });
    box.appendChild(el("h5", null, k === 0 ? "So kannst du anfangen:" : "Nächster Schritt:"));
    box.appendChild(el("div", null, "💡 " + s.tip));
    var full = el("div", { style: "margin-top:8px;display:none" }, s.text);
    var more = el("button", { class: "btn ghost", type: "button", style: "margin-top:8px;font-size:14px;padding:6px 12px" }, "Ganze Erklärung zeigen");
    more.addEventListener("click", function () { full.style.display = "block"; more.style.display = "none"; self.state.helpOpen[k] = 1; self.save(); });
    if (this.state.helpOpen[k]) { full.style.display = "block"; more.style.display = "none"; }
    box.appendChild(more); box.appendChild(full);
    hb.appendChild(box);
  };
  Puzzle.prototype.check = function () {
    var self = this, pz = this.pz, hb = this.helpBox;
    hb.style.display = "block"; hb.innerHTML = "";
    var missing = this.letters.filter(function (L) { return !self.state.pieces[L]; });
    if (missing.length) {
      hb.appendChild(el("div", { class: "msg info" }, "Es fehlen noch: " + missing.map(function (L) { return self.nameOf(L); }).join(", ") + ".")); return;
    }
    var wrong = this.letters.filter(function (L) { return !self.correct(L); });
    if (wrong.length) {
      hb.appendChild(el("div", { class: "msg err" }, "Noch nicht ganz: " + wrong.length + (wrong.length > 1 ? " Figuren stehen" : " Figur steht") + " am falschen Ort. Tipp: Drücke auf «Hilfe»."));
      return;
    }
    var cul = GANG[pz.cast[pz.culprit]].name;
    hb.appendChild(el("div", { class: "msg ok celebrate" }, "🎉 Gelöst! " + pz.loot.nom + " war in " + this.cellName(pz.solution.O) + ". Nur <b>" + cul + "</b> war mit " + pz.loot.dat + " im selben Raum – " + cul + " war's!"));
  };

  /* ---------- Legende ---------- */
  function legendIcon(type) {
    var s = svgEl("svg", { viewBox: "0 0 60 60" });
    s.appendChild(svgEl("rect", { x: 0, y: 0, width: 60, height: 60, rx: 8, fill: "#efe5cb" }));
    symImage(s, SYM[type], 0, 0, 60, 60, .9);
    return s;
  }

  window.SchneeDoku = { Puzzle: Puzzle, GANG: GANG, legendIcon: legendIcon, avatar: avatar, el: el, toast: toast };
})();
