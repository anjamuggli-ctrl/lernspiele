/* Logikgitter (Einstein-Rätsel) */
(function () {
  "use strict";
  var SD = window.SchneeDoku, el = SD.el;
  function skey() { return ((window.FRIDOLIN_CONFIG && window.FRIDOLIN_CONFIG.storage) || "fridolin") + ".logik."; }

  // p: {id,title,story,cats:[{name,items:[...]}], sol:[[idx cat1, idx cat2,...] per person], clues:[{text,refs:[[c,i],...]}], done}
  function Gitter(p, opts) {
    this.p = p; this.opts = opts || {};
    this.n = p.cats[0].items.length; this.m = p.cats.length - 1;
    this.key = skey() + p.id;
    var saved = null; try { saved = JSON.parse(localStorage.getItem(this.key) || "null"); } catch (e) {}
    this.st = saved || { cell: {}, done: {}, tip: null };
    this.rows = [0]; for (var c = this.m; c >= 2; c--) this.rows.push(c);
    this.root = el("div", { class: "section logik", id: "lg-" + p.id });
    this.build();
  }
  Gitter.prototype.save = function () { try { localStorage.setItem(this.key, JSON.stringify(this.st)); } catch (e) {} };
  Gitter.prototype.personOf = function (c, i) {
    if (c === 0) return i;
    for (var p = 0; p < this.n; p++) if (this.p.sol[p][c - 1] === i) return p;
  };
  Gitter.prototype.truth = function (r, i, c, j) { return this.personOf(r, i) === this.personOf(c, j); };
  Gitter.prototype.blocks = function () {
    var out = [], self = this;
    this.rows.forEach(function (r) { for (var c = 1; c <= self.m; c++) if (r === 0 || c < r) out.push([r, c]); });
    return out;
  };
  Gitter.prototype.k = function (r, i, c, j) { return r + "." + i + "|" + c + "." + j; };
  Gitter.prototype.build = function () {
    var self = this, p = this.p, R = this.root, n = this.n;
    R.appendChild(el("h3", null, p.title));
    if (p.story) R.appendChild(el("p", { class: "story" }, p.story));
    var lay = el("div", { class: "lg-layout" });
    var left = el("div");
    left.appendChild(el("div", { class: "hint-small" }, "Tippe auf einen Hinweis, wenn du ihn verwendet hast – er wird durchgestrichen."));
    var ol = el("ol", { class: "lg-clues" });
    this.clueEls = [];
    p.clues.forEach(function (cl, i) {
      var li = el("li", null, cl.text);
      li.classList.toggle("done", !!self.st.done[i]);
      li.addEventListener("click", function () { self.st.done[i] = !self.st.done[i]; li.classList.toggle("done", self.st.done[i]); self.save(); });
      self.clueEls.push(li); ol.appendChild(li);
    });
    left.appendChild(ol);
    var right = el("div");
    right.appendChild(el("div", { class: "hint-small" }, "Tippe ein Feld: einmal ✕ (passt nicht) · zweimal ✓ (passt) · dreimal leer. Ein ✓ füllt Zeile und Spalte im selben Block automatisch mit ✕."));
    var wrap = el("div", { class: "lg-wrap" });
    var t = el("table", { class: "lg-grid" });
    // Kopf
    var h1 = el("tr"), h2 = el("tr");
    h1.appendChild(el("th", { class: "corner", colspan: 2, rowspan: 2 }));
    for (var c = 1; c <= this.m; c++) {
      h1.appendChild(el("th", { class: "catname", colspan: n }, p.cats[c].name));
      for (var j = 0; j < n; j++) {
        var th = el("th", { class: "itemcol" + (j === n - 1 ? " bend" : "") }); th.appendChild(el("span", null, p.cats[c].items[j])); h2.appendChild(th);
      }
    }
    var thead = el("thead"); thead.appendChild(h1); thead.appendChild(h2); t.appendChild(thead);
    var tb = el("tbody");
    this.td = {};
    this.rows.forEach(function (r) {
      for (var i = 0; i < n; i++) {
        var tr = el("tr", { class: i === n - 1 ? "bend" : "" });
        if (i === 0) { var cn = el("th", { class: "catrow", rowspan: n }); cn.appendChild(el("span", null, p.cats[r].name)); tr.appendChild(cn); }
        var ih = el("th", { class: "itemrow" });
        if (r === 0 && p.cats[0].imgs) {
          var c0 = window.FRIDOLIN_CONFIG || {};
          ih.appendChild(el("img", { class: "lg-face", alt: "", src: (c0.base != null ? c0.base : "fridolin/") + "img/" + p.cats[0].imgs[i] + ".png" }));
        }
        ih.appendChild(document.createTextNode(p.cats[r].items[i]));
        tr.appendChild(ih);
        for (var c = 1; c <= self.m; c++) {
          for (var j = 0; j < n; j++) {
            var cls = j === n - 1 ? "bend" : "";
            if (!(r === 0 || c < r)) { tr.appendChild(el("td", { class: "void " + cls })); continue; }
            var td = el("td", { class: "cell " + cls });
            (function (r, i, c, j, td) {
              td.addEventListener("click", function () { self.cycle(r, i, c, j); });
            })(r, i, c, j, td);
            self.td[self.k(r, i, c, j)] = td;
            tr.appendChild(td);
          }
        }
        tb.appendChild(tr);
      }
    });
    t.appendChild(tb); wrap.appendChild(t); right.appendChild(wrap);
    var act = el("div", { class: "pz-actions" });
    if (this.opts.help !== false) { var hb = el("button", { class: "btn gold", type: "button" }, "💡 Hilfe"); hb.addEventListener("click", function () { self.help(); }); act.appendChild(hb); }
    if (this.opts.check !== false) { var cb = el("button", { class: "btn green", type: "button" }, "✔ Prüfen"); cb.addEventListener("click", function () { self.check(); }); act.appendChild(cb); }
    var pb = el("button", { class: "btn ghost", type: "button" }, "🖨️ Drucken"); pb.addEventListener("click", function () { self.print(); }); act.appendChild(pb);
    var rb = el("button", { class: "btn ghost", type: "button" }, "↺ Neu anfangen");
    rb.addEventListener("click", function () {
      if (!rb._armed) { rb._armed = true; rb.textContent = "Wirklich alles löschen?"; setTimeout(function () { rb._armed = false; rb.textContent = "↺ Neu anfangen"; }, 3000); return; }
      rb._armed = false; rb.textContent = "↺ Neu anfangen";
      self.st = { cell: {}, done: {}, tip: null }; self.save(); self.refresh();
      self.clueEls.forEach(function (li) { li.classList.remove("done"); }); self.box.style.display = "none";
    });
    act.appendChild(rb);
    right.appendChild(act);
    this.box = el("div", { class: "helpbox" }); this.box.style.display = "none"; right.appendChild(this.box);
    lay.appendChild(left); lay.appendChild(right); R.appendChild(lay);
    this.refresh();
  };
  Gitter.prototype.setCell = function (r, i, c, j, v) {
    var k = this.k(r, i, c, j);
    if (v) this.st.cell[k] = v; else delete this.st.cell[k];
    if (v === 2) { // automatische Kreuze im Block
      for (var x = 0; x < this.n; x++) {
        if (x !== j && !this.st.cell[this.k(r, i, c, x)]) this.st.cell[this.k(r, i, c, x)] = 1;
        if (x !== i && !this.st.cell[this.k(r, x, c, j)]) this.st.cell[this.k(r, x, c, j)] = 1;
      }
    }
  };
  Gitter.prototype.cycle = function (r, i, c, j) {
    var v = this.st.cell[this.k(r, i, c, j)] || 0;
    this.setCell(r, i, c, j, (v + 1) % 3);
    this.st.tip = null; this.save(); this.refresh();
  };
  Gitter.prototype.refresh = function () {
    for (var k in this.td) {
      var v = this.st.cell[k] || 0, td = this.td[k];
      td.classList.toggle("x", v === 1); td.classList.toggle("ok", v === 2); td.classList.remove("hl");
    }
  };
  Gitter.prototype.scan = function () {
    var self = this, wrong = [], missing = [];
    this.blocks().forEach(function (b) {
      var r = b[0], c = b[1];
      for (var i = 0; i < self.n; i++) for (var j = 0; j < self.n; j++) {
        var v = self.st.cell[self.k(r, i, c, j)] || 0, tr = self.truth(r, i, c, j);
        if ((v === 2 && !tr) || (v === 1 && tr)) wrong.push([r, i, c, j]);
        if (tr && v !== 2) missing.push([r, i, c, j]);
      }
    });
    return { wrong: wrong, missing: missing };
  };
  Gitter.prototype.clueFor = function (r, i, c, j) {
    var best = -1, bs = -1, self = this;
    var pr = this.personOf(r, i);
    this.p.clues.forEach(function (cl, idx) {
      var s = 0;
      cl.refs.forEach(function (rf) {
        if (rf[0] === r && rf[1] === i) s += 2;
        if (rf[0] === c && rf[1] === j) s += 2;
        if (self.personOf(rf[0], rf[1]) === pr) s += 1;
      });
      if (s > bs) { bs = s; best = idx; }
    });
    return best;
  };
  Gitter.prototype.label = function (r, i) { return this.p.cats[r].items[i]; };
  Gitter.prototype.help = function () {
    var self = this, b = this.box, s = this.scan();
    b.style.display = "block"; b.innerHTML = ""; this.refresh();
    if (s.wrong.length) {
      s.wrong.forEach(function (w) { self.td[self.k(w[0], w[1], w[2], w[3])].classList.add("hl"); });
      b.appendChild(el("div", { class: "msg err" }, "⚠️ " + s.wrong.length + (s.wrong.length > 1 ? " Felder stimmen" : " Feld stimmt") + " nicht – ich habe sie gelb markiert. Korrigiere sie zuerst."));
      return;
    }
    if (!s.missing.length) { b.appendChild(el("div", { class: "msg ok" }, "🎉 Alles richtig ausgefüllt!")); return; }
    var m = s.missing[0], key = m.join(",");
    var td = this.td[this.k(m[0], m[1], m[2], m[3])];
    var box = el("div", { class: "next" });
    if (this.st.tip !== key) {
      this.st.tip = key;
      var ci = this.clueFor(m[0], m[1], m[2], m[3]);
      box.appendChild(el("div", null, "💡 Überlege, was zu <b>" + this.label(m[0], m[1]) + "</b> gehört. Schau dir dazu <b>Hinweis " + (ci + 1) + "</b> an – oft hilft er zusammen mit dem, was du schon weisst."));
      box.appendChild(el("div", { class: "hint-small", style: "margin-top:6px" }, "Nochmals «Hilfe» trägt das richtige ✓ für dich ein."));
      if (this.clueEls[ci]) { this.clueEls[ci].classList.add("flash"); var li = this.clueEls[ci]; setTimeout(function () { li.classList.remove("flash"); }, 1800); }
    } else {
      this.setCell(m[0], m[1], m[2], m[3], 2); this.st.tip = null; this.refresh();
      this.td[this.k(m[0], m[1], m[2], m[3])].classList.add("hl");
      box.appendChild(el("div", null, "🔑 <b>" + this.label(m[0], m[1]) + "</b> gehört zu <b>" + this.label(m[2], m[3]) + "</b>. Ich habe das ✓ eingetragen."));
    }
    this.save(); b.appendChild(box);
  };
  Gitter.prototype.check = function () {
    var b = this.box, s = this.scan(); b.style.display = "block"; b.innerHTML = "";
    if (!s.wrong.length && !s.missing.length) { b.appendChild(el("div", { class: "msg ok celebrate" }, "🎉 Gelöst! " + (this.p.done || ""))); return; }
    if (s.wrong.length) b.appendChild(el("div", { class: "msg err" }, s.wrong.length + (s.wrong.length > 1 ? " Felder stimmen" : " Feld stimmt") + " noch nicht. Tipp: Drücke auf «Hilfe»."));
    else b.appendChild(el("div", { class: "msg info" }, "Bisher stimmt alles – es fehlen aber noch " + s.missing.length + " ✓."));
  };
  Gitter.prototype.print = function () {
    var area = document.getElementById("print-area");
    if (!area) { area = el("div", { id: "print-area" }); document.body.appendChild(area); }
    area.innerHTML = "";
    var clone = this.root.cloneNode(true);
    clone.classList.add("print-me", "print-logik"); clone.removeAttribute("id");
    clone.querySelectorAll("td").forEach(function (td) { td.classList.remove("x", "ok", "hl"); });
    clone.querySelectorAll("li").forEach(function (li) { li.classList.remove("done"); });
    area.appendChild(clone);
    document.body.classList.add("printing");
    var done = function () { document.body.classList.remove("printing"); area.innerHTML = ""; window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    setTimeout(function () { window.print(); }, 50);
  };
  window.Logik = { Gitter: Gitter };
})();
