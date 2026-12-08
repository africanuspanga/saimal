/* SAIMAL Communications — site interactions (no dependencies) */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* page-load entrance */
  requestAnimationFrame(function () { doc.classList.add("is-loaded"); });

  /* mobile menu */
  var menu = document.querySelector(".menu");
  var openBtn = document.querySelector(".nav__menu");
  var closeBtn = document.querySelector(".menu__close");
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", open ? "false" : "true");
    if (openBtn) openBtn.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.style.overflow = open ? "hidden" : "";
    if (open && closeBtn) closeBtn.focus();
    else if (!open && openBtn) openBtn.focus();
  }
  if (openBtn) openBtn.addEventListener("click", function () { setMenu(true); });
  if (closeBtn) closeBtn.addEventListener("click", function () { setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu && menu.classList.contains("is-open")) setMenu(false);
  });
  if (menu) menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });

  /* hero: three slides that crossfade with a slow zoom */
  var hero = document.querySelector("[data-slider]");
  if (hero) {
    var slides = [].slice.call(hero.querySelectorAll(".slide"));
    var dots = [].slice.call(hero.querySelectorAll(".hero2__dot"));
    var pauseBtn = hero.querySelector(".hero2__pause");
    var DUR = 7000, cur = 0, paused = false, timer = null, prevTimer = null;
    hero.style.setProperty("--dur", DUR + "ms");
    var go = function (n) {
      if (n === cur) return;
      var old = slides[cur];
      slides.forEach(function (s) { s.classList.remove("is-prev"); });
      old.classList.remove("is-active");
      old.classList.add("is-prev");
      slides[n].classList.add("is-active");
      dots.forEach(function (d, i) {
        d.classList.toggle("is-active", i === n);
        if (i === n) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
      });
      cur = n;
      clearTimeout(prevTimer);
      prevTimer = setTimeout(function () { old.classList.remove("is-prev"); }, 1800);
      if (reduce) schedule();
    };
    var next = function () { go((cur + 1) % slides.length); };
    /* normal motion: advance when the progress bar fills, so pause/resume keeps its place */
    var schedule = function () { clearTimeout(timer); if (reduce && !paused) timer = setTimeout(next, 8000); };
    dots.forEach(function (d, i) {
      d.addEventListener("click", function () { go(i); });
      var bar = d.querySelector("i");
      if (bar) bar.addEventListener("animationend", function () { if (d.classList.contains("is-active") && !paused) next(); });
    });
    var setPaused = function (p) {
      paused = p;
      hero.classList.toggle("is-paused", p);
      if (pauseBtn) {
        pauseBtn.setAttribute("aria-pressed", p ? "true" : "false");
        pauseBtn.setAttribute("aria-label", p ? "Play slideshow" : "Pause slideshow");
      }
      if (reduce) { if (p) clearTimeout(timer); else schedule(); }
    };
    if (pauseBtn) pauseBtn.addEventListener("click", function () { setPaused(!paused); });
    document.addEventListener("visibilitychange", function () {
      if (pauseBtn && pauseBtn.getAttribute("aria-pressed") === "true") return;
      hero.classList.toggle("is-paused", document.hidden);
    });
    schedule();
  }

  /* partner logos: duplicate the row so the strip loops without a gap */
  if (!reduce) {
    document.querySelectorAll(".marquee__track").forEach(function (track) {
      [].slice.call(track.children).forEach(function (li) {
        var c = li.cloneNode(true);
        c.setAttribute("aria-hidden", "true");
        c.querySelectorAll("img").forEach(function (im) { im.alt = ""; });
        track.appendChild(c);
      });
      track.classList.add("is-running");
    });
  }

  /* scroll reveal */
  var revealEls = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* count-up numbers */
  function fmt(n, dec) { return n.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
  var counters = document.querySelectorAll("[data-count]");
  function runCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var dec = parseInt(el.getAttribute("data-dec") || "0", 10);
    var suffix = el.getAttribute("data-suffix") || "";
    if (reduce) { el.textContent = fmt(target, dec) + suffix; return; }
    var t0 = null, dur = 1600;
    function tick(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(target * e, dec) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runCount(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { cio.observe(el); });
  } else counters.forEach(runCount);

  /* map: dots light up outward from Dar es Salaam, hover + campaign focus */
  document.querySelectorAll(".tzmap").forEach(function (map) {
    var svg = map.querySelector("svg");
    if (!svg) return;
    var hq = svg.querySelector(".hq__dot");
    var hx = hq ? parseFloat(hq.getAttribute("cx")) : 880;
    var hy = hq ? parseFloat(hq.getAttribute("cy")) : 520;
    var maxD = 1;
    var lit = svg.querySelectorAll(".w circle");
    lit.forEach(function (c) {
      var dx = parseFloat(c.getAttribute("cx")) - hx, dy = parseFloat(c.getAttribute("cy")) - hy;
      var d = Math.sqrt(dx * dx + dy * dy); c._d = d; if (d > maxD) maxD = d;
    });
    lit.forEach(function (c) { c.style.setProperty("--d", (c._d / maxD * 1.6).toFixed(3) + "s"); });

    if (!reduce && "IntersectionObserver" in window) {
      map.classList.add("is-armed");
      var mio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { map.classList.add("is-lit"); mio.disconnect();
            setTimeout(function () { map.classList.remove("is-armed", "is-lit"); lit.forEach(function (c) { c.style.removeProperty("--d"); }); }, 2600);
          }
        });
      }, { threshold: 0.35 });
      mio.observe(map);
    }

    var tip = map.querySelector(".tzmap__tip");
    var names = { "Zanzibar South & Central": "Unguja, Zanzibar", "Zanzibar North": "Unguja, Zanzibar", "Zanzibar Urban/West": "Unguja, Zanzibar", "North Pemba": "Pemba, Zanzibar", "South Pemba": "Pemba, Zanzibar" };
    svg.querySelectorAll("g[data-r]").forEach(function (g) {
      g.addEventListener("mousemove", function (e) {
        if (!tip) return;
        var r = map.getBoundingClientRect();
        var n = g.getAttribute("data-r");
        tip.textContent = (names[n] || n) + (g.classList.contains("w") ? " · worked here" : "");
        tip.style.left = (e.clientX - r.left) + "px";
        tip.style.top = (e.clientY - r.top) + "px";
        tip.classList.add("is-on");
      });
      g.addEventListener("mouseleave", function () { if (tip) tip.classList.remove("is-on"); });
    });

    var scope = map.closest("[data-map-scope]") || document;
    scope.querySelectorAll("[data-regions]").forEach(function (btn) {
      var regs = btn.getAttribute("data-regions").split("|");
      function on() {
        map.classList.add("has-focus");
        svg.querySelectorAll("g[data-r]").forEach(function (g) { g.classList.toggle("is-focus", regs.indexOf(g.getAttribute("data-r")) > -1); });
        btn.classList.add("is-active");
      }
      function off() {
        map.classList.remove("has-focus");
        svg.querySelectorAll("g.is-focus").forEach(function (g) { g.classList.remove("is-focus"); });
        btn.classList.remove("is-active");
      }
      btn.addEventListener("mouseenter", on); btn.addEventListener("focus", on);
      btn.addEventListener("mouseleave", off); btn.addEventListener("blur", off);
      btn.addEventListener("click", function () { map.classList.contains("has-focus") && btn.classList.contains("is-active") ? off() : on(); });
    });
  });

  /* pillar list: image follows cursor */
  var peek = document.querySelector(".peek");
  if (peek && window.matchMedia("(hover: hover)").matches && !reduce) {
    var pImg = peek.querySelector("img");
    var px = 0, py = 0, cx = 0, cy = 0, raf = null;
    function loop() { cx += (px - cx) * 0.18; cy += (py - cy) * 0.18; peek.style.left = cx + "px"; peek.style.top = cy + "px"; raf = requestAnimationFrame(loop); }
    document.querySelectorAll(".pillar[data-img]").forEach(function (row) {
      row.addEventListener("mouseenter", function (e) {
        pImg.src = row.getAttribute("data-img"); pImg.alt = "";
        cx = px = e.clientX + 170; cy = py = e.clientY;
        peek.classList.add("is-on"); if (!raf) loop();
      });
      row.addEventListener("mousemove", function (e) { px = e.clientX + 170; py = e.clientY; });
      row.addEventListener("mouseleave", function () { peek.classList.remove("is-on"); cancelAnimationFrame(raf); raf = null; });
    });
  }

  /* services sub-navigation: highlight current section */
  var subLinks = document.querySelectorAll(".subnav a[href^='#']");
  if (subLinks.length && "IntersectionObserver" in window) {
    var map2 = {};
    subLinks.forEach(function (a) { map2[a.getAttribute("href").slice(1)] = a; });
    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          subLinks.forEach(function (a) { a.classList.remove("is-active"); });
          var a = map2[en.target.id];
          if (a) { a.classList.add("is-active"); a.scrollIntoView({ block: "nearest", inline: "center", behavior: reduce ? "auto" : "smooth" }); }
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    Object.keys(map2).forEach(function (id) { var s = document.getElementById(id); if (s) sio.observe(s); });
  }

  /* contact form: posts to /api/contact, which emails info@saimal.co.tz */
  var form = document.querySelector("#enquiry");
  if (form) {
    var status = form.querySelector(".form-status");
    var btn = form.querySelector('button[type="submit"]');
    var say = function (msg, kind) { if (status) { status.textContent = msg; status.setAttribute("data-state", kind || ""); } };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var d = new FormData(form);
      var data = { name: d.get("name"), organisation: d.get("organisation"), email: d.get("email"), phone: d.get("phone"),
        service: d.getAll("service").join(", "), message: d.get("message"), website: d.get("website") };
      btn.disabled = true;
      say("Sending your message...", "busy");
      fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
        .then(function (res) { return res.json().catch(function () { return {}; }).then(function (out) { if (!res.ok || !out.ok) throw new Error(out.error || "send failed"); }); })
        .then(function () { form.reset(); say("Thank you. Your message has reached our team and we will get back to you shortly.", "ok"); })
        .catch(function () { say("Sorry, your message could not be sent. Please email info@saimal.co.tz or call +255 785 670 976.", "error"); })
        .then(function () { btn.disabled = false; });
    });
  }

  /* footer year */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
