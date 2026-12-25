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
      if (e.target.closest("button, a, .tbtn")) return;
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

  // Title-bar buttons press in like real ones (only README's × actually does something).
  $$(".tbtn").forEach(function (b) {
    var up = function () { b.classList.remove("pressed"); };
    b.addEventListener("pointerdown", function () { b.classList.add("pressed"); });
    b.addEventListener("pointerup", up);
    b.addEventListener("pointerleave", up);
    b.addEventListener("pointercancel", up);
  });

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

  // projects/: folder filter (also reachable by address, e.g. /projects/#robotics)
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
      pathEls.forEach(function (p) { p.textContent = f === "all" ? "" : f.toUpperCase(); });
      if (emptyEl) emptyEl.hidden = n !== 0 || !cards.length;
      if (!keepHash) history.replaceState(null, "", f === "all" ? location.pathname + location.search : "#" + f);
    }
    folderBtns.forEach(function (b) { b.addEventListener("click", function () { pick(b.getAttribute("data-filter")); }); });
    $$("[data-filter-reset]").forEach(function (b) { b.addEventListener("click", function () { pick("all"); }); });
    if (location.hash.length > 1) pick(location.hash.slice(1), true);
    window.addEventListener("hashchange", function () { pick(location.hash.slice(1) || "all", true); });
  }

  // library/: shelf / details views, year folders (linkable as #2026), and Properties next to the book
  var host = $(".shelfhost");
  if (host) {
    var props = $("#props"), libBtns = $$("[data-lib-filter]"), viewBtns = $$("[data-view]");
    var current = "all", lastOpener = null;
    function libPick(f, keepHash) {
      var valid = libBtns.map(function (b) { return b.getAttribute("data-lib-filter"); });
      if (valid.indexOf(f) < 0) f = "all";
      current = f;
      var spines = $$(".spine[data-cat]"), rows = $$("tr[data-cat]"), n = 0;
      spines.forEach(function (b) { var show = f === "all" || b.getAttribute("data-cat") === f; b.hidden = !show; if (show) n++; });
      rows.forEach(function (r) { r.hidden = !(f === "all" || r.getAttribute("data-cat") === f); });
      $$(".shelfrow[data-group]").forEach(function (g) { g.hidden = !(f === "all" || g.getAttribute("data-group") === f); });
      libBtns.forEach(function (b) { var on = b.getAttribute("data-lib-filter") === f; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
      $$("[data-lib-path]").forEach(function (p) { p.textContent = f === "all" ? "" : f.toUpperCase() + "\\"; });
      var countEl = $("#lib-count"); if (countEl) countEl.textContent = n;
      var empty = $("#lib-empty"); if (empty) empty.hidden = n !== 0 || !spines.length;
      if (!keepHash) history.replaceState(null, "", f === "all" ? location.pathname + location.search : "#" + f);
      closeProps();
    }
    libBtns.forEach(function (b) { b.addEventListener("click", function () { libPick(b.getAttribute("data-lib-filter")); }); });
    if (location.hash.length > 1) libPick(location.hash.slice(1), true);
    window.addEventListener("hashchange", function () { libPick(location.hash.slice(1) || "all", true); });

    viewBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-view");
        $$("[data-pane]").forEach(function (p) { p.hidden = p.getAttribute("data-pane") !== v; });
        viewBtns.forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
        closeProps();
      });
    });

    function propTab(name) {
      $$("[data-ptab]", props).forEach(function (t) { var on = t.getAttribute("data-ptab") === name; t.classList.toggle("on", on); t.setAttribute("aria-selected", String(on)); });
      $$("[data-ppane]", props).forEach(function (p) { p.hidden = p.getAttribute("data-ppane") !== name; });
    }
    function closeProps() {
      if (!props || props.hidden) return;
      props.hidden = true;
      $$(".spine.sel").forEach(function (s) { s.classList.remove("sel"); });
      if (lastOpener && document.contains(lastOpener) && !lastOpener.hidden) lastOpener.focus();
    }
    function openProps(el, tab) {
      var info;
      try { info = JSON.parse(el.getAttribute("data-book")); } catch (_) { return; }
      $$("[data-p]", props).forEach(function (f) { f.textContent = info[f.getAttribute("data-p")] || ""; });
      // the review is your own text from the admin, already turned into HTML at build time
      var review = $('[data-p-html="review"]', props); if (review) { if (info.review) review.innerHTML = info.review; else review.textContent = "No review yet."; }
      var quote = $('[data-p="quote"]', props); if (quote) { quote.hidden = !info.quote; quote.textContent = info.quote ? "“" + info.quote + "”" : ""; }
      var sw = $("[data-p-color]", props), cv = $("[data-p-cover]", props);
      if (cv) { cv.hidden = !info.cover; if (info.cover) { cv.src = info.cover; cv.alt = "Cover of " + info.title; } }
      if (sw) { sw.hidden = !!info.cover; sw.style.background = info.color; }
      $$(".spine.sel").forEach(function (s) { s.classList.remove("sel"); });
      if (el.classList.contains("spine")) el.classList.add("sel");
      propTab(tab || "general");
      props.hidden = false;
      // place it beside the book: to the right if it fits, otherwise to the left
      var r = el.getBoundingClientRect(), h = host.getBoundingClientRect(), W = props.offsetWidth;
      var x = r.right - h.left + 14;
      if (x + W > host.clientWidth - 8) x = r.left - h.left - W - 14;
      x = Math.max(8, Math.min(x, host.clientWidth - W - 8));
      var y = Math.max(8, r.top - h.top - 12);
      props.style.left = x + "px";
      props.style.top = y + "px";
      lastOpener = el;
      var first = $("[data-ptab].on", props); if (first) first.focus({ preventScroll: true });
    }
    $$("[data-book]").forEach(function (el) {
      el.addEventListener("click", function (e) { e.stopPropagation(); openProps(el, el.getAttribute("data-tab")); });
    });
    if (props) {
      $$("[data-ptab]", props).forEach(function (t) { t.addEventListener("click", function () { propTab(t.getAttribute("data-ptab")); }); });
      $$("[data-props-close]", props).forEach(function (b) { b.addEventListener("click", closeProps); });
      props.addEventListener("click", function (e) { e.stopPropagation(); });
      document.addEventListener("click", function () { closeProps(); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeProps(); });
    }
  }

  // writing/: the tab strip
  var tabs = $$(".tab");
  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      tabs.forEach(function (x) { x.classList.toggle("on", x === t); });
    });
  });
})();
