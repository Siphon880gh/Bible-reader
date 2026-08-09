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
  var LS_HL_OPEN = "bible.highlightNavOpen";
  var hlDrag = null;
  var hlNavExpanded = false;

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

  function syncHighlightsToolIcon(count) {
    var $btn = $("#tool-highlights");
    var $count = $("#tool-highlights-count");
    if (!$btn.length) return;
    if (count < 1) {
      $btn.addClass("hidden").attr("hidden", true).removeClass("is-open");
      $count.attr("hidden", true).text("");
      return;
    }
    $btn.removeClass("hidden").removeAttr("hidden");
    if (count > 1) {
      $count.text(String(count)).removeAttr("hidden");
    } else {
      $count.attr("hidden", true).text("");
    }
  }

  function setHighlightNavExpanded(open) {
    hlNavExpanded = !!open;
    var items = getHighlightedVerses();
    var $nav = $("#highlight-nav");
    var $list = $("#hl-nav-list");
    if (!$nav.length) return;

    syncHighlightsToolIcon(items.length);

    if (items.length < 1) {
      $nav.addClass("hidden");
      $list.empty();
      try { localStorage.setItem(LS_HL_OPEN, "0"); } catch (e) {}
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

    if (hlNavExpanded) {
      $nav.removeClass("hidden");
      restoreHighlightNavPos();
      try { localStorage.setItem(LS_HL_OPEN, "1"); } catch (e) {}
    } else {
      $nav.addClass("hidden");
      try { localStorage.setItem(LS_HL_OPEN, "0"); } catch (e) {}
    }
  }

  function refreshHighlightNav() {
    var open = hlNavExpanded;
    try {
      if (localStorage.getItem(LS_HL_OPEN) === "1") open = true;
    } catch (e) {}
    // Keep collapsed unless user had it open; always refresh list/count
    setHighlightNavExpanded(open);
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
    persistCurrentChapterHighlights();
    if (typeof updateURI === "function" && lastChapter !== null) {
      updateURI(lastChapter, lastVerse || 1);
    } else {
      refreshHighlightNav();
    }
  });

  // Don't start a drag when pressing Clear all / Share
  $(document).on("mousedown touchstart", "#hl-nav-clear, #hl-nav-share", function (e) {
    e.stopPropagation();
  });

  $(document).on("click", "#hl-nav-share", function (e) {
    e.preventDefault();
    e.stopPropagation();
    if (typeof bookmarkOrShare === "function") bookmarkOrShare();
  });

  // Keep nav in sync if highlights change outside updateURI (e.g. resume restore)
  $(document).on("click", "verses a[data-ref]", function () {
    setTimeout(function () {
      persistCurrentChapterHighlights();
      refreshHighlightNav();
    }, 0);
  });

  /* ---------- Draggable highlight navigator ----------------------- */
  $(document).on("mousedown touchstart", "#highlight-nav .hl-nav-head", function (e) {
    if (e.type === "mousedown" && e.which !== 1) return;
    if ($(e.target).closest("#hl-nav-collapse").length) return;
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

  /* ---------- Passage notes (localStorage) ------------------------ */
  var LS_NOTES = "bible.passageNotes";
  var LS_NOTES_POS = "bible.notesNavPos";
  var LS_NOTES_OPEN = "bible.notesNavOpen";
  var LS_HL_MARKS = "bible.passageHighlights";
  var NOTE_TITLE_LEN = 48;
  var notesDrag = null;
  var noteEditTarget = null; // { book, chapter, verse }
  var notesNavExpanded = false;

  function noteKey(book, chapter, verse) {
    return String(book) + "|" + String(chapter) + "|" + String(verse);
  }

  function hlChapterKey(book, chapter) {
    return String(book) + "|" + String(chapter);
  }

  function loadHighlightsMap() {
    try {
      var raw = localStorage.getItem(LS_HL_MARKS);
      var data = raw ? JSON.parse(raw) : {};
      return data && typeof data === "object" ? data : {};
    } catch (e) { return {}; }
  }

  function saveHighlightsMap(map) {
    try {
      localStorage.setItem(LS_HL_MARKS, JSON.stringify(map || {}));
    } catch (e) { /* storage may be unavailable */ }
  }

  function persistCurrentChapterHighlights() {
    var book = $("#books").val();
    var chapter = parseInt($("chapters .active").text(), 10) || 0;
    if (!book || book === "blank" || book === "Choose book" || !chapter) return;
    var refs = getHighlightedVerses().map(function (item) { return item.ref; });
    var map = loadHighlightsMap();
    var key = hlChapterKey(book, chapter);
    if (refs.length) map[key] = refs;
    else delete map[key];
    saveHighlightsMap(map);
    refreshChapterBadges();
  }

  function restoreChapterHighlights() {
    var book = $("#books").val();
    var chapter = parseInt($("chapters .active").text(), 10) || 0;
    if (!book || !chapter) return;
    var map = loadHighlightsMap();
    var refs = map[hlChapterKey(book, chapter)] || [];
    if (!refs.length) return;
    refs.forEach(function (n) {
      var $v = $("verses a[data-ref='" + n + "']");
      if ($v.length) $v.addClass("highlighted");
    });
  }

  function loadNotesMap() {
    try {
      var raw = localStorage.getItem(LS_NOTES);
      var data = raw ? JSON.parse(raw) : {};
      return data && typeof data === "object" ? data : {};
    } catch (e) { return {}; }
  }

  function saveNotesMap(map) {
    try {
      localStorage.setItem(LS_NOTES, JSON.stringify(map || {}));
    } catch (e) { /* storage may be unavailable */ }
  }

  function noteDisplayTitle(note) {
    var t = ((note && note.title) || "").replace(/\s+/g, " ").trim();
    if (t) return t;
    var details = ((note && note.details) || "").replace(/\s+/g, " ").trim();
    if (!details) return "Untitled note";
    if (details.length <= NOTE_TITLE_LEN) return details;
    return details.slice(0, NOTE_TITLE_LEN).replace(/\s+\S*$/, "").replace(/[.,;:!?—–-]+$/, "") + "...";
  }

  function notesListSorted() {
    var map = loadNotesMap();
    return Object.keys(map).map(function (key) {
      var n = map[key] || {};
      return {
        key: key,
        book: n.book,
        chapter: n.chapter,
        verse: n.verse,
        title: n.title || "",
        details: n.details || "",
        at: n.at || 0
      };
    }).filter(function (n) {
      return n.book && n.chapter && n.verse && (n.details || n.title);
    }).sort(function (a, b) {
      if (a.book !== b.book) return String(a.book).localeCompare(String(b.book));
      if (a.chapter !== b.chapter) return a.chapter - b.chapter;
      return a.verse - b.verse;
    });
  }

  function currentNoteContext() {
    var book = $("#books").val();
    if (!book || book === "blank" || book === "Choose book") return null;
    var chapter = parseInt($("chapters .active").text(), 10) || 0;
    if (!chapter) return null;

    var $hl = $("verses a.highlighted");
    var verse = 0;
    if ($hl.length) {
      verse = parseInt($hl.last().attr("data-ref"), 10) || 0;
    }
    if (!verse && lastVerse) verse = lastVerse;
    if (!verse) {
      var $first = $("verses a[data-ref]").first();
      verse = parseInt($first.attr("data-ref"), 10) || 1;
    }
    return { book: book, chapter: chapter, verse: verse };
  }

  function refreshChapterBadges() {
    var book = $("#books").val();
    var $chapters = $("chapters a");
    if (!$chapters.length) return;

    var noteMap = loadNotesMap();
    var notedChapters = {};
    Object.keys(noteMap).forEach(function (key) {
      var n = noteMap[key];
      if (!n || n.book !== book) return;
      notedChapters[String(n.chapter)] = true;
    });

    var hlMap = loadHighlightsMap();
    var highlightedChapters = {};
    Object.keys(hlMap).forEach(function (key) {
      var parts = String(key).split("|");
      if (parts.length < 2 || parts[0] !== book) return;
      var refs = hlMap[key];
      if (refs && refs.length) highlightedChapters[String(parts[1])] = true;
    });

    $chapters.each(function () {
      var $a = $(this);
      var chap = String(parseInt($a.text(), 10) || "");
      var hasNote = !!notedChapters[chap];
      var hasHl = !!highlightedChapters[chap];
      $a.toggleClass("has-notes", hasNote);
      $a.toggleClass("has-highlights", hasHl);

      var $noteBadge = $a.find(".chapter-note-badge");
      if (hasNote && !$noteBadge.length) {
        $a.append('<span class="chapter-badge chapter-note-badge" aria-hidden="true"></span>');
      } else if (!hasNote) {
        $noteBadge.remove();
      }

      var $hlBadge = $a.find(".chapter-hl-badge");
      if (hasHl && !$hlBadge.length) {
        $a.append('<span class="chapter-badge chapter-hl-badge" aria-hidden="true"></span>');
      } else if (!hasHl) {
        $hlBadge.remove();
      }
    });
  }
  // Keep older call sites working
  function refreshChapterNoteBadges() { refreshChapterBadges(); }

  function refreshVerseNoteMarkers() {
    var book = $("#books").val();
    var chapter = parseInt($("chapters .active").text(), 10) || 0;
    if (!book || !chapter) return;
    var map = loadNotesMap();
    $("verses a[data-ref]").each(function () {
      var $a = $(this);
      var verse = parseInt($a.attr("data-ref"), 10) || 0;
      var key = noteKey(book, chapter, verse);
      var has = !!(map[key] && (map[key].details || map[key].title));
      $a.toggleClass("has-note", has);
      if (has) $a.attr("title", noteDisplayTitle(map[key]));
    });
  }

  function applyNotesNavPos(pos) {
    var $nav = $("#notes-nav");
    if (!$nav.length || !pos) return;
    var w = $nav.outerWidth() || 0;
    var h = $nav.outerHeight() || 0;
    var left = clamp(pos.left, 8, Math.max(8, window.innerWidth - w - 8));
    var top = clamp(pos.top, 8, Math.max(8, window.innerHeight - h - 8));
    $nav.addClass("notes-nav-moved").css({
      left: left + "px",
      top: top + "px",
      right: "auto",
      bottom: "auto"
    });
  }

  function saveNotesNavPos($nav) {
    try {
      var rect = $nav[0].getBoundingClientRect();
      localStorage.setItem(LS_NOTES_POS, JSON.stringify({ left: rect.left, top: rect.top }));
    } catch (e) { /* ignore */ }
  }

  function restoreNotesNavPos() {
    try {
      var raw = localStorage.getItem(LS_NOTES_POS);
      if (!raw) return;
      applyNotesNavPos(JSON.parse(raw));
    } catch (e) { /* ignore */ }
  }

  function syncNotesToolIcon(count) {
    var $btn = $("#tool-notes");
    var $count = $("#tool-notes-count");
    if (!$btn.length) return;
    if (count < 1) {
      $btn.addClass("hidden").attr("hidden", true).removeClass("is-open");
      $count.attr("hidden", true).text("");
      return;
    }
    $btn.removeClass("hidden").removeAttr("hidden");
    if (count > 1) {
      $count.text(String(count)).removeAttr("hidden");
    } else {
      $count.attr("hidden", true).text("");
    }
  }

  function setNotesNavExpanded(open) {
    notesNavExpanded = !!open;
    var notes = notesListSorted();
    var $nav = $("#notes-nav");
    if (!notes.length) {
      syncNotesToolIcon(0);
      $nav.addClass("hidden");
      try { localStorage.setItem(LS_NOTES_OPEN, "0"); } catch (e) {}
      return;
    }
    syncNotesToolIcon(notes.length);
    $("#notes-nav-count").text("(" + notes.length + ")");

    if (notesNavExpanded) {
      var html = notes.map(function (n) {
        var ref = n.book + " " + n.chapter + ":" + n.verse;
        var title = noteDisplayTitle(n);
        var preview = truncatePreview(n.details);
        var showPreview = (n.title || "").trim() && preview && preview !== title;
        return (
          '<button type="button" class="notes-nav-item" data-key="' + $("<div>").text(n.key).html() + '" title="' + $("<div>").text(ref).html() + '">' +
            '<span class="notes-nav-ref">' + $("<div>").text(ref).html() + "</span>" +
            '<span class="notes-nav-title">' + $("<div>").text(title).html() + "</span>" +
            (showPreview ? '<span class="notes-nav-preview">' + $("<div>").text(preview).html() + "</span>" : "") +
          "</button>"
        );
      }).join("");
      $("#notes-nav-list").html(html);
      $nav.removeClass("hidden");
      restoreNotesNavPos();
      try { localStorage.setItem(LS_NOTES_OPEN, "1"); } catch (e) {}
    } else {
      $nav.addClass("hidden");
      try { localStorage.setItem(LS_NOTES_OPEN, "0"); } catch (e) {}
    }
  }

  function refreshNotesUI() {
    refreshChapterNoteBadges();
    refreshVerseNoteMarkers();
    var open = notesNavExpanded;
    try {
      if (localStorage.getItem(LS_NOTES_OPEN) === "1") open = true;
    } catch (e) {}
    // Keep collapsed unless user had it open; always refresh list/count
    setNotesNavExpanded(open);
  }
  window.refreshNotesUI = refreshNotesUI;

  function openNoteEditor(target) {
    if (!target || !target.book || !target.chapter || !target.verse) return;
    noteEditTarget = {
      book: target.book,
      chapter: parseInt(target.chapter, 10),
      verse: parseInt(target.verse, 10)
    };
    var key = noteKey(noteEditTarget.book, noteEditTarget.chapter, noteEditTarget.verse);
    var map = loadNotesMap();
    var existing = map[key] || {};
    var ref = noteEditTarget.book + " " + noteEditTarget.chapter + ":" + noteEditTarget.verse;
    $("#note-editor-ref").text("· " + ref);
    $("#note-title").val(existing.title || "");
    $("#note-details").val(existing.details || "");
    if (existing.details || existing.title) $("#note-delete").removeAttr("hidden");
    else $("#note-delete").attr("hidden", true);
    $("#note-editor").removeClass("hidden").removeAttr("hidden");
    setTimeout(function () { $("#note-details").trigger("focus"); }, 30);
  }

  function closeNoteEditor() {
    $("#note-editor").addClass("hidden").attr("hidden", true);
    noteEditTarget = null;
  }

  function saveCurrentNote() {
    if (!noteEditTarget) return;
    var title = ($("#note-title").val() || "").trim();
    var details = ($("#note-details").val() || "").trim();
    if (!details && !title) {
      showToast("Write a note first");
      return;
    }
    // If only title, treat it as details so auto-title still works later
    if (!details && title) {
      details = title;
      title = "";
    }
    var map = loadNotesMap();
    var key = noteKey(noteEditTarget.book, noteEditTarget.chapter, noteEditTarget.verse);
    map[key] = {
      book: noteEditTarget.book,
      chapter: noteEditTarget.chapter,
      verse: noteEditTarget.verse,
      title: title,
      details: details,
      at: Date.now()
    };
    saveNotesMap(map);
    closeNoteEditor();
    refreshNotesUI();
    showToast("Note saved");
  }

  function deleteCurrentNote() {
    if (!noteEditTarget) return;
    var map = loadNotesMap();
    var key = noteKey(noteEditTarget.book, noteEditTarget.chapter, noteEditTarget.verse);
    delete map[key];
    saveNotesMap(map);
    closeNoteEditor();
    refreshNotesUI();
    showToast("Note deleted");
  }

  $(document).on("click", "#note-save", function () { saveCurrentNote(); });
  $(document).on("click", "#note-delete", function () { deleteCurrentNote(); });
  $(document).on("click", "[data-note-dismiss]", function () { closeNoteEditor(); });
  $(document).on("keydown", function (e) {
    if (e.key === "Escape") {
      if (!$("#note-editor").hasClass("hidden")) closeNoteEditor();
      hideVerseContextMenu();
    }
  });

  /* ---------- Verse context menu (note / highlight) --------------- */
  var verseMenuTarget = null;
  var verseTouchTimer = null;
  var verseTouchMoved = false;

  function hideVerseContextMenu() {
    $("#verse-context-menu").addClass("hidden").attr("hidden", true);
    verseMenuTarget = null;
  }

  function placeVerseContextMenu(clientX, clientY) {
    var $menu = $("#verse-context-menu");
    if (!$menu.length) return;
    $menu.removeClass("hidden").removeAttr("hidden");
    var w = $menu.outerWidth() || 180;
    var h = $menu.outerHeight() || 90;
    var left = Math.max(8, Math.min(clientX, window.innerWidth - w - 8));
    var top = Math.max(8, Math.min(clientY, window.innerHeight - h - 8));
    $menu.css({ left: left + "px", top: top + "px" });
  }

  function showVerseContextMenu(verseEl, clientX, clientY) {
    if (!verseEl) return;
    verseMenuTarget = verseEl;
    var $verse = $(verseEl);
    var $hlBtn = $('#verse-context-menu [data-verse-action="highlight"]');
    $hlBtn.text($verse.hasClass("highlighted") ? "Remove highlight" : "Highlight");
    placeVerseContextMenu(clientX, clientY);
  }

  function verseRefFromEl(el) {
    var book = $("#books").val();
    var chapter = parseInt($("chapters .active").text(), 10) || 0;
    var verse = parseInt($(el).attr("data-ref"), 10) || 0;
    if (!book || book === "blank" || book === "Choose book" || !chapter || !verse) return null;
    return { book: book, chapter: chapter, verse: verse, el: el };
  }

  $(document).on("contextmenu", "verses a[data-ref]", function (e) {
    e.preventDefault();
    e.stopPropagation();
    showVerseContextMenu(this, e.clientX, e.clientY);
  });

  // Two-finger tap / long-press on touch: open the same menu
  $(document).on("touchstart", "verses a[data-ref]", function (e) {
    var touches = e.originalEvent && e.originalEvent.touches;
    verseTouchMoved = false;
    clearTimeout(verseTouchTimer);
    var el = this;
    if (touches && touches.length >= 2) {
      e.preventDefault();
      var t = touches[0];
      showVerseContextMenu(el, t.clientX, t.clientY);
      return;
    }
    // Long-press (~480ms) as a touch-friendly alternative
    if (touches && touches.length === 1) {
      var t1 = touches[0];
      verseTouchTimer = setTimeout(function () {
        if (verseTouchMoved) return;
        showVerseContextMenu(el, t1.clientX, t1.clientY);
      }, 480);
    }
  });

  $(document).on("touchmove", "verses a[data-ref]", function () {
    verseTouchMoved = true;
    clearTimeout(verseTouchTimer);
  });

  $(document).on("touchend touchcancel", "verses a[data-ref]", function () {
    clearTimeout(verseTouchTimer);
  });

  $(document).on("click", "#verse-context-menu [data-verse-action]", function (e) {
    e.preventDefault();
    e.stopPropagation();
    var action = $(this).attr("data-verse-action");
    var target = verseMenuTarget;
    hideVerseContextMenu();
    if (!target) return;
    var ref = verseRefFromEl(target);
    if (!ref) {
      showToast("Choose a book and chapter first");
      return;
    }
    if (action === "note") {
      openNoteEditor({ book: ref.book, chapter: ref.chapter, verse: ref.verse });
      return;
    }
    if (action === "highlight") {
      var $v = $(target);
      $v.toggleClass("highlighted");
      var verseNum = ref.verse;
      persistCurrentChapterHighlights();
      if (typeof updateURI === "function") {
        var chapIdx = (typeof lastChapter === "number" && lastChapter !== null)
          ? lastChapter
          : (ref.chapter - 1);
        updateURI(chapIdx, verseNum);
      } else if (typeof refreshHighlightNav === "function") {
        refreshHighlightNav();
      }
    }
  });

  $(document).on("mousedown touchstart", "#verse-context-menu", function (e) {
    e.stopPropagation();
  });

  $(document).on("click", function (e) {
    if ($(e.target).closest("#verse-context-menu").length) return;
    hideVerseContextMenu();
  });

  $(window).on("scroll resize", function () {
    if (!$("#verse-context-menu").hasClass("hidden")) hideVerseContextMenu();
  });

  /* ---------- Sticky-bar tool icons (notes / highlights) ---------- */
  function openToolIconLabel(tool) {
    $(".tool-icon").removeClass("is-open");
    if (!tool) return;
    var $btn = $('.tool-icon[data-tool="' + tool + '"]');
    if ($btn.length && !$btn.hasClass("hidden")) $btn.addClass("is-open");
  }

  function clearToolIconLabels() {
    $(".tool-icon").removeClass("is-open");
  }

  $(document).on("mouseenter", ".tool-icon", function () {
    openToolIconLabel($(this).attr("data-tool"));
  });

  $(document).on("mouseleave", "#tool-icons", function () {
    clearToolIconLabels();
  });

  $(document).on("click", "#tool-notes", function (e) {
    e.preventDefault();
    e.stopPropagation();
    openToolIconLabel("notes");
    setNotesNavExpanded(true);
  });

  $(document).on("click", "#tool-highlights", function (e) {
    e.preventDefault();
    e.stopPropagation();
    openToolIconLabel("highlights");
    setHighlightNavExpanded(true);
  });

  $(document).on("click", "#notes-nav-collapse", function (e) {
    e.preventDefault();
    e.stopPropagation();
    setNotesNavExpanded(false);
  });

  $(document).on("mousedown touchstart", "#notes-nav-collapse, #hl-nav-collapse", function (e) {
    e.stopPropagation();
  });

  $(document).on("click", "#hl-nav-collapse", function (e) {
    e.preventDefault();
    e.stopPropagation();
    setHighlightNavExpanded(false);
  });

  $(document).on("click", "#notes-nav-list .notes-nav-item", function () {
    var key = $(this).attr("data-key");
    var map = loadNotesMap();
    var n = map[key];
    if (!n) return;
    if (typeof doUserInteractions === "function") {
      doUserInteractions(n.book, n.chapter - 1, n.verse);
    }
    setTimeout(function () {
      openNoteEditor({ book: n.book, chapter: n.chapter, verse: n.verse });
    }, 450);
  });

  /* ---------- Draggable notes navigator --------------------------- */
  $(document).on("mousedown touchstart", "#notes-nav .notes-nav-head", function (e) {
    if (e.type === "mousedown" && e.which !== 1) return;
    if ($(e.target).closest("#notes-nav-collapse").length) return;
    var $nav = $("#notes-nav");
    var pt = e.type.indexOf("touch") === 0 ? e.originalEvent.touches[0] : e;
    var rect = $nav[0].getBoundingClientRect();
    notesDrag = {
      startX: pt.clientX,
      startY: pt.clientY,
      origLeft: rect.left,
      origTop: rect.top,
      moved: false
    };
    $nav.addClass("notes-nav-dragging");
    e.preventDefault();
  });

  $(document).on("mousemove touchmove", function (e) {
    if (!notesDrag) return;
    var pt = e.type.indexOf("touch") === 0 ? e.originalEvent.touches[0] : e;
    if (!pt) return;
    var dx = pt.clientX - notesDrag.startX;
    var dy = pt.clientY - notesDrag.startY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) notesDrag.moved = true;
    applyNotesNavPos({
      left: notesDrag.origLeft + dx,
      top: notesDrag.origTop + dy
    });
    e.preventDefault();
  });

  $(document).on("mouseup touchend touchcancel", function () {
    if (!notesDrag) return;
    var $nav = $("#notes-nav");
    $nav.removeClass("notes-nav-dragging");
    if (notesDrag.moved) saveNotesNavPos($nav);
    notesDrag = null;
  });

  $(window).on("resize", function () {
    var $nav = $("#notes-nav");
    if (!$nav.length || $nav.hasClass("hidden") || !$nav.hasClass("notes-nav-moved")) return;
    var rect = $nav[0].getBoundingClientRect();
    applyNotesNavPos({ left: rect.left, top: rect.top });
    saveNotesNavPos($nav);
  });

  // Keep chapter badges / verse markers in sync with navigation
  var _listChapters = window.listChapters;
  window.listChapters = function (chaptersCounted) {
    if (typeof _listChapters === "function") _listChapters(chaptersCounted);
    setTimeout(refreshChapterNoteBadges, 0);
  };

  var _showChapter = window.showChapter;
  window.showChapter = function (override) {
    if (typeof _showChapter === "function") _showChapter(override);
    setTimeout(function () {
      restoreChapterHighlights();
      refreshVerseNoteMarkers();
      refreshChapterBadges();
      refreshHighlightNav();
    }, 0);
  };

  var _doUserInteractions = window.doUserInteractions;
  window.doUserInteractions = function (bookName, chapterIndex, verseIndex) {
    if (typeof _doUserInteractions === "function") {
      _doUserInteractions(bookName, chapterIndex, verseIndex);
    }
    setTimeout(refreshNotesUI, 500);
  };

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

  /* ---------- First-time walkthrough ------------------------------ */
  var LS_WALKTHROUGH = "bible.walkthroughDone";
  var walkthroughStep = 0;
  var $walkthrough = null;

  function walkthroughDone() {
    try { return localStorage.getItem(LS_WALKTHROUGH) === "1"; } catch (e) { return true; }
  }

  function markWalkthroughDone() {
    try { localStorage.setItem(LS_WALKTHROUGH, "1"); } catch (e) { /* ignore */ }
  }

  function shouldStartWalkthrough(hasSharedView) {
    if (hasSharedView) return false;
    if (walkthroughDone()) return false;
    // Returning readers already have a saved place — skip the tour.
    if (savedAtLoad && savedAtLoad.book) return false;
    return true;
  }

  function ensureWalkthroughEl() {
    if ($walkthrough && $walkthrough.length) return $walkthrough;
    $walkthrough = $(
      '<div id="walkthrough" class="walkthrough hidden" role="dialog" aria-live="polite" hidden>' +
        '<div class="walkthrough-card">' +
          '<div class="walkthrough-step" id="walkthrough-step"></div>' +
          '<p class="walkthrough-text" id="walkthrough-text"></p>' +
          '<div class="walkthrough-actions">' +
            '<button type="button" class="walkthrough-skip" id="walkthrough-skip">Skip</button>' +
          '</div>' +
        '</div>' +
        '<div class="walkthrough-arrow" aria-hidden="true"></div>' +
      '</div>'
    );
    $("body").append($walkthrough);
    $("#walkthrough-skip").on("click", function () {
      finishWalkthrough();
    });
    $(window).on("resize scroll", function () {
      if (walkthroughStep && $walkthrough && !$walkthrough.hasClass("hidden")) {
        positionWalkthrough($(".walkthrough-target").first());
      }
    });
    return $walkthrough;
  }

  function clearWalkthroughTarget() {
    $(".walkthrough-target").removeClass("walkthrough-target");
  }

  function hideWalkthrough() {
    if (!$walkthrough) return;
    $walkthrough.addClass("hidden").attr("hidden", true);
    clearWalkthroughTarget();
  }

  function finishWalkthrough() {
    walkthroughStep = 0;
    hideWalkthrough();
    markWalkthroughDone();
  }

  function positionWalkthrough($target) {
    if (!$walkthrough || !$target || !$target.length) return;
    var tip = $walkthrough[0];
    var card = $walkthrough.find(".walkthrough-card")[0];
    var arrow = $walkthrough.find(".walkthrough-arrow")[0];
    if (!tip || !card || !arrow) return;

    // Reset so measuring is accurate
    tip.style.left = "0px";
    tip.style.top = "0px";
    tip.classList.remove("walkthrough-below", "walkthrough-above");

    var rect = $target[0].getBoundingClientRect();
    var tipW = tip.offsetWidth || 280;
    var tipH = tip.offsetHeight || 120;
    var gap = 14;
    var pad = 12;
    var placeBelow = rect.bottom + gap + tipH < window.innerHeight - pad;
    var top = placeBelow ? rect.bottom + gap : rect.top - tipH - gap;
    var left = rect.left + rect.width / 2 - tipW / 2;
    left = Math.max(pad, Math.min(left, window.innerWidth - tipW - pad));
    top = Math.max(pad, Math.min(top, window.innerHeight - tipH - pad));

    tip.style.left = left + "px";
    tip.style.top = top + "px";
    tip.classList.toggle("walkthrough-below", placeBelow);
    tip.classList.toggle("walkthrough-above", !placeBelow);

    var arrowLeft = rect.left + rect.width / 2 - left;
    arrowLeft = Math.max(18, Math.min(arrowLeft, tipW - 18));
    arrow.style.left = arrowLeft + "px";
  }

  function showWalkthroughStep(step, $target, title, text) {
    ensureWalkthroughEl();
    walkthroughStep = step;
    clearWalkthroughTarget();
    $target.addClass("walkthrough-target");
    $("#walkthrough-step").text(title);
    $("#walkthrough-text").text(text);
    $walkthrough.removeClass("hidden").removeAttr("hidden");
    positionWalkthrough($target);
    // Re-measure after paint (fonts / wrap)
    requestAnimationFrame(function () {
      positionWalkthrough($target);
    });
  }

  function showWalkthroughStep1() {
    var $books = $("#books");
    if (!$books.length) return;
    showWalkthroughStep(
      1,
      $books,
      "Step 1 of 2",
      "Select a book to begin reading."
    );
  }

  function showWalkthroughStep2() {
    var tries = 0;
    var wait = setInterval(function () {
      tries++;
      var $first = $("verses a[data-ref='1']");
      if (!$first.length) $first = $("verses a").first();
      if ($first.length || tries > 40) {
        clearInterval(wait);
        if (!$first.length) return;
        showWalkthroughStep(
          2,
          $first,
          "Step 2 of 2",
          "Tap a verse to open it — or tap the first verse to start here."
        );
        try {
          $first[0].scrollIntoView({ behavior: "smooth", block: "center" });
        } catch (e) {
          scrollToElement($first);
        }
      }
    }, 120);
  }

  function startWalkthrough() {
    ensureWalkthroughEl();

    // Wait until books finished loading into the select.
    var tries = 0;
    var waitBooks = setInterval(function () {
      tries++;
      var ready = $("#books option").length > 1;
      if (ready || tries > 80) {
        clearInterval(waitBooks);
        if (!ready) return;
        showWalkthroughStep1();
      }
    }, 100);

    $("#books").on("change.walkthrough", function () {
      if (walkthroughStep !== 1) return;
      var val = $("#books").val();
      if (!val || val === "blank" || val === "Choose book") return;
      hideWalkthrough();
      showWalkthroughStep2();
    });

    $(document).on("click.walkthrough", "verses a", function () {
      if (walkthroughStep !== 2) return;
      finishWalkthrough();
    });
  }

  /* ---------- Boot ---------------------------------------------- */
  $(function () {
    // Reading size
    var savedSize = parseFloat(localStorage.getItem(LS_SIZE));
    if (savedSize) applyVerseSize(savedSize);

    // Reading layout (paragraph vs easy-read lines)
    applyVerseLayout(isEasyRead());

    // Passage notes / highlights icons + panels
    try {
      notesNavExpanded = localStorage.getItem(LS_NOTES_OPEN) === "1";
    } catch (e) { notesNavExpanded = false; }
    try {
      hlNavExpanded = localStorage.getItem(LS_HL_OPEN) === "1";
    } catch (e) { hlNavExpanded = false; }

    // Seed highlight map from last-read snapshot if that chapter isn't stored yet
    if (savedAtLoad && savedAtLoad.book && savedAtLoad.highlighted && savedAtLoad.highlighted.length) {
      var seedChap = (typeof savedAtLoad.chapter === "number"
        ? savedAtLoad.chapter
        : parseInt(savedAtLoad.chapter, 10) || 0) + 1;
      var seedKey = hlChapterKey(savedAtLoad.book, seedChap);
      var hlMap = loadHighlightsMap();
      if (!hlMap[seedKey]) {
        hlMap[seedKey] = savedAtLoad.highlighted.slice();
        saveHighlightsMap(hlMap);
      }
    }

    refreshNotesUI();
    refreshHighlightNav();
    refreshChapterBadges();

    // Sticky reading-tools: deepen shadow once scrolled past its natural spot
    var $tools = $("#reading-tools");
    if ($tools.length && "IntersectionObserver" in window) {
      var sentinel = document.createElement("div");
      sentinel.id = "reading-tools-sentinel";
      sentinel.setAttribute("aria-hidden", "true");
      sentinel.style.cssText = "height:1px;width:100%;pointer-events:none;margin:0;padding:0;";
      $tools.before(sentinel);
      var io = new IntersectionObserver(function (entries) {
        var entry = entries[0];
        if (!entry) return;
        var stuck = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        $tools.toggleClass("is-stuck", stuck);
      }, { threshold: [0, 1], rootMargin: "0px" });
      io.observe(sentinel);
    }

    // Smooth scroll for Top link
    $(document).on("click", "#go-top-btn", function (e) {
      e.preventDefault();
      var topEl = document.getElementById("page-top");
      if (topEl && typeof topEl.scrollIntoView === "function") {
        topEl.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        $("html,body").animate({ scrollTop: 0 }, 280);
      }
    });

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

    if (shouldStartWalkthrough(hasSharedView)) {
      startWalkthrough();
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
