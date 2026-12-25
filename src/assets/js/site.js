// sjtkang.net: small behaviours. No libraries.
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Clocks: visitor's local time in the taskbar, Seoul time in the top bar.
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

  // Pointer-follow glow on the desk.
  var desk = $(".desk");
  if (desk && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    desk.addEventListener("mousemove", function (e) {
      var r = desk.getBoundingClientRect();
      desk.style.setProperty("--mx", e.clientX - r.left + "px");
      desk.style.setProperty("--my", e.clientY - r.top + "px");
    });
  }

  // Draggable windows: drag a title bar, double-click it to snap back.
  var z = 20, drag = null, pos = new WeakMap();
  $$(".tbar").forEach(function (bar) {
    bar.title = bar.title || "Drag to move · double-click to snap back";
    bar.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.target.closest("button, a")) return;
      var win = bar.closest(".win");
      if (!win) return;
      var p = pos.get(win) || { x: 0, y: 0 };
      drag = { win: win, bar: bar, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y };
      win.style.zIndex = String(++z);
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

  // about_me.txt: minimise to the taskbar and restore.
  var about = $("#about-win"), aboutMin = $("#about-min"), aboutTask = $("#about-task");
  function setAbout(open) {
    if (!about) return;
    about.hidden = !open;
    if (aboutMin) aboutMin.hidden = open;
    if (aboutTask) { aboutTask.classList.toggle("on", open); aboutTask.setAttribute("aria-pressed", String(open)); }
  }
  $$("[data-about=hide]").forEach(function (b) { b.addEventListener("click", function () { setAbout(false); }); });
  $$("[data-about=show]").forEach(function (b) { b.addEventListener("click", function () { setAbout(true); }); });
  if (aboutTask) aboutTask.addEventListener("click", function () { setAbout(about.hidden); });

  // README.TXT dialog
  var readme = $("#readme");
  $$("[data-readme]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!readme) return;
      readme.hidden = !readme.hidden;
      $$("[data-readme=toggle]").forEach(function (t) { t.setAttribute("aria-expanded", String(!readme.hidden)); });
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

  // Screensaver: open from the icon; click or press Escape to wake.
  var saver = $("#saver");
  $$("[data-saver=start]").forEach(function (b) {
    b.addEventListener("click", function () { if (saver) { saver.hidden = false; saver.focus(); } });
  });
  if (saver) {
    saver.addEventListener("click", function () { saver.hidden = true; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !saver.hidden) saver.hidden = true; });
  }

  // projects/: folder filter (also reachable by address, e.g. /projects/#shelved)
  var folderBtns = $$("[data-filter]");
  if (folderBtns.length) {
    var cards = $$("[data-cat]"), countEl = $("#count"), pathEls = $$("[data-path]"), emptyEl = $("#filter-empty");
    var valid = folderBtns.map(function (b) { return b.getAttribute("data-filter"); });
    function pick(f, keepHash) {
      if (valid.indexOf(f) < 0) f = "all";
      var n = 0;
      cards.forEach(function (c) {
        var show = f === "all" || (c.getAttribute("data-cat") || "").split(" ").indexOf(f) >= 0;
        c.hidden = !show;
        if (show) n++;
      });
      folderBtns.forEach(function (b) {
        var on = b.getAttribute("data-filter") === f;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", String(on));
      });
      if (countEl) countEl.textContent = n;
      pathEls.forEach(function (p) { p.textContent = f === "all" ? "" : f === "shelved" ? "RECYCLED" : f.toUpperCase(); });
      if (emptyEl) emptyEl.hidden = n !== 0 || !cards.length;
      if (!keepHash) history.replaceState(null, "", f === "all" ? location.pathname + location.search : "#" + f);
    }
    folderBtns.forEach(function (b) { b.addEventListener("click", function () { pick(b.getAttribute("data-filter")); }); });
    $$("[data-filter-reset]").forEach(function (b) { b.addEventListener("click", function () { pick("all"); }); });
    if (location.hash.length > 1) pick(location.hash.slice(1), true);
    window.addEventListener("hashchange", function () { pick(location.hash.slice(1) || "all", true); });
  }

  // writing/: commonplace.exe dialog and the tab strip
  $$("[data-close]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = document.getElementById(b.getAttribute("data-close"));
      if (t) t.hidden = true;
    });
  });
  var tabs = $$(".tab");
  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      tabs.forEach(function (x) { x.classList.toggle("on", x === t); });
    });
  });
})();
