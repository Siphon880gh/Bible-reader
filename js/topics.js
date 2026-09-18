/* =====================================================================
   topics.js — topical Bible browse: search, suggestions, pagination,
   in-app verse jump, and OpenBible.info deep links.
   ===================================================================== */
(function () {
  "use strict";

  var INDEX_URL = "context-topics/topics-index.json";
  var PAGE_SIZE = 24;
  var SUGGEST_MAX = 8;

  var indexReady = null;
  var allTopics = [];
  var filtered = [];
  var page = 0;
  var detailCache = {};
  var activeSuggest = -1;
  var activeTopicId = null;
  var returnTopicId = null;

  function openBibleUrl(slug) {
    return "https://www.openbible.info/topics/" + encodeURIComponent(slug || "");
  }

  function loadIndex() {
    if (indexReady) return indexReady;
    indexReady = $.getJSON(INDEX_URL).then(function (data) {
      allTopics = (data && data.topics) ? data.topics.slice() : [];
      filtered = expandTopicRows(allTopics);
      return data;
    }).fail(function () {
      allTopics = [];
      filtered = [];
      indexReady = null;
    });
    return indexReady;
  }

  function emptyListMessage() {
    if (!allTopics.length) {
      return "Topic data could not be loaded. Check that context-topics/topics-index.json is available.";
    }
    return "No topics match that search.";
  }

  function norm(s) {
    return String(s || "").toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function topicMatches(t, q) {
    if (!q) return true;
    var hay = [t.title, t.description, t.id]
      .concat(t.aliases || [])
      .map(norm)
      .join(" ");
    return hay.indexOf(q) !== -1;
  }

  function titleCaseAlias(alias) {
    return String(alias || "")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/\b([a-z])/g, function (m, ch) { return ch.toUpperCase(); });
  }

  /** Expand each topic + its aliases into browse rows (same file/id, no duplicated JSON). */
  function expandTopicRows(topics) {
    var rows = [];
    (topics || []).forEach(function (t) {
      var aliases = (t.aliases || []).map(titleCaseAlias).filter(Boolean);
      var primaryAlias = aliases[0] || "";
      var canonicalTitle = primaryAlias
        ? (t.title + " (" + primaryAlias + ")")
        : t.title;
      rows.push({
        id: t.id,
        title: canonicalTitle,
        description: t.description || "",
        sortKey: norm(t.title)
      });
      aliases.forEach(function (aliasTitle) {
        rows.push({
          id: t.id,
          title: aliasTitle + " (" + t.title + ")",
          description: t.description || "",
          sortKey: norm(aliasTitle)
        });
      });
    });
    rows.sort(function (a, b) {
      if (a.sortKey < b.sortKey) return -1;
      if (a.sortKey > b.sortKey) return 1;
      if (a.title < b.title) return -1;
      if (a.title > b.title) return 1;
      return 0;
    });
    return rows;
  }

  function applyFilter(query) {
    var q = norm(query);
    var matched = allTopics.filter(function (t) { return topicMatches(t, q); });
    filtered = expandTopicRows(matched);
    page = 0;
    renderList();
    renderPager();
  }

  function pageCount() {
    return Math.max(1, Math.ceil(filtered.length / PAGE_SIZE) || 1);
  }

  function renderList() {
    var $list = $("#topics-list");
    $list.empty();
    if (!filtered.length) {
      $list.append($('<p class="topics-empty"/>').text(emptyListMessage()));
      return;
    }
    var start = page * PAGE_SIZE;
    var slice = filtered.slice(start, start + PAGE_SIZE);
    slice.forEach(function (t) {
      var $btn = $('<button type="button" class="topics-item"/>')
        .attr("data-topic-id", t.id)
        .append($('<span class="topics-item-title"/>').text(t.title))
        .append($('<span class="topics-item-desc"/>').text(t.description || ""));
      $list.append($btn);
    });
  }

  function renderPager() {
    var pages = pageCount();
    var label = filtered.length
      ? ("Page " + (page + 1) + " of " + pages + " · " + filtered.length + " topics")
      : "0 topics";
    $("#topics-page-label").text(label);
    $("#topics-prev").prop("disabled", page <= 0 || !filtered.length);
    $("#topics-next").prop("disabled", page >= pages - 1 || !filtered.length);
  }

  function hideSuggest() {
    $("#topics-suggest").addClass("hidden").attr("hidden", true).empty();
    activeSuggest = -1;
  }

  function renderSuggest(query) {
    var q = norm(query);
    var $box = $("#topics-suggest");
    if (!q) {
      hideSuggest();
      return;
    }
    var matches = expandTopicRows(allTopics.filter(function (t) { return topicMatches(t, q); }))
      .slice(0, SUGGEST_MAX);
    if (!matches.length) {
      hideSuggest();
      return;
    }
    $box.empty();
    matches.forEach(function (t, i) {
      $box.append(
        $('<button type="button" class="topics-suggest-item" role="option"/>')
          .attr("data-topic-id", t.id)
          .attr("data-suggest-index", i)
          .text(t.title)
      );
    });
    activeSuggest = -1;
    $box.removeClass("hidden").removeAttr("hidden");
  }

  function showBrowse() {
    $("#topics-detail-view").addClass("hidden").attr("hidden", true);
    $("#topics-browse-view").removeClass("hidden").removeAttr("hidden");
  }

  function showDetailShell() {
    $("#topics-browse-view").addClass("hidden").attr("hidden", true);
    $("#topics-detail-view").removeClass("hidden").removeAttr("hidden");
  }

  function parseVerseRef(ref) {
    var m = String(ref || "").trim().match(
      /^((?:\d\s+)?[A-Za-z]+(?:\s+[A-Za-z]+)*)\s+(\d+):(\d+)(?:\s*[-–—]\s*(\d+))?/
    );
    if (!m) return null;
    var verse = parseInt(m[3], 10);
    var verseEnd = m[4] ? parseInt(m[4], 10) : verse;
    if (!Number.isFinite(verse) || verse < 1) return null;
    if (!Number.isFinite(verseEnd) || verseEnd < verse) verseEnd = verse;
    return {
      book: m[1].replace(/\s+/g, " ").trim(),
      chapter: parseInt(m[2], 10),
      verse: verse,
      verseEnd: verseEnd
    };
  }

  function verseNumsForRef(parsed) {
    var start = parsed && parsed.verse ? parsed.verse : 0;
    var end = parsed && parsed.verseEnd ? parsed.verseEnd : start;
    if (!start) return [];
    if (end < start) end = start;
    if (end - start > 80) end = start + 80;
    var nums = [];
    for (var n = start; n <= end; n++) nums.push(n);
    return nums;
  }

  function resolveBookName(name) {
    if (!window.bible || !window.bible.books) return name;
    var n = norm(name);
    var aliases = {
      "psalm": "psalms",
      "song of songs": "song of solomon",
      "canticles": "song of solomon"
    };
    if (aliases[n]) n = aliases[n];
    for (var i = 0; i < window.bible.books.length; i++) {
      if (norm(window.bible.books[i].name) === n) return window.bible.books[i].name;
    }
    return name;
  }

  function openVerseRef(ref) {
    var parsed = parseVerseRef(ref);
    if (!parsed || typeof doUserInteractions !== "function") return;
    var book = resolveBookName(parsed.book);
    var chapterIndex = Math.max(0, parsed.chapter - 1);
    var highlighted = verseNumsForRef(parsed);
    if (activeTopicId) bindTopicsReturn(activeTopicId);
    closeTopicsModal();
    if (typeof setPendingSharedView === "function") {
      setPendingSharedView({
        book: book,
        chapterIndex: chapterIndex,
        verse: parsed.verse,
        highlighted: highlighted
      });
    }
    doUserInteractions(book, chapterIndex, parsed.verse, { highlighted: highlighted });
  }

  function topicMetaById(id) {
    return allTopics.filter(function (t) { return t.id === id; })[0] || null;
  }

  function setTopicsReturnVisible(on) {
    var $el = $("#topics-return");
    if (!$el.length) return;
    if (on && returnTopicId) $el.removeClass("hidden").removeAttr("hidden");
    else $el.addClass("hidden").attr("hidden", true);
  }

  function bindTopicsReturn(topicId) {
    returnTopicId = topicId || null;
    var meta = topicMetaById(returnTopicId);
    $("#topics-return-label").text(meta && meta.title ? meta.title : "Topic");
    setTopicsReturnVisible(true);
  }

  function dismissTopicsReturn() {
    returnTopicId = null;
    setTopicsReturnVisible(false);
  }

  function renderDetail(meta, payload) {
    var title = meta.title;
    var info = payload[title] || payload[Object.keys(payload)[0]] || {};
    $("#topics-detail-title").text(title);
    $("#topics-detail-desc").text(info.description || meta.description || "");
    $("#topics-openbible")
      .attr("href", openBibleUrl(meta.openbible || meta.id))
      .attr("title", "Open " + title + " on OpenBible.info");

    var $body = $("#topics-detail-body").empty();
    var subtopics = info.subtopics || {};
    Object.keys(subtopics).forEach(function (subName) {
      var sub = subtopics[subName] || {};
      var $sec = $('<section class="topics-sub"/>');
      $sec.append($('<h4 class="topics-sub-title"/>').text(subName));
      if (sub.description) {
        $sec.append($('<p class="topics-sub-desc"/>').text(sub.description));
      }
      var $ul = $('<ul class="topics-verses"/>');
      (sub.verses || []).forEach(function (item) {
        var ref = item.ref || "";
        var note = item.note || "";
        var $li = $("<li/>");
        var $a = $('<a href="javascript:void(0)" class="topics-verse-ref"/>')
          .text(ref)
          .attr("data-ref", ref)
          .on("click", function (e) {
            e.preventDefault();
            openVerseRef(ref);
          });
        $li.append($a);
        if (note) $li.append($('<span class="topics-verse-note"/>').text(" — " + note));
        $ul.append($li);
      });
      $sec.append($ul);
      $body.append($sec);
    });
  }

  function openTopic(id) {
    var meta = topicMetaById(id);
    if (!meta) return;
    activeTopicId = id;
    hideSuggest();
    showDetailShell();
    $("#topics-detail-title").text(meta.title);
    $("#topics-detail-desc").text(meta.description || "Loading…");
    $("#topics-detail-body").empty().append($('<p class="topics-loading"/>').text("Loading…"));
    $("#topics-openbible").attr("href", openBibleUrl(meta.openbible || meta.id));

    var fileUrl = "context-topics/" + meta.file;
    var cached = detailCache[id];
    var req = cached
      ? $.Deferred().resolve(cached).promise()
      : $.getJSON(fileUrl).then(function (data) {
          detailCache[id] = data;
          return data;
        });

    req.then(function (data) {
      renderDetail(meta, data);
    }).fail(function () {
      $("#topics-detail-body").html(
        '<p class="topics-empty">Could not load this topic. You can still open it on OpenBible.info.</p>'
      );
    });
  }

  function openTopicsModal(opts) {
    opts = opts || {};
    var $modal = $("#topics-modal");
    if (!$modal.length) return;
    setTopicsReturnVisible(false);
    $modal.removeClass("hidden").removeAttr("hidden");
    $("#topics-btn").addClass("is-open").attr("aria-expanded", "true");

    if (opts.topicId) {
      loadIndex().always(function () {
        openTopic(opts.topicId);
      });
      return;
    }

    showBrowse();
    loadIndex().always(function () {
      applyFilter($("#topics-search").val() || "");
      setTimeout(function () {
        $("#topics-search").trigger("focus");
      }, 30);
    });
  }

  function closeTopicsModal() {
    var $modal = $("#topics-modal");
    if (!$modal.length) return;
    hideShareInfo();
    $modal.addClass("hidden").attr("hidden", true);
    $("#topics-btn").removeClass("is-open").attr("aria-expanded", "false");
    hideSuggest();
    setTopicsReturnVisible(!!returnTopicId);
  }

  function topicsShareUrl() {
    var path = window.location.pathname || "./";
    var origin = window.location.origin || "";
    return origin + path + "?topics=1";
  }

  function copyTopicsShareUrl(url) {
    function copied() {
      if (typeof window.showToast === "function") window.showToast("Link copied");
    }
    function failed() {
      if (typeof window.showToast === "function") window.showToast("Copy this link from your address bar");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(copied, failed);
      return;
    }
    try {
      var ta = document.createElement("textarea");
      ta.value = url;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      copied();
    } catch (e) {
      failed();
    }
  }

  function shareTopicsModal() {
    hideShareInfo();
    copyTopicsShareUrl(topicsShareUrl());
  }

  function shareInfoOpen() {
    var $info = $("#topics-share-info");
    return $info.length && !$info.hasClass("hidden");
  }

  function hideShareInfo() {
    $("#topics-share-info").addClass("hidden").attr("hidden", true);
    $("#topics-share-info-btn").attr("aria-expanded", "false");
  }

  function toggleShareInfo() {
    if (shareInfoOpen()) {
      hideShareInfo();
      return;
    }
    $("#topics-share-info").removeClass("hidden").removeAttr("hidden");
    $("#topics-share-info-btn").attr("aria-expanded", "true");
  }

  function topicsParamRequested() {
    try {
      var raw = new URLSearchParams(window.location.search).get("topics");
      if (raw == null) return false;
      var v = String(raw).toLowerCase();
      return v !== "" && v !== "0" && v !== "false" && v !== "no";
    } catch (e) {
      return window.location.search.indexOf("topics=") !== -1;
    }
  }

  function openTopicsFromUrl() {
    if (!topicsParamRequested()) return;
    openTopicsModal();
  }

  $(function () {
    $("#topics-btn").on("click", function (e) {
      e.preventDefault();
      if ($("#topics-modal").hasClass("hidden")) openTopicsModal();
      else closeTopicsModal();
    });

    $("#topics-return-open").on("click", function (e) {
      e.preventDefault();
      if (!returnTopicId) return;
      openTopicsModal({ topicId: returnTopicId });
    });
    $("#topics-return-dismiss").on("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      dismissTopicsReturn();
    });

    $(document).on("click", "[data-topics-dismiss]", function (e) {
      e.preventDefault();
      closeTopicsModal();
    });

    $("#topics-share-btn").on("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      shareTopicsModal();
    });
    $("#topics-share-info-btn").on("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      toggleShareInfo();
    });
    $(document).on("click.topicsShareInfo", function (e) {
      if (!shareInfoOpen()) return;
      if ($(e.target).closest(".topics-share-wrap").length) return;
      hideShareInfo();
    });

    $(document).on("keydown", function (e) {
      if (e.key === "Escape" && !$("#topics-modal").hasClass("hidden")) {
        if (shareInfoOpen()) hideShareInfo();
        else if (!$("#topics-suggest").hasClass("hidden")) hideSuggest();
        else closeTopicsModal();
      }
    });

    $("#topics-search").on("input", function () {
      var q = $(this).val();
      applyFilter(q);
      renderSuggest(q);
    }).on("keydown", function (e) {
      var $items = $("#topics-suggest .topics-suggest-item");
      if ($("#topics-suggest").hasClass("hidden") || !$items.length) {
        if (e.key === "Enter") {
          e.preventDefault();
          applyFilter($(this).val());
          hideSuggest();
        }
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        activeSuggest = Math.min(activeSuggest + 1, $items.length - 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        activeSuggest = Math.max(activeSuggest - 1, 0);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (activeSuggest >= 0) {
          openTopic($items.eq(activeSuggest).attr("data-topic-id"));
        } else {
          applyFilter($(this).val());
          hideSuggest();
        }
        return;
      } else if (e.key === "Escape") {
        hideSuggest();
        return;
      } else {
        return;
      }
      $items.removeClass("is-active");
      if (activeSuggest >= 0) {
        $items.eq(activeSuggest).addClass("is-active");
        $(this).val($items.eq(activeSuggest).text());
      }
    });

    $(document).on("mousedown", ".topics-suggest-item", function (e) {
      e.preventDefault();
      openTopic($(this).attr("data-topic-id"));
    });

    $(document).on("click", ".topics-item", function () {
      openTopic($(this).attr("data-topic-id"));
    });

    $("#topics-back").on("click", function () {
      showBrowse();
      renderList();
      renderPager();
    });

    $("#topics-prev").on("click", function () {
      if (page > 0) {
        page--;
        renderList();
        renderPager();
      }
    });
    $("#topics-next").on("click", function () {
      if (page < pageCount() - 1) {
        page++;
        renderList();
        renderPager();
      }
    });

    // Prefetch index quietly so first open is snappy
    loadIndex();
    openTopicsFromUrl();
  });
})();
