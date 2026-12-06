/* Bilderrätsel (Rebus) */
(function () {
  "use strict";
  var SD = window.SchneeDoku, el = SD.el;
  function storeKey() { return ((window.FRIDOLIN_CONFIG && window.FRIDOLIN_CONFIG.storage) || "fridolin") + ".rebus."; }

  // set: {id,title,story,items:[{id,parts:[{e,l}|{op:"-",t}|{op:"+",t}|{op:"=",a,b}],answer,mark,tips}],showLabels,solutionRow}
  function RebusSet(set, opts) {
    this.set = set; this.opts = opts || {};
    this.key = storeKey() + set.id;
    var saved = null; try { saved = JSON.parse(localStorage.getItem(this.key) || "null"); } catch (e) {}
    this.st = saved || { v: {}, tips: {}, rev: {} };
    this.root = el("div", { class: "section rebusset", id: "rb-" + set.id });
    this.build();
  }
  RebusSet.prototype.save = function () { try { localStorage.setItem(this.key, JSON.stringify(this.st)); } catch (e) {} };
  RebusSet.prototype.build = function () {
    var self = this, s = this.set, r = this.root;
    r.appendChild(el("h3", null, s.title));
    if (s.story) r.appendChild(el("p", { class: "story" }, s.story));
    this.items = [];
    s.items.forEach(function (it, idx) { self.items.push(self.item(it, idx)); });
    if (s.solutionRow) {
      var sol = el("div", { class: "lsgrow" });
      sol.appendChild(el("div", { class: "lsglabel" }, "Lösungswort:"));
      var boxes = el("div", { class: "rboxes" });
      self.solBoxes = s.items.map(function (it, i) {
        var b = el("div", { class: "rbox mark ro" });
        b.appendChild(el("span", { class: "num" }, String(i + 1)));
        b.appendChild(el("span", { class: "ch" }));
        boxes.appendChild(b); return b;
      });
      sol.appendChild(boxes); r.appendChild(sol);
    }
    var act = el("div", { class: "pz-actions" });
    var pb = el("button", { class: "btn ghost", type: "button" }, "🖨️ Drucken");
    pb.addEventListener("click", function () { self.print(); });
    act.appendChild(pb);
    r.appendChild(act);
    this.refreshSol();
  };
  RebusSet.prototype.item = function (it, idx) {
    var self = this, card = el("div", { class: "rebus" });
    card.appendChild(el("div", { class: "rnum" }, String(idx + 1)));
    var eq = el("div", { class: "requation" });
    it.parts.forEach(function (p, i) {
      if (p.e) {
        if (i > 0) eq.appendChild(el("span", { class: "rop plus" }, "+"));
        var pic = el("div", { class: "rpic" });
        pic.appendChild(el("div", { class: "remoji" }, p.e));
        if (self.set.showLabels && p.l) pic.appendChild(el("div", { class: "rlabel" }, p.l));
        eq.appendChild(pic);
      } else if (p.op === "-") eq.appendChild(el("span", { class: "rop minus" }, "− " + p.t));
      else if (p.op === "+") eq.appendChild(el("span", { class: "rop add" }, "+ " + p.t));
      else if (p.op === "=") eq.appendChild(el("span", { class: "rop repl" }, p.a + " = " + p.b));
    });
    card.appendChild(eq);
    var boxes = el("div", { class: "rboxes" }), inputs = [];
    var vals = this.st.v[it.id] || [];
    for (var k = 0; k < it.answer.length; k++) {
      (function (k) {
        var b = el("div", { class: "rbox" + (it.mark === k + 1 ? " mark" : "") });
        if (it.mark === k + 1) b.appendChild(el("span", { class: "num" }, String(idx + 1)));
        var inp = el("input", { type: "text", maxlength: 1, autocomplete: "off", autocapitalize: "characters", spellcheck: "false", "aria-label": "Buchstabe " + (k + 1) });
        inp.value = vals[k] || "";
        inp.addEventListener("input", function () {
          var v = inp.value.toUpperCase().replace(/[^A-ZÄÖÜ]/g, "").slice(-1);
          inp.value = v;
          var arr = self.st.v[it.id] || []; arr[k] = v; self.st.v[it.id] = arr;
          inp.classList.remove("revealed");
          self.save(); self.refreshSol();
          if (v && inputs[k + 1]) inputs[k + 1].focus();
        });
        inp.addEventListener("keydown", function (e) { if (e.key === "Backspace" && !inp.value && inputs[k - 1]) inputs[k - 1].focus(); });
        if (self.st.rev[it.id] && self.st.rev[it.id][k]) inp.classList.add("revealed");
        inputs.push(inp); b.appendChild(inp); boxes.appendChild(b);
      })(k);
    }
    card.appendChild(boxes);
    var fb = el("div", { class: "rfeedback" });
    if (this.opts.check !== false || this.opts.help !== false) {
      var act = el("div", { class: "ractions" });
      if (this.opts.help !== false) {
        var hb = el("button", { class: "btn gold small", type: "button" }, "💡 Hilfe");
        hb.addEventListener("click", function () { self.help(it, inputs, fb); });
        act.appendChild(hb);
      }
      if (this.opts.check !== false) {
        var cb = el("button", { class: "btn green small", type: "button" }, "✔ Prüfen");
        cb.addEventListener("click", function () { self.check(it, inputs, fb); });
        act.appendChild(cb);
      }
      card.appendChild(act);
    }
    card.appendChild(fb);
    this.root.appendChild(card);
    return { it: it, inputs: inputs };
  };
  RebusSet.prototype.word = function (inputs) { return inputs.map(function (i) { return i.value || ""; }).join(""); };
  RebusSet.prototype.check = function (it, inputs, fb) {
    var w = this.word(inputs);
    if (w.length < it.answer.length) { fb.className = "rfeedback msg info"; fb.textContent = "Es fehlen noch Buchstaben."; return; }
    if (w === it.answer) { fb.className = "rfeedback msg ok"; fb.innerHTML = "🎉 Richtig: <b>" + it.answer + "</b>! " + (it.explain || ""); }
    else { fb.className = "rfeedback msg err"; fb.textContent = "Noch nicht ganz. Tipp: Drücke auf «Hilfe»."; }
  };
  RebusSet.prototype.help = function (it, inputs, fb) {
    var w = this.word(inputs), tips = it.tips || [];
    if (w === it.answer) { this.check(it, inputs, fb); return; }
    var seen = this.st.tips[it.id] || 0;
    fb.className = "rfeedback helpbox"; fb.innerHTML = "";
    if (seen < tips.length) {
      fb.appendChild(el("div", null, "💡 " + tips[seen]));
      this.st.tips[it.id] = seen + 1;
      fb.appendChild(el("div", { class: "hint-small", style: "margin-top:4px" }, seen + 1 < tips.length ? "Mehr Hilfe? Nochmals auf «Hilfe» drücken." : "Nochmals «Hilfe» verrät einen Buchstaben."));
    } else {
      var k = -1;
      for (var i = 0; i < it.answer.length; i++) if ((inputs[i].value || "") !== it.answer[i]) { k = i; break; }
      inputs[k].value = it.answer[k]; inputs[k].classList.add("revealed");
      var arr = this.st.v[it.id] || []; arr[k] = it.answer[k]; this.st.v[it.id] = arr;
      var rv = this.st.rev[it.id] || {}; rv[k] = 1; this.st.rev[it.id] = rv;
      fb.appendChild(el("div", null, "🔑 Der " + (k + 1) + ". Buchstabe ist ein <b>" + it.answer[k] + "</b>."));
      this.refreshSol();
    }
    this.save();
  };
  RebusSet.prototype.refreshSol = function () {
    if (!this.solBoxes) return;
    var self = this;
    this.items.forEach(function (x, i) {
      var ch = x.it.mark ? (x.inputs[x.it.mark - 1].value || "") : "";
      self.solBoxes[i].querySelector(".ch").textContent = ch;
    });
  };
  RebusSet.prototype.print = function () {
    var area = document.getElementById("print-area");
    if (!area) { area = el("div", { id: "print-area" }); document.body.appendChild(area); }
    area.innerHTML = "";
    var clone = this.root.cloneNode(true);
    clone.classList.add("print-me", "print-rebus"); clone.removeAttribute("id");
    clone.querySelectorAll("input").forEach(function (i) { i.removeAttribute("value"); i.value = ""; });
    clone.querySelectorAll(".ch").forEach(function (c) { c.textContent = ""; });
    area.appendChild(clone);
    document.body.classList.add("printing");
    var done = function () { document.body.classList.remove("printing"); area.innerHTML = ""; window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    setTimeout(function () { window.print(); }, 50);
  };

  window.Rebus = { RebusSet: RebusSet };
})();
