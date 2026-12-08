/* بندق — سكربت الموقع: القائمة، الأصوات، الأسئلة، وتقدّم الطفل */
(function () {
  "use strict";

  /* ---------- قائمة الموبايل + ظل الهيدر ---------- */
  var header = document.querySelector(".site-header");
  var burger = document.getElementById("burger");
  var nav = document.getElementById("nav");

  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }
  window.addEventListener("scroll", function () {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 8);
  }, { passive: true });

  /* ---------- تشغيل الأصوات ---------- */
  var current = null;

  function play(src, btn) {
    if (!src) return;
    if (current) {
      try { current.pause(); current.currentTime = 0; } catch (e) {}
      document.querySelectorAll(".say.playing, .listen.playing").forEach(function (b) {
        b.classList.remove("playing");
      });
    }
    var a = new Audio(src);
    current = a;
    if (btn) btn.classList.add("playing");
    a.addEventListener("ended", function () {
      if (btn) btn.classList.remove("playing");
      if (current === a) current = null;
    });
    a.addEventListener("error", function () {
      if (btn) btn.classList.remove("playing");
    });
    var p = a.play();
    if (p && p.catch) p.catch(function () { if (btn) btn.classList.remove("playing"); });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-audio], [data-play]");
    if (!b) return;
    e.preventDefault();
    play(b.getAttribute("data-audio") || b.getAttribute("data-play"), b);
  });

  /* ---------- تقدّم الطفل (محفوظ في المتصفح) ---------- */
  var KEY = "bondoq:opened";

  function readOpened() {
    try {
      var raw = localStorage.getItem(KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveOpened(arr) {
    try { localStorage.setItem(KEY, JSON.stringify(arr)); } catch (e) {}
  }

  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
  }

  var slug = document.body.getAttribute("data-letter");
  var opened = readOpened();

  if (slug) {
    if (opened.indexOf(slug) === -1) {
      opened.push(slug);
      saveOpened(opened);
    }
    var seen = document.querySelector("[data-seen]");
    if (seen) seen.hidden = false;
  }

  /* ---------- شريط التقدّم في الرئيسية ---------- */
  var cards = document.querySelectorAll("[data-card]");
  if (cards.length) {
    var total = cards.length;
    var done = 0;
    cards.forEach(function (c) {
      if (opened.indexOf(c.getAttribute("data-card")) > -1) {
        c.classList.add("done");
        done++;
      }
    });
    var box = document.querySelector("[data-progress]");
    if (box) {
      box.hidden = false;
      var label = box.querySelector("[data-progress-label]");
      var bar = box.querySelector("[data-progress-bar]");
      var count = box.querySelector("[data-progress-count]");
      if (count) count.textContent = arNum(done) + " من " + arNum(total);
      if (bar) bar.style.width = (total ? Math.round((done / total) * 100) : 0) + "%";
      if (label) {
        label.textContent = done === 0
          ? "لسه ما بدأتش — افتح أي درس وابدأ من الألف"
          : done >= total
            ? "خلّصت كل الحروف اللي نزلت! ★"
            : "كمّل، فاضل " + arNum(total - done) + " حروف";
      }
    }
  }

  /* ---------- الأسئلة ---------- */
  var quiz = document.querySelector("[data-quiz]");
  if (!quiz) return;

  var qs = quiz.querySelectorAll(".q");
  var scoreEl = quiz.querySelector("[data-score]");
  var doneEl = quiz.querySelector("[data-done]");
  var solved = 0;
  var TOTAL_Q = qs.length;

  function setScore() {
    if (scoreEl) scoreEl.textContent = arNum(solved) + " من " + arNum(TOTAL_Q);
  }
  setScore();

  var praise = ["برافو! ★", "إجابة صح ✓", "تمام أوي! ★", "شاطر! ✓"];
  var gentle = ["قريب… جرّب تاني", "مش هي بالظبط، بصّ كويس وجرّب", "خد وقتك وجرّب تاني"];

  qs.forEach(function (q) {
    var opts = q.querySelectorAll(".opt");
    var fb = q.querySelector(".fb");
    var wrongs = 0;
    var isSolved = false;

    opts.forEach(function (opt) {
      opt.addEventListener("click", function () {
        if (isSolved) return;
        var ok = opt.getAttribute("data-ok") === "1";

        if (ok) {
          isSolved = true;
          opt.classList.add("ok");
          opts.forEach(function (o) { o.disabled = true; });
          if (fb) {
            fb.textContent = praise[Math.floor(Math.random() * praise.length)];
            fb.classList.add("ok");
          }
          solved++;
          setScore();
          if (solved === TOTAL_Q && doneEl) {
            doneEl.hidden = false;
            /* نحفظ إن الطفل خلّص أسئلة الدرس (للنجوم والشهادة) */
            try {
              var slug = document.body.getAttribute("data-letter");
              if (slug) {
                var qa = JSON.parse(localStorage.getItem("bondoq:quiz") || "[]");
                if (!Array.isArray(qa)) qa = [];
                if (qa.indexOf(slug) === -1) { qa.push(slug); localStorage.setItem("bondoq:quiz", JSON.stringify(qa)); }
              }
            } catch (e) {}
          }
        } else {
          wrongs++;
          opt.classList.add("no");
          setTimeout(function () { opt.classList.remove("no"); }, 420);
          if (fb) {
            fb.classList.remove("ok");
            fb.textContent = gentle[Math.min(wrongs - 1, gentle.length - 1)];
          }
          if (wrongs >= 2) {
            /* بعد محاولتين، نوريله الإجابة الصح من غير ما نوبّخه */
            opts.forEach(function (o) {
              if (o.getAttribute("data-ok") === "1") o.classList.add("ok");
            });
            if (fb) {
              fb.classList.remove("ok");
              fb.textContent = "الإجابة الصح هي اللي لونها أخضر — دوس عليها ونكمّل ✓";
            }
          }
        }
      });
    });
  });
})();

/* زر واتساب العائم: بيختفي وهو فوق كارت الفيديو في صفحة الدرس */
(function () {
  var fab = document.querySelector(".wa-fab");
  var hero = document.querySelector(".video-card") || document.querySelector(".lesson-hero");
  if (!fab || !hero || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      fab.classList.toggle("is-hidden", e.isIntersecting);
    });
  }, { threshold: 0.12 }).observe(hero);
})();
