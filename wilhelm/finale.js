/* Finale: Geschichte auflösen und Foto vom Schneemann hochladen */
(function () {
  "use strict";
  var SD = window.SchneeDoku, el = SD.el;
  function cfg() { return window.FRIDOLIN_CONFIG || {}; }
  function key() { return (cfg().storage || "fridolin") + ".foto"; }

  function shrink(file, max, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = function () { cb(null); };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  function confetti(box) {
    var flakes = ["❄", "✨", "⭐", "❄", "🎉", "❄"];
    for (var i = 0; i < 36; i++) {
      var f = el("span", { class: "flake" }, flakes[i % flakes.length]);
      f.style.left = Math.random() * 100 + "%";
      f.style.animationDelay = (Math.random() * 1.2) + "s";
      f.style.fontSize = (14 + Math.random() * 18) + "px";
      box.appendChild(f);
    }
    setTimeout(function () { box.querySelectorAll(".flake").forEach(function (f) { f.remove(); }); }, 4500);
  }

  // c: {story, sceneImg, uploadIntro, caption, thanks, snow}
  function render(n, b, c, onDone) {
    var s1 = el("div", { class: "section finale" });
    s1.appendChild(el("div", null, c.story));
    b.appendChild(s1);
    if (c.sceneImg && window.Nonogramm) window.Nonogramm.reveal(s1, c.sceneImg, "", true);
    var s2 = el("div", { class: "section finale-upload" });
    s2.appendChild(el("h3", null, "📸 " + (c.uploadTitle || "Foto hochladen")));
    s2.appendChild(el("div", null, c.uploadIntro));
    var lab = el("label", { class: "btn green upload-btn" }, "📷 Foto auswählen");
    var inp = el("input", { type: "file", accept: "image/*", style: "display:none" });
    lab.appendChild(inp); s2.appendChild(lab);
    var msg = el("div", { style: "margin-top:10px" }); s2.appendChild(msg);
    var frame = el("div", { class: "polaroid" }); frame.style.display = "none";
    var img = el("img", { alt: "Foto" }); frame.appendChild(img);
    frame.appendChild(el("div", { class: "pcap" }, c.caption || ""));
    s2.appendChild(frame);
    b.appendChild(s2);
    var saved = null; try { saved = localStorage.getItem(key()); } catch (e) {}
    if (saved) { img.src = saved; frame.style.display = "block"; msg.className = "msg ok"; msg.innerHTML = c.thanks; lab.firstChild.textContent = "📷 Anderes Foto wählen"; }
    inp.addEventListener("change", function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      msg.className = "hint-small"; msg.textContent = "Foto wird vorbereitet …";
      shrink(f, 1400, function (data) {
        if (!data) { msg.className = "msg err"; msg.textContent = "Dieses Bild konnte nicht gelesen werden. Versuch es mit einem anderen Foto."; return; }
        img.src = data; frame.style.display = "block"; frame.classList.remove("pop"); void frame.offsetWidth; frame.classList.add("pop");
        confetti(s2);
        try { localStorage.setItem(key(), data); } catch (e) {}
        lab.firstChild.textContent = "📷 Anderes Foto wählen";
        msg.className = "hint-small"; msg.textContent = "Foto wird verschickt …";
        onDone(data, function (ok) {
          msg.className = ok ? "msg ok" : "msg info";
          msg.innerHTML = ok ? c.thanks : c.thanks + "<br><span class='hint-small'>(Das Verschicken hat gerade nicht geklappt – es wird beim nächsten Öffnen der Seite automatisch nochmals versucht.)</span>";
        });
        frame.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
  }
  window.Finale = { render: render };
})();
