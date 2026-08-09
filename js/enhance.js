/* =====================================================================
   enhance.js — low-friction UX layer on top of the existing app.
   Loaded LAST so it can safely augment (never replace) prior functions.
   Adds: resume last position, real share/copy, working speed control,
   live play/pause state, adjustable reading size. Nothing here removes
   existing behavior.
   ===================================================================== */
(function () {
  "use strict";

  var LS_READ = "bible.lastRead";
  var LS_SIZE = "bible.verseSize";
  var LS_LAYOUT = "bible.verseLayout";

  // Capture the position saved from a PREVIOUS visit before this session
  // starts overwriting it, so the "Continue reading" banner is accurate.
  var savedAtLoad = readState();

  var lastChapter = null; // 0-indexed (as passed to updateURI)
  var lastVerse = 1;      // 1-indexed

  /* ---------- Storage helpers ------------------------------------- */
  function readState() {
    try {
      var raw = localStorage.getItem(LS_READ);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function persist() {
    try {
      var $ver = $("bibles a.active");
      var state = {
        src: $ver.data("src"),
        version: $.trim($ver.text()),
        book: $("#books").val(),
        chapter: lastChapter,
        verse: lastVerse,
        highlighted: JSON.parse(getArrHighlighted() || "[]"),
        at: Date.now()
      };
      if (!state.book || state.book === "blank" || state.book === "Choose book") return;
      localStorage.setItem(LS_READ, JSON.stringify(state));
    } catch (e) { /* storage may be unavailable */ }
  }

  /* ---------- Wrap updateURI to also persist locally -------------- */
  var _updateURI = window.updateURI;
  window.updateURI = function (chapter, verse) {
    if (typeof _updateURI === "function") _updateURI(chapter, verse);
    lastChapter = chapter;
    lastVerse = verse;
    persist();
    refreshHighlightNav();
  };

  /* ---------- Multi-highlight navigator --------------------------- */
  var PREVIEW_LEN = 72;
  var LS_HL_POS = "bible.highlightNavPos";
  var hlDrag = null;

  function truncatePreview(text) {
    var t = (text || "").replace(/\s+/g, " ").trim();
    if (t.length <= PREVIEW_LEN) return t;
    return t.slice(0, PREVIEW_LEN).replace(/\s+\S*$/, "").replace(/[.,;:!?—–-]+$/, "") + "...";
  }

  function getHighlightedVerses() {
    return $("verses a.highlighted").map(function () {
      var $a = $(this);
      var ref = parseInt($a.attr("data-ref"), 10) || ($a.index() + 1);
      return {
        ref: ref,
        text: $a.text(),
        el: this
      };
    }).get().sort(function (a, b) { return a.ref - b.ref; });
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function applyHighlightNavPos(pos) {
    var $nav = $("#highlight-nav");
    if (!$nav.length || !pos) return;
    var w = $nav.outerWidth() || 0;
    var h = $nav.outerHeight() || 0;
    var left = clamp(pos.left, 8, Math.max(8, window.innerWidth - w - 8));
    var top = clamp(pos.top, 8, Math.max(8, window.innerHeight - h - 8));
    $nav.addClass("hl-nav-moved").css({
      left: left + "px",
      top: top + "px",
      right: "auto",
      bottom: "auto"
    });
  }

  function saveHighlightNavPos($nav) {
    try {
      var rect = $nav[0].getBoundingClientRect();
      localStorage.setItem(LS_HL_POS, JSON.stringify({ left: rect.left, top: rect.top }));
    } catch (e) { /* ignore */ }
  }

  function restoreHighlightNavPos() {
    try {
      var raw = localStorage.getItem(LS_HL_POS);
      if (!raw) return;
      applyHighlightNavPos(JSON.parse(raw));
    } catch (e) { /* ignore */ }
  }

  function refreshHighlightNav() {
    var items = getHighlightedVerses();
    var $nav = $("#highlight-nav");
    var $list = $("#hl-nav-list");
    if (!$nav.length) return;

    // Show only when there are multiple highlights (can be non-consecutive)
    if (items.length < 2) {
      $nav.addClass("hidden");
      $list.empty();
      return;
    }

    var chapLabel = $("chapters .active").text() || "";
    var book = $("#books").val() || "";
    $("#hl-nav-count").text("(" + items.length + ")");

    var html = items.map(function (item) {
      var label = (book ? book + " " : "") + (chapLabel ? chapLabel + ":" : "") + item.ref;
      var preview = truncatePreview(item.text);
      return (
        '<button type="button" class="hl-nav-item" data-ref="' + item.ref + '" title="' + label + '">' +
          '<span class="hl-nav-ref">' + label + "</span>" +
          '<span class="hl-nav-preview">' + $("<div>").text(preview).html() + "</span>" +
        "</button>"
      );
    }).join("");

    $list.html(html);
    $nav.removeClass("hidden");
    restoreHighlightNavPos();
  }
  window.refreshHighlightNav = refreshHighlightNav;

  $(document).on("click", "#hl-nav-list .hl-nav-item", function () {
    var ref = parseInt($(this).attr("data-ref"), 10);
    var $verse = $("verses a[data-ref='" + ref + "']");
    if (!$verse.length) return;
    if (typeof scrollToElement === "function") scrollToElement($verse);
    else {
      $("html,body").animate({ scrollTop: $verse.offset().top - 50 }, 300);
    }
    // Brief pulse so the target is obvious among non-consecutive marks
    $verse.addClass("hl-flash");
    setTimeout(function () { $verse.removeClass("hl-flash"); }, 900);
  });

  $(document).on("click", "#hl-nav-clear", function (e) {
    e.preventDefault();
    e.stopPropagation();
    $("verses a.highlighted").removeClass("highlighted");
    if (typeof updateURI === "function" && lastChapter !== null) {
      updateURI(lastChapter, lastVerse || 1);
    } else {
      refreshHighlightNav();
    }
  });

  // Don't start a drag when pressing Clear all
  $(document).on("mousedown touchstart", "#hl-nav-clear", function (e) {
    e.stopPropagation();
  });

  // Keep nav in sync if highlights change outside updateURI (e.g. resume restore)
  $(document).on("click", "verses a[data-ref]", function () {
    setTimeout(refreshHighlightNav, 0);
  });

  /* ---------- Draggable highlight navigator ----------------------- */
  $(document).on("mousedown touchstart", "#highlight-nav .hl-nav-head", function (e) {
    if (e.type === "mousedown" && e.which !== 1) return;
    var $nav = $("#highlight-nav");
    var pt = e.type.indexOf("touch") === 0 ? e.originalEvent.touches[0] : e;
    var rect = $nav[0].getBoundingClientRect();
    hlDrag = {
      startX: pt.clientX,
      startY: pt.clientY,
      origLeft: rect.left,
      origTop: rect.top,
      moved: false
    };
    $nav.addClass("hl-nav-dragging");
    e.preventDefault();
  });

  $(document).on("mousemove touchmove", function (e) {
    if (!hlDrag) return;
    var pt = e.type.indexOf("touch") === 0 ? e.originalEvent.touches[0] : e;
    if (!pt) return;
    var dx = pt.clientX - hlDrag.startX;
    var dy = pt.clientY - hlDrag.startY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) hlDrag.moved = true;
    applyHighlightNavPos({
      left: hlDrag.origLeft + dx,
      top: hlDrag.origTop + dy
    });
    e.preventDefault();
  });

  $(document).on("mouseup touchend touchcancel", function () {
    if (!hlDrag) return;
    var $nav = $("#highlight-nav");
    $nav.removeClass("hl-nav-dragging");
    if (hlDrag.moved) saveHighlightNavPos($nav);
    hlDrag = null;
  });

  $(window).on("resize", function () {
    var $nav = $("#highlight-nav");
    if (!$nav.length || $nav.hasClass("hidden") || !$nav.hasClass("hl-nav-moved")) return;
    var rect = $nav[0].getBoundingClientRect();
    applyHighlightNavPos({ left: rect.left, top: rect.top });
    saveHighlightNavPos($nav);
  });

  /* ---------- Real share / save ---------------------------------- */
  window.bookmarkOrShare = function () {
    persist();
    var url = window.location.href;
    var title = document.title || "Bible";
    if (navigator.share) {
      navigator.share({ title: title, text: title, url: url }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(
        function () { showToast("Link copied \u2014 your place is saved too"); },
        function () { fallbackCopy(url); }
      );
      return;
    }
    fallbackCopy(url);
  };

  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast("Link copied \u2014 your place is saved too");
    } catch (e) {
      showToast("Copy this link from your address bar");
    }
  }

  window.showToast = function (msg) {
    var $t = $("#toast");
    if (!$t.length) return;
    $t.text(msg).addClass("show");
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(function () { $t.removeClass("show"); }, 2400);
  };

  /* ---------- Speed control (fixes the "all 1.3" bug) ------------- */
  window.toggleSpeedModes = function () {
    $("#speed-modes").toggleClass("open");
  };

  window.setSpeed = function (el) {
    var $el = $(el);
    $("#speed-modes span[data-rate]").removeClass("active");
    $el.addClass("active");
    var rate = parseFloat($el.attr("data-rate")) || 1;
    $().articulate("rate", rate);
    if (window.speechSynthesis && window.speechSynthesis.speaking) {
      $("verses").articulate("stop");
      $("verses").articulate("speak");
    }
  };

  /* ---------- Adjustable reading size ---------------------------- */
  var MIN = 0.95, MAX = 1.9;
  window.adjustVerseSize = function (dir) {
    var cur = parseFloat(localStorage.getItem(LS_SIZE)) || 1.22;
    cur = Math.min(MAX, Math.max(MIN, cur + dir * 0.09));
    applyVerseSize(cur);
    try { localStorage.setItem(LS_SIZE, String(cur)); } catch (e) {}
  };
  function applyVerseSize(v) {
    document.documentElement.style.setProperty("--verse-size", v + "rem");
  }

  /* ---------- Paragraph vs easy-read (one verse per line) -------- */
  function isEasyRead() {
    try { return localStorage.getItem(LS_LAYOUT) === "easy"; } catch (e) { return false; }
  }
  function applyVerseLayout(easy) {
    document.body.classList.toggle("verse-easy-read", !!easy);
    var $btn = $("#text-layout-toggle");
    if ($btn.length) {
      $btn.attr("aria-pressed", easy ? "true" : "false")
          .toggleClass("is-on", !!easy)
          .text(easy ? "Paragraph" : "Easy read");
    }
  }
  window.toggleVerseLayout = function () {
    var next = !isEasyRead();
    try { localStorage.setItem(LS_LAYOUT, next ? "easy" : "paragraph"); } catch (e) {}
    applyVerseLayout(next);
  };

  /* ---------- Resume last position ------------------------------- */
  function bannerRefText(s) {
    var chap = (typeof s.chapter === "number" ? s.chapter : parseInt(s.chapter, 10) || 0) + 1;
    return s.book + " " + chap + ":" + (s.verse || 1) + "  \u00b7  " + (s.version || "");
  }

  function restoreReading(s) {
    var $target = $("bibles a").filter(function () { return $(this).data("src") === s.src; });
    if ($target.length && !$target.hasClass("active")) {
      $target.trigger("click"); // re-loads that version's books
    }
    var tries = 0;
    var loop = setInterval(function () {
      tries++;
      if (($("#books option").length > 1 && window.bible && window.bible.books) || tries > 60) {
        clearInterval(loop);
        if (typeof doUserInteractions === "function") {
          doUserInteractions(s.book, s.chapter, s.verse);
        }
        if (s.highlighted && s.highlighted.length) {
          var t2 = 0;
          var hl = setInterval(function () {
            t2++;
            if ($("verses a").length > 0 || t2 > 40) {
              clearInterval(hl);
              s.highlighted.forEach(function (n) {
                var $v = $("verses a[data-ref='" + n + "']");
                if (!$v.length) $v = $("verses a").eq(n - 1);
                $v.addClass("highlighted");
              });
              refreshHighlightNav();
            }
          }, 120);
        }
      }
    }, 120);
  }

  /* ---------- Live play/pause state on the audio bar ------------- */
  function syncPlayState() {
    var sp = window.speechSynthesis;
    var playing = !!(sp && sp.speaking && !sp.paused);
    var $btn = $("#play-btn");
    if (!$btn.length) return;
    if (playing) {
      $btn.removeClass("fa-play").addClass("fa-pause active");
      var ref = $("#books").val();
      var chap = $("chapters .active").text();
      $("#now-playing").html("<b>Playing</b> " + (ref || "") + (chap ? " " + chap : ""));
    } else {
      $btn.removeClass("fa-pause active").addClass("fa-play");
      if (!$("#now-playing").data("idle")) {
        $("#now-playing").text("Listen to this chapter").data("idle", true);
      }
    }
    if (playing) $("#now-playing").data("idle", false);
  }

  /* ---------- Boot ---------------------------------------------- */
  $(function () {
    // Reading size
    var savedSize = parseFloat(localStorage.getItem(LS_SIZE));
    if (savedSize) applyVerseSize(savedSize);

    // Reading layout (paragraph vs easy-read lines)
    applyVerseLayout(isEasyRead());

    // Make the visually-active "Normal" speed actually apply.
    $().articulate("rate", 1.0);

    // Continue-reading banner (skip when opening a shared ?view= link)
    var hasSharedView = window.location.search.indexOf("view=") > -1;
    if (savedAtLoad && savedAtLoad.book && !hasSharedView) {
      $("#resume-ref").text(bannerRefText(savedAtLoad));
      $("#resume-banner").removeClass("hidden");
      $("#resume-go").on("click", function () {
        $("#resume-banner").addClass("hidden");
        restoreReading(savedAtLoad);
        $("html,body").animate({ scrollTop: 0 }, 200);
      });
      $("#resume-dismiss").on("click", function () {
        $("#resume-banner").addClass("hidden");
      });
    }

    setInterval(syncPlayState, 300);

    // Collapsed credits at the bottom of the page
    $("#credits-toggle").on("click", function () {
      var $btn = $(this);
      var $panel = $("#credits-panel");
      var open = $btn.attr("aria-expanded") === "true";
      $btn.attr("aria-expanded", open ? "false" : "true");
      if (open) $panel.attr("hidden", true);
      else $panel.removeAttr("hidden");
    });
  });
})();
