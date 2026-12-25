// sjtkang.net: small behaviours. No libraries.
//
// How the desktop works:
//   top bar          → moves between sections of the site
//   window buttons   → _ minimises, × closes (the taskbar brings it back)
//   taskbar buttons  → restore and focus a window on this page
//   Start            → a menu of the whole site
//   desktop icons    → shortcuts to things that aren't one click away elsewhere
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = function () { return matchMedia("(prefers-reduced-motion: reduce)").matches; };
  var z = 20;

  // ---------- clocks ----------
  function tick() {
    var d = new Date();
    $$("[data-clock=local]").forEach(function (el) {
      el.textContent = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    });
    $$("[data-clock=seoul]").forEach(function (el) {
      el.textContent = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul" });
    });
  }
  tick();
  setInterval(tick, 20000);

  // ---------- pointer glow ----------
  var desk = $(".desk");
  if (desk && !calm()) {
    desk.addEventListener("mousemove", function (e) {
      var r = desk.getBoundingClientRect();
      desk.style.setProperty("--mx", e.clientX - r.left + "px");
      desk.style.setProperty("--my", e.clientY - r.top + "px");
    });
  }

  // ---------- windows ----------
  function taskFor(win) { return win.id ? $('.taskbar [data-focus="#' + win.id + '"]') : null; }

  function setActive(win) {
    $$(".taskbar [data-focus]").forEach(function (t) {
      var on = !!win && t.getAttribute("data-focus") === "#" + win.id;
      t.classList.toggle("on", on);
      t.setAttribute("aria-pressed", String(on));
    });
    $$(".win[data-name] > .tbar").forEach(function (bar) {
      bar.classList.toggle("off", !win || bar.parentElement !== win);
    });
  }

  function raise(win) {
    if (win.classList.contains("win")) win.style.zIndex = String(++z);
    if (win.hasAttribute("data-name")) setActive(win);
  }

  function hideWin(win) {
    if (!win || win.hidden) return;
    win.hidden = true;
    var name = win.getAttribute("data-name");
    if (name && win.getAttribute("data-stub") !== "none") {
      var stub = document.createElement("div");
      stub.className = "minimized";
      stub.setAttribute("data-stub-for", win.id);
      var msg = document.createElement("span");
      msg.textContent = name + " is minimised to the taskbar.";
      var btn = document.createElement("button");
      btn.className = "btn";
      btn.type = "button";
      btn.textContent = "Restore " + name;
      btn.addEventListener("click", function () { showWin(win, true); });
      stub.appendChild(msg);
      stub.appendChild(btn);
      win.parentNode.insertBefore(stub, win.nextSibling);
    }
    var t = taskFor(win);
    if (t) { t.classList.remove("on"); t.setAttribute("aria-pressed", "false"); }
  }

  function showWin(win, scroll) {
    if (!win) return;
    var stub = $('[data-stub-for="' + win.id + '"]');
    if (stub) stub.remove();
    win.hidden = false;
    raise(win);
    if (scroll) {
      win.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
      if (!calm() && win.animate) win.animate([{ filter: "brightness(1.25)" }, { filter: "none" }], { duration: 450 });
    }
  }

  // title-bar buttons
  $$("[data-win]").forEach(function (b) {
    b.addEventListener("click", function () {
      var win = b.parentElement.closest(".win:not(.tbtn)");
      if (win) hideWin(win);
    });
  });

  // taskbar buttons and anything else that points at a window on this page
  $$("[data-focus]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      var t = $(b.getAttribute("data-focus"));
      if (!t) return;
      e.preventDefault();
      showWin(t, true);
    });
  });

  // clicking inside a window brings it to the front
  $$(".win[data-name]").forEach(function (win) {
    win.addEventListener("pointerdown", function () { raise(win); });
  });

  // drag a title bar to move its window; double-click to snap back
  var drag = null, pos = new WeakMap();
  $$(".tbar").forEach(function (bar) {
    bar.title = bar.title || "Drag to move · double-click to snap back";
    bar.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.target.closest("button, a")) return;
      var win = bar.closest(".win");
      if (!win) return;
      var p = pos.get(win) || { x: 0, y: 0 };
      drag = { win: win, bar: bar, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y };
      raise(win);
      try { bar.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });
    bar.addEventListener("pointermove", function (e) {
      if (!drag || drag.bar !== bar) return;
      var x = drag.ox + e.clientX - drag.sx, y = drag.oy + e.clientY - drag.sy;
      pos.set(drag.win, { x: x, y: y });
      drag.win.style.translate = x + "px " + y + "px";
    });
    function up(e) {
      if (!drag || drag.bar !== bar) return;
      try { bar.releasePointerCapture(e.pointerId); } catch (_) {}
      drag = null;
    }
    bar.addEventListener("pointerup", up);
    bar.addEventListener("pointercancel", up);
    bar.addEventListener("dblclick", function () {
      var win = bar.closest(".win");
      if (!win) return;
      pos.delete(win);
      win.style.translate = "";
    });
  });

  // ---------- README.TXT (home) ----------
  var readme = $("#readme");
  $$("[data-readme]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!readme) return;
      if (readme.hidden) { readme.hidden = false; raise(readme); } else readme.hidden = true;
      b.setAttribute("aria-expanded", String(!readme.hidden));
    });
  });

  // ---------- Start menu ----------
  var startBtn = $("#start"), startMenu = $("#startmenu");
  function closeStart() {
    if (!startMenu || startMenu.hidden) return;
    startMenu.hidden = true;
    startBtn.setAttribute("aria-expanded", "false");
    startBtn.classList.remove("on");
  }
  if (startBtn && startMenu) {
    startBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = startMenu.hidden;
      startMenu.hidden = !open;
      startBtn.setAttribute("aria-expanded", String(open));
      startBtn.classList.toggle("on", open);
      if (open) { var first = $("a, button", startMenu); if (first) first.focus(); }
    });
    startMenu.addEventListener("click", function (e) { if (e.target.closest("a, button")) closeStart(); });
    document.addEventListener("click", function (e) { if (!e.target.closest("#startmenu")) closeStart(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !startMenu.hidden) { closeStart(); startBtn.focus(); }
    });
  }

  // ---------- contact.exe ----------
  var contact = $("#contact");
  function openContact() {
    if (!contact) return false;
    if (typeof contact.showModal === "function") { if (!contact.open) contact.showModal(); }
    else contact.setAttribute("open", "");
    return true;
  }
  $$("[data-contact]").forEach(function (a) {
    a.addEventListener("click", function (e) { if (openContact()) e.preventDefault(); });
  });
  if (contact) {
    $$("[data-contact-close]", contact).forEach(function (b) {
      b.addEventListener("click", function () { contact.close ? contact.close() : contact.removeAttribute("open"); });
    });
    // click on the dimmed backdrop closes it
    contact.addEventListener("click", function (e) { if (e.target === contact) contact.close(); });
    var copy = $("[data-copy]", contact);
    if (copy) {
      copy.addEventListener("click", function () {
        var text = copy.getAttribute("data-copy"), label = copy.textContent;
        var done = function () { copy.textContent = "Copied!"; setTimeout(function () { copy.textContent = label; }, 1600); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
        else { var r = document.createRange(), f = $("#contact-email"); r.selectNodeContents(f); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      });
    }
    if (location.hash === "#contact") openContact();
  }

  // ---------- screensaver ----------
  var saver = $("#saver");
  $$("[data-saver=start]").forEach(function (b) {
    b.addEventListener("click", function () { if (saver) { saver.hidden = false; saver.focus(); } });
  });
  if (saver) {
    saver.addEventListener("click", function () { saver.hidden = true; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !saver.hidden) saver.hidden = true; });
  }

  // ---------- filters with #hash: projects/ folders and writing/ tabs ----------
  function hashFilter(btnSel, itemSel, itemAttr, onPick) {
    var btns = $$(btnSel);
    if (!btns.length) return null;
    var items = $$(itemSel);
    var valid = btns.map(function (b) { return b.getAttribute("data-filter"); });
    function pick(f, push) {
      if (valid.indexOf(f) < 0) f = "all";
      var n = 0;
      items.forEach(function (it) {
        var vals = (it.getAttribute(itemAttr) || "").split(" ");
        var show = f === "all" || vals.indexOf(f) >= 0;
        it.hidden = !show;
        if (show) n++;
      });
      btns.forEach(function (b) {
        var on = b.getAttribute("data-filter") === f;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", String(on));
      });
      if (push !== false) history.replaceState(null, "", f === "all" ? location.pathname + location.search : "#" + f);
      if (onPick) onPick(f, n);
      return f;
    }
    var current = "all";
    btns.forEach(function (b) {
      b.addEventListener("click", function () { current = pick(b.getAttribute("data-filter")); });
    });
    var fromHash = location.hash.slice(1);
    if (fromHash && valid.indexOf(fromHash) >= 0) current = pick(fromHash, false);
    window.addEventListener("hashchange", function () { current = pick(location.hash.slice(1) || "all", false); });
    return { pick: function (f) { current = pick(f); }, current: function () { return current; } };
  }

  // projects/
  var countEl = $("#count"), pathEls = $$("[data-path]"), emptyEl = $("#filter-empty");
  var folders = hashFilter(".fold[data-filter]", "[data-cat]", "data-cat", function (f, n) {
    if (countEl) countEl.textContent = n;
    pathEls.forEach(function (p) {
      p.textContent = f === "all" ? "" : (f === "shelved" ? "RECYCLED" : f.toUpperCase()) + "\\";
    });
    if (emptyEl) emptyEl.hidden = n !== 0 || !$$("[data-cat]").length;
  });
  // links back to the whole project folder reset the filter in place
  $$("[data-filter-home]").forEach(function (a) {
    a.addEventListener("click", function (e) { if (folders) { e.preventDefault(); folders.pick("all"); } });
  });
  // "Up": out of a folder first, then up to the home page
  $$("[data-up]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (folders && folders.current() !== "all") { e.preventDefault(); folders.pick("all"); }
    });
  });

  // writing/
  hashFilter(".tab[data-filter]", "[data-group]", "data-group");
})();
