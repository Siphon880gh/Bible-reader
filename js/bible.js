var pendingBibleRestore = null;
/** Set while opening a ?view= link so book/chapter handlers don't reset verse to 1. */
var pendingSharedView = null;
window.pendingSharedView = null;

function setPendingSharedView(value) {
    pendingSharedView = value || null;
    window.pendingSharedView = pendingSharedView;
}

function getCurrentReadingPlace() {
    var book = $("#books").val();
    if (!book || book === "blank" || book === "Choose book") return null;
    var chapter = parseInt($("chapters a.active").text(), 10) || 0;
    if (!chapter) return null;

    var verse = 1;
    var $verses = $("verses a[data-ref]");
    if ($verses.length) {
        var sticky = document.getElementById("reading-tools");
        var cutoff = 80;
        if (sticky) {
            var stickyRect = sticky.getBoundingClientRect();
            if (stickyRect.height) cutoff = stickyRect.bottom + 8;
        }
        var found = 0;
        $verses.each(function () {
            var ref = parseInt(this.getAttribute("data-ref"), 10);
            if (!ref) return;
            if (this.getBoundingClientRect().top <= cutoff + 24) found = ref;
        });
        verse = found || parseInt($verses.first().attr("data-ref"), 10) || 1;
    }
    return { book: book, chapter: chapter, verse: verse };
}

function applyReadingPlace(place) {
    if (!place) return false;
    var chapterNum = parseInt(place.chapter, 10) || 1;
    var verseNum = parseInt(place.verse, 10) || 1;
    var $chap = $("chapters a").eq(chapterNum - 1);
    if (!$chap.length) $chap = $("chapters a").last();
    if (!$chap.length) return false;
    $("chapters .active").removeClass("active");
    $chap.addClass("active");
    showChapter($chap.text(), verseNum).done(function () {
        var $verse = $("verses a[data-ref='" + verseNum + "']");
        if (!$verse.length) $verse = $("verses a").last();
        if ($verse.length) {
            var ref = parseInt($verse.attr("data-ref"), 10) || 1;
            if ($("#slider").hasClass("ui-slider")) {
                $("#slider").slider("option", "value", ref);
                $("#custom-handle").text(ref);
            }
            var chap0 = parseInt($chap.text(), 10) - 1;
            if (chap0 >= 0) updateURI(chap0, ref);
            scrollToElement($verse);
        }
    });
    return true;
}

function expandBibleMeta(meta) {
    return (meta || []).map(function (b) {
        return {
            abbrev: b.abbrev,
            name: b.name,
            chapters: (b.verse_counts || []).map(function (n) {
                var verses = [];
                var count = parseInt(n, 10) || 0;
                for (var i = 0; i < count; i++) verses.push("");
                return verses;
            })
        };
    });
}

function getLiveVersion($el) {
    var $ver = $el && $el.length ? $el : $("bibles a.active");
    return String(($ver.data("live") || "")).toLowerCase();
}

function isEsvLive($el) {
    return getLiveVersion($el) === "esv";
}

function isNltLive($el) {
    return getLiveVersion($el) === "nlt";
}

function liveVersionLabel($el) {
    var v = getLiveVersion($el);
    if (v === "esv") return "ESV";
    if (v === "nlt") return "NLT";
    return "";
}

function liveVersionEndpoint($el) {
    var v = getLiveVersion($el);
    if (v === "esv") return "esv.php";
    if (v === "nlt") return "nlt.php";
    return "";
}

function liveNoticeHtml($el) {
    var v = getLiveVersion($el);
    if (v === "esv") return $("#esv-copyright-notice").html() || "";
    if (v === "nlt") return $("#nlt-copyright-notice").html() || "";
    return "";
}

function applyEsvPageCopyright($ver) {
    var live = getLiveVersion($ver);
    document.body.classList.toggle("esv-active", live === "esv");
    document.body.classList.toggle("nlt-active", live === "nlt");
    if (live === "esv" || live === "nlt") {
        $("#copyright").html(liveNoticeHtml($ver));
    } else {
        $("#copyright").text(($ver && $ver.data("copyright")) || "");
    }
}

function openVersionCopyrightModal(version) {
    closeBibleInfoModal();
    closeEsvCopyrightModal();
    closeNltCopyrightModal();
    var $modal = $("#" + version + "-copyright-modal");
    if (!$modal.length) return;
    $modal.removeClass("hidden").removeAttr("hidden");
    $("#" + version + "-copyright-btn").attr("aria-expanded", "true");
    $modal.find("[data-" + version + "-copyright-dismiss='1'].note-btn").trigger("focus");
}

function closeVersionCopyrightModal(version) {
    var $modal = $("#" + version + "-copyright-modal");
    if (!$modal.length) return;
    $modal.addClass("hidden").attr("hidden", true);
    $("#" + version + "-copyright-btn").attr("aria-expanded", "false");
}

function openEsvCopyrightModal() {
    openVersionCopyrightModal("esv");
}

function closeEsvCopyrightModal() {
    closeVersionCopyrightModal("esv");
}

function openNltCopyrightModal() {
    openVersionCopyrightModal("nlt");
}

function closeNltCopyrightModal() {
    closeVersionCopyrightModal("nlt");
}

function openBibleInfoModal() {
    closeEsvCopyrightModal();
    closeNltCopyrightModal();
    var $modal = $("#bible-info-modal");
    if (!$modal.length) return;
    $modal.removeClass("hidden").removeAttr("hidden");
    $("#bible-info-btn").attr("aria-expanded", "true");
    $modal.find(".bible-info-card").scrollTop(0);
    var $heading = $("#bible-info-heading");
    if ($heading.length) $heading.trigger("focus");
    else $modal.find("[data-bible-info-dismiss='1'].note-btn").trigger("focus");
}

function closeBibleInfoModal() {
    var $modal = $("#bible-info-modal");
    if (!$modal.length) return;
    $modal.addClass("hidden").attr("hidden", true);
    $("#bible-info-btn").attr("aria-expanded", "false");
}

function setBibleSwitcherCollapsed(collapsed, savePreference) {
    var $switcher = $("bibles");
    var $toggle = $("#bible-switcher-toggle");
    $switcher.toggleClass("is-collapsed", collapsed);
    $toggle.attr({
        "aria-expanded": collapsed ? "false" : "true",
        "aria-label": collapsed ? "Expand Bible translations" : "Collapse Bible translations",
        "title": collapsed ? "Expand Bible translations" : "Collapse Bible translations"
    });
    if (savePreference) {
        try { localStorage.setItem("bibleSwitcherCollapsed", collapsed ? "1" : "0"); } catch (e) { /* ignore */ }
    }
}

function initBible(src) {
    $("chapters").html("");
    $("verses").html("");
    $.getJSON(src, function(inner) {
        if (inner && inner.length && inner[0] && inner[0].verse_counts) {
            inner = expandBibleMeta(inner);
        }
        var context = window.bible = {books: inner};
        var source   = $("#books-template").html();
        var templatejs = Handlebars.compile(source);
        var html = templatejs(context);
        $("#books").html(html);
        var restore = pendingBibleRestore;
        if (restore && restore.book) {
            var $opt = $("#books option").filter(function () {
                return this.value === restore.book;
            });
            if ($opt.length) $("#books").val(restore.book);
        }
        $("#books").trigger("change");
    }).fail(function () {
        alert("Could not load this Bible version.");
    });

    $("#books").on("click", () => {
        let displayedText = $("#books option:selected").text();
        if(displayedText==="Loading Books")
            alert("Oops! Please wait for the Bible to load. This may take a few seconds.");
    });
}

function selectBible(override) {
    var $this = typeof override!=="undefined"?override:$(event.target);

    if (typeof event !== "undefined" && event && event.preventDefault) {
        event.preventDefault();
    }

    if ($this.hasClass("active") && window.bible && window.bible.books) {
        return;
    }

    pendingBibleRestore = getCurrentReadingPlace();

    // Highlight selected Bible
    $("bibles .active").removeClass("active");
    $this.addClass("active");

    // Meta data
    var src = $this.data("src");

    // Set Bible books, chapters, and verses
    initBible(src);

    // Set any copyright
    applyEsvPageCopyright($this);
}

function listChapters(chaptersCounted) {
    var html="";
    for(var i = 0; i<chaptersCounted; i++) {
        html+=`<a href="#" onclick="selectChapterFromNav($(this).text(), $(this)); return false;">${i+1}</a>`;
    }
    $("chapters").html(html);
}

function selectChapterFromNav(chapterText, $link) {
    chapterText = String(chapterText);
    var $active = $("chapters a.active");
    if ($active.length && $active.text() === chapterText) {
        scrollToElement($("verses"));
        return;
    }
    $("chapters .active").removeClass("active");
    if ($link && $link.length) {
        $link.addClass("active");
    } else {
        $("chapters a").filter(function () { return $(this).text() === chapterText; }).first().addClass("active");
    }
    showChapter(chapterText);
}

function bookmarkOrShare() {
    alert("You can now bookmark or share easily! Bookmark the page so you can continue where you left off. Share the bookmark so others can read what you read, including highlighted verses.")
}

function getArrHighlighted() {
    var arr = $("verses a.highlighted").map((i, el) => {
        var ref = parseInt($(el).attr("data-ref"), 10);
        return ref || ($(el).index() + 1);
    }).get();
    return JSON.stringify(arr);
}

function buildViewQuery(book, chapterIndex, verse) {
    var chap = parseInt(chapterIndex, 10);
    var v = parseInt(verse, 10);
    if (!Number.isFinite(chap) || chap < 0) chap = 0;
    if (!Number.isFinite(v) || v < 1) v = 1;
    return {
        v: 2,
        book: book,
        chapter: String(chap + 1),
        verse: String(v)
    };
}

function buildBibleViewUrl(book, chapterIndex, verse, { origin } = {}) {
    var base = origin || (window.location.origin + window.location.pathname);
    var view = encodeURIComponent(JSON.stringify(buildViewQuery(book, chapterIndex, verse)));
    return base + "?view=" + view + "&highlighted=%5B%5D";
}

/** Map ?view= JSON to indices for doUserInteractions (0-based chapter, 1-based verse). */
function getBookChapterCount(bookName) {
    if (!window.bible || !window.bible.books || !bookName) return 0;
    for (var i = 0; i < window.bible.books.length; i++) {
        if (window.bible.books[i].name === bookName) return window.bible.books[i].chapters.length;
    }
    return 0;
}

function viewParamsToIndices(obj) {
    var c = parseInt(obj && obj.chapter, 10);
    var v = parseInt(obj && obj.verse, 10);
    if (!Number.isFinite(c)) c = 1;
    if (!Number.isFinite(v) || v < 1) v = 1;
    if (obj && obj.v === 2) {
        return { chapterIndex: Math.max(0, c - 1), verse: v };
    }
    // Legacy URLs from this app stored 0-based chapter index (0 = first chapter).
    var bookCount = getBookChapterCount(obj && obj.book);
    if (bookCount && c === bookCount) {
        // Human chapter N where N equals book length — only valid as 1-based (e.g. Matthew 28).
        return { chapterIndex: c - 1, verse: v };
    }
    return { chapterIndex: Math.max(0, c), verse: v };
}

function openViewParams(obj, options) {
    if (!obj || !obj.book) return;
    var indices = viewParamsToIndices(obj);
    doUserInteractions(obj.book, indices.chapterIndex, indices.verse, options);
}

function applyVerseHighlights(verseNums) {
    (verseNums || []).forEach(function (n) {
        var verseNum = parseInt(n, 10);
        if (!verseNum) return;
        $("verses a[data-ref='" + verseNum + "']").addClass("highlighted");
    });
    if (typeof window.refreshHighlightNav === "function") {
        window.refreshHighlightNav();
    }
}

function queryParam(name) {
    try {
        if (typeof $.url === "function") {
            var fromPlugin = $.url("?" + name);
            if (fromPlugin != null && fromPlugin !== "") return fromPlugin;
        }
    } catch (e) { /* fall through */ }
    try {
        return new URLSearchParams(window.location.search).get(name);
    } catch (e2) {
        return null;
    }
}

function parseJsonQueryParam(name, fallback) {
    var raw = queryParam(name);
    if (raw == null || raw === "") return fallback;
    if (typeof raw !== "string") return raw;
    try {
        return JSON.parse(raw);
    } catch (e) {
        return fallback;
    }
}

function openSharedViewFromUrl() {
    try {
        if (window.location.href.indexOf("view=") === -1) return;
        var viewObj = parseJsonQueryParam("view", null);
        if (!viewObj || !viewObj.book) return;
        var highlighted = parseJsonQueryParam("highlighted", []) || [];
        if (!Array.isArray(highlighted)) highlighted = [];
        var indices = viewParamsToIndices(viewObj);
        setPendingSharedView({
            book: viewObj.book,
            chapterIndex: indices.chapterIndex,
            verse: indices.verse,
            highlighted: highlighted
        });
        var loop = setInterval(function () {
            if ($("#books option").length <= 1) return;
            clearInterval(loop);
            openViewParams(viewObj, { highlighted: highlighted });
        }, 200);
    } catch (err) { /* ignore */ }
}

function clearPendingSharedView() {
    setPendingSharedView(null);
}

function bookMatchesPendingSharedView(bookLabel) {
    if (!pendingSharedView || !bookLabel) return false;
    if (bookLabel === pendingSharedView.book) return true;
    return String($("#books").val() || "") === String(pendingSharedView.book);
}

function doUserInteractions(bookName, chapterIndex, verseRef, options) {
    options = options || {};
    var chapIdx = parseInt(chapterIndex, 10);
    var verseNum = parseInt(verseRef, 10);
    if (!Number.isFinite(chapIdx) || chapIdx < 0) chapIdx = 0;
    if (!Number.isFinite(verseNum) || verseNum < 1) verseNum = 1;

    var $book = $("select#books");
    var $opt = $book.find('option[value="' + bookName + '"]');
    if (!$opt.length) {
        $opt = $book.find("option").filter(function () {
            return $(this).text() === bookName;
        });
    }
    if ($opt.length) {
        $book.val($opt.val());
        $book.trigger("change");
    }

    var tries = 0;
    var maxTries = 80;
    var loop = setInterval(function () {
        tries++;
        var $chap = $("chapters a").eq(chapIdx);
        if (!$chap.length) {
            if (tries >= maxTries) clearInterval(loop);
            return;
        }
        clearInterval(loop);

        $("chapters .active").removeClass("active");
        $chap.addClass("active");

        function afterChapterReady() {
            var vTries = 0;
            var vLoop = setInterval(function () {
                vTries++;
                var $verse = $("verses a[data-ref='" + verseNum + "']");
                if (!$verse.length) {
                    if (vTries >= maxTries) {
                        clearInterval(vLoop);
                        clearPendingSharedView();
                    }
                    return;
                }
                clearInterval(vLoop);

                if (options.highlighted && options.highlighted.length) {
                    applyVerseHighlights(options.highlighted);
                }

                var chap0 = parseInt($chap.text(), 10) - 1;
                if (chap0 >= 0) {
                    updateURI(chap0, verseNum);
                }
                scrollVerseBelowReadingTools($verse);
                clearPendingSharedView();
            }, 100);
        }

        var chapterPromise = showChapter($chap.text(), verseNum);
        if (chapterPromise && typeof chapterPromise.done === "function") {
            chapterPromise.done(afterChapterReady).fail(function () {
                clearPendingSharedView();
            });
        } else {
            afterChapterReady();
        }
    }, 100);
}

function updateURI(chapterIndex, verse) {
    var book = $("#books").val();
    var chap = parseInt(chapterIndex, 10);
    var v = parseInt(verse, 10);
    if (!Number.isFinite(chap) || chap < 0) chap = 0;
    if (!Number.isFinite(v) || v < 1) v = 1;
    var liveLabel = liveVersionLabel();
    document.title = `${book} ${chap + 1}:${v}` + (liveLabel ? " (" + liveLabel + ")" : "");
    window.history.pushState(
        {},
        "Sharing",
        "?view=" + encodeURIComponent(JSON.stringify(buildViewQuery(book, chap, v))) +
            "&highlighted=" + encodeURIComponent(getArrHighlighted())
    );
    //Facebook sharer (without needing to auth your app) does not share parameters or hashes
    //window.open(`https://www.facebook.com/sharer/sharer.php?u=${window.location.href}`)

}

var liveChapterCache = {};
var liveChapterRequest = {};

function liveChapterKey(bookName, chapterIndex) {
    return getLiveVersion() + ":" + bookName + ":" + chapterIndex;
}

function parseEsvChapterText(text) {
    var raw = String(text || "").replace(/\s*\(ESV\)\s*$/g, "");
    var re = /\[(\d+)\]\s*/g;
    var match;
    var last = null;
    var parts = [];
    while ((match = re.exec(raw))) {
        if (last) {
            last.text = raw.slice(last.end, match.index);
            parts.push(last);
        }
        last = { num: parseInt(match[1], 10), end: re.lastIndex };
    }
    if (last) {
        last.text = raw.slice(last.end);
        parts.push(last);
    }
    if (!parts.length) {
        var cleaned = raw.replace(/\s+/g, " ").trim();
        return cleaned ? [cleaned] : [];
    }
    var max = 0;
    var map = {};
    parts.forEach(function (p) {
        if (p.num > max) max = p.num;
        map[p.num] = p.text.replace(/\s+/g, " ").trim();
    });
    var verses = [];
    for (var i = 1; i <= max; i++) verses.push(map[i] || "");
    return verses;
}

function ensureLiveChapter(bookObj, chapterIndex) {
    var dfd = $.Deferred();
    var endpoint = liveVersionEndpoint();
    var label = liveVersionLabel() || "this";
    if (!bookObj || !bookObj.name) {
        dfd.reject({ error: "Choose a book first." });
        return dfd.promise();
    }
    if (!endpoint) {
        dfd.reject({ error: "Could not load this chapter." });
        return dfd.promise();
    }
    var key = liveChapterKey(bookObj.name, chapterIndex);
    if (liveChapterCache[key]) {
        dfd.resolve(liveChapterCache[key]);
        return dfd.promise();
    }
    if (liveChapterRequest[key]) return liveChapterRequest[key];

    liveChapterRequest[key] = dfd.promise();
    $("verses").html("<p class='esv-loading'></p>");
    $("verses .esv-loading").text("Loading " + label + "…");
    $.getJSON(endpoint, { action: "chapter", q: bookObj.name + " " + (chapterIndex + 1) })
        .done(function (data) {
            if (data && data.error) {
                dfd.reject(data);
                return;
            }
            var verses = data && data.verses;
            if (!verses || !verses.length) {
                verses = parseEsvChapterText(data && data.text);
            }
            liveChapterCache[key] = verses;
            if (bookObj.chapters) bookObj.chapters[chapterIndex] = verses;
            dfd.resolve(verses);
        })
        .fail(function (xhr) {
            var data = xhr.responseJSON || {};
            dfd.reject({ error: data.error || ("Could not load this " + label + " chapter.") });
        })
        .always(function () {
            delete liveChapterRequest[key];
        });
    return liveChapterRequest[key];
}

function escapeVerseHtml(text) {
    return $("<div/>").text(text == null ? "" : String(text)).html();
}

function renderChapterVerses(chapterIndex, verses, initialVerse) {
    verses = verses || [];
    var html = "";
    for (var i = 0; i < verses.length; i++) {
        var verse = escapeVerseHtml(verses[i]);
        html += `<a href="javascript:void(0)" data-ref="${i+1}" onclick="$(this).toggleClass('highlighted'); /* persistTooltip(event);*/ updateURI(${chapterIndex}, ${i+1}); setTimeout(function() { removeTooltip(${i+1}); }, 500);" data-toggle="tooltip" title="${book.name} ${chapterIndex + 1}:${i+1}">${verse} </a>`;
    }
    if (liveVersionLabel()) {
        html += '<span class="esv-mark">(' + liveVersionLabel() + ')</span>';
    }
    html += `<br><div id="info-btns" style="position:absolute; bottom:2.5px; right: 10.5px;"><span class='fa fa-bookmark' onclick='bookmarkOrShare();' style='cursor:pointer;'></span>&nbsp;&nbsp;&nbsp;&nbsp;<span class='fa fa-share' onclick='bookmarkOrShare();' style='cursor:pointer;'></span></div>`;

    $("verses").html(html);

    if (
        pendingSharedView &&
        pendingSharedView.chapterIndex === chapterIndex &&
        pendingSharedView.highlighted &&
        pendingSharedView.highlighted.length
    ) {
        applyVerseHighlights(pendingSharedView.highlighted);
    }

    $('[data-toggle="tooltip"]')
        .tooltip({
            placement: "bottom",
            effect: "slide",
            content: "loading...",
            open: function (event, ui) {
                $(ui.tooltip).appendTo(this);
            }
        });

    $("#slider").css("display", "block");
    slider(verses.length, initialVerse);

    if (!pendingSharedView) {
        updateURI(chapterIndex, initialVerse);
    }

    if (typeof showChapterStudy === "function") {
        showChapterStudy(chapterIndex + 1);
    }

    updateNextReadingNav();
}

function showChapter(override, startVerse) {
    var chapter = typeof override !== "undefined" ? override : event.target.innerText;
    chapter = parseInt(chapter) ? parseInt(chapter) : 0;
    if (chapter === 0) return $.Deferred().resolve().promise();
    chapter--;

    var initialVerse = parseInt(startVerse, 10);
    if (!Number.isFinite(initialVerse) || initialVerse < 1) initialVerse = 1;

    if (liveVersionEndpoint()) {
        var liveLabel = liveVersionLabel() || "this";
        return ensureLiveChapter(window.book, chapter).done(function (verses) {
            renderChapterVerses(chapter, verses, initialVerse);
        }).fail(function (err) {
            var msg = (err && err.error) ? err.error : ("Could not load this " + liveLabel + " chapter.");
            $("verses").html("<p class='esv-loading'></p>");
            $("verses .esv-loading").text(msg);
        });
    }

    renderChapterVerses(chapter, book.chapters[chapter], initialVerse);
    return $.Deferred().resolve().promise();
}

function clearNextReadingNav() {
    var $nav = $("#next-reading");
    if (!$nav.length) return;
    $nav.attr("hidden", true).empty();
}

function updateNextReadingNav() {
    var $nav = $("#next-reading");
    if (!$nav.length) return;

    var currentBook = window.book;
    if (!currentBook || !currentBook.chapters || !currentBook.chapters.length) {
        clearNextReadingNav();
        return;
    }

    var chapterNum = parseInt($("chapters a.active").text(), 10) || 0;
    var totalChapters = currentBook.chapters.length;

    if (chapterNum > 0 && chapterNum < totalChapters) {
        var nextChap = chapterNum + 1;
        $nav.removeAttr("hidden").html(
            '<a href="#" class="next-reading-link" onclick="goNextChapter(); return false;">' +
            'Next chapter <span class="next-reading-meta">' + nextChap + '</span>' +
            ' <span class="next-reading-arrow" aria-hidden="true">&rsaquo;</span></a>'
        );
        return;
    }

    var $books = $("#books");
    if (!$books.length || !$books[0]) {
        clearNextReadingNav();
        return;
    }

    var selectedIndex = $books[0].selectedIndex;
    var optionCount = $books.find("option").length;
    if (selectedIndex >= 0 && selectedIndex + 1 < optionCount) {
        var nextBookName = $books.find("option").eq(selectedIndex + 1).text();
        $nav.removeAttr("hidden").html(
            '<a href="#" class="next-reading-link" onclick="goNextBookFromReading(); return false;">' +
            'Next book <span class="next-reading-meta">' + nextBookName + '</span>' +
            ' <span class="next-reading-arrow" aria-hidden="true">&rsaquo;</span></a>'
        );
        return;
    }

    clearNextReadingNav();
}

function scrollToFirstVerse() {
    var $verse = $("verses a[data-ref='1']");
    if (!$verse.length) $verse = $("verses a").first();
    if ($verse.length) scrollVerseBelowReadingTools($verse);
}

function goNextChapter() {
    var $next = $("chapters a.active").next("a");
    if (!$next.length) return;
    selectChapterFromNav($next.text(), $next);
    scrollToFirstVerse();
}

function goNextBookFromReading() {
    var $books = $("#books");
    if (!$books.length || !$books[0]) return;
    var selectedIndex = $books[0].selectedIndex;
    var optionCount = $books.find("option").length;
    if (selectedIndex + 1 >= optionCount) return;
    changeBook(selectedIndex + 1);
    scrollToFirstVerse();
}

function persistTooltip() {
    $(event.target).unbind();
    if($(".tooltip-inner").last().find(".fa-times").length===0)
        $(".tooltip-inner").last().prepend("<span class='fa fa-times' style='cursor:pointer;' onclick='$(this).next().click();'></span>&nbsp;");
    // var $tooltip = $(event.target).next(".tooltip").clone();
    // $(event.target).insertAfter($tooltip);
}

function removeTooltip(verseNum) {
    // debugger;
    var $verseLink = $(`verses [data-ref=${verseNum}]`);
    $verseLink.next(".tooltip").remove();
    $("[data-toggle='toolbar']").tooltip();
}

function togglePlayModes() {
    $("#speed-modes-wrapper .btnx").on("click", ()=> { 
        if($("#speed-modes").css("display")==="none") {
            $("#speed-modes").css("display", "inline-block");
            $("#speed-modes-wrapper").css("border", "1px solid black");
            $("#speed-modes-wrapper").css("border-radius", "3px");
            $("#help-read-text-btn").css("display", "none");
        } else {
            $("#speed-modes").css("display", "none");
            $("#speed-modes-wrapper").css("border", "");
            $("#help-read-text-btn").css("display", "inline");
        }
    });
}

$(function() {
        openSharedViewFromUrl();
})

function finishSearchEvent(event) {
    if (event !== undefined) {
        event.stopPropagation();
        event.preventDefault();
    }
    return false;
}

function renderSearchResults(results) {
    window.results = results;

    const $resultsContainer = $("results");
    $resultsContainer.html("");
    $resultsContainer.append($("<h3></h3>").text("Search Results"));
    $resultsContainer.append($("<br/>"));
    var $results = $("<table id='results'></table>");

    results.forEach((result, i) => {
        var $tr = $("<tr/>");
        var $tdRef = $("<td/>");
        var $tdContent = $("<td class='verse'><a/></td>");
        $tdRef.addClass("book-name")
            .text(`${result.bookName} ${result.chapterIndex + 1}:${result.verseIndex + 1}`)
            .on("click", (event) => { let $el = $(event.target); $el.next().find("a").addClass("active"); });
        $tdContent
            .find("a")
            .text(result.verse)
            .attr("data-result-index", i)
            .on("click", (event) => {
                $("#scroll-back-down").removeClass("hidden");
                saveScrollPosition(event);
                search2doUserInteraction(event);
                searchMarkResultForHistory(event);
                event.stopPropagation(event);
                event.preventDefault(event);
                return false;
            });
        $tr.append($tdRef);
        $tr.append($tdContent);
        $results.append($tr);
    });

    $resultsContainer.append($results);
    $("html, body").animate({ scrollTop: $("results").offset().top });
}

function resolveEsvBookName(raw) {
    var q = String(raw || "").replace(/\s+/g, " ").trim();
    if (/^Psalm$/i.test(q)) q = "Psalms";
    if (/^Song of Songs$/i.test(q)) q = "Song of Solomon";
    var books = window.bible && window.bible.books ? window.bible.books : [];
    for (var i = 0; i < books.length; i++) {
        if (books[i].name.toLowerCase() === q.toLowerCase()) return books[i].name;
    }
    return q;
}

function parseEsvSearchReference(ref) {
    var m = String(ref || "").trim().match(/^(.*?)\s+(\d+):(\d+)\s*$/);
    if (!m) return null;
    return {
        bookName: resolveEsvBookName(m[1]),
        chapterIndex: parseInt(m[2], 10) - 1,
        verseIndex: parseInt(m[3], 10) - 1
    };
}

function searchLive(searchTerm, event) {
    var $resultsContainer = $("results");
    var endpoint = liveVersionEndpoint();
    var label = liveVersionLabel() || "Bible";
    $resultsContainer.html("");
    $resultsContainer.append($("<h3></h3>").text("Search Results"));
    $resultsContainer.append($("<p class='esv-loading'></p>").text("Searching " + label + "…"));
    $("html, body").animate({ scrollTop: $("results").offset().top });
    $.getJSON(endpoint, { action: "search", q: searchTerm })
        .done(function (data) {
            if (data && data.error) {
                $resultsContainer.find(".esv-loading").text(data.error);
                return;
            }
            var results = (data.results || []).map(function (hit) {
                var parsed = parseEsvSearchReference(hit.reference);
                return {
                    bookName: parsed ? parsed.bookName : hit.reference,
                    chapterIndex: parsed ? parsed.chapterIndex : 0,
                    verseIndex: parsed ? parsed.verseIndex : 0,
                    verse: hit.content || ""
                };
            });
            renderSearchResults(results);
        })
        .fail(function (xhr) {
            var data = xhr.responseJSON || {};
            $resultsContainer.find(".esv-loading").text(data.error || (label + " search failed."));
        });
    return finishSearchEvent(event);
}

function search(event) {
    hideBookSuggest();
    var results = [],
        searchTerm = $("#search").val();

    if (searchTerm.length === 0) {
        return finishSearchEvent(event);
    }

    if (typeof bible.books === "undefined") {
        alert("Error: Please wait.");
        return false;
    }

    if (liveVersionEndpoint()) {
        return searchLive($.trim(searchTerm), event);
    }

    searchTerm = searchTerm.toLowerCase();

    bible.books.forEach((book, bookIndex) => {
        var books = bible.books,
            book = books[bookIndex],
            bookName = book.name,
            chapters = book.chapters;

        chapters.forEach((chapter, chapterIndex) => {
            var verses = chapter;
            verses.forEach((verse, verseIndex) => {
                if (verse.toLowerCase().indexOf(searchTerm) !== -1) {
                    results.push({
                        "bookName": bookName,
                        "chapterIndex": chapterIndex,
                        "verseIndex": verseIndex,
                        "verse": verse
                    });
                }
            });
        });
    });

    renderSearchResults(results);
    return finishSearchEvent(event);
}

function getRandomVerse() {
    // Get random contexts
    var book = bible.books[getRandomIndex(bible.books.length)];
    var chapterIndex = getRandomIndex(book.chapters.length);
    var chapter = book.chapters[chapterIndex];
    var verseIndex = getRandomIndex(chapter.length);
    //var verse = chapter[getRandomIndex(chapter.length)];
    var bookName = book.name;

    doUserInteractions(bookName, chapterIndex, verseIndex + 1);
} // getRandomVerse

function getNextBook() {
    let $selected = $("#books option:selected"),
        $next = $selected.next("option"); 
        
    if($next.length) { 
        $selected.attr("selected", false); 
        $next.attr("selected", true); 
    }
    $("#books").trigger("change"); // so the rest of the page changes as if the user had changed the book
    let $firstChapter = $("chapters a:first-child()");
    if($firstChapter.length)
        $firstChapter.click();
} // getNextBook

function scrollVerseBelowReadingTools($verse, margin) {
    var el = $verse && $verse.length ? $verse[0] : null;
    if (!el) return;
    var gap = typeof margin === "number" ? margin : 12;
    var $root = $(document.scrollingElement || "html,body");

    function headerOffset() {
        var sticky = document.getElementById("reading-tools");
        if (!sticky) return 80;
        var rect = sticky.getBoundingClientRect();
        // Already pinned to the top: sit just under the live overlay.
        if (rect.top <= 1) return Math.max(rect.bottom, rect.height) + gap;
        // Still in document flow (below study panels). Reserve its height as
        // if it will stick, so the verse lands in the viewport instead of
        // only nudging a few pixels relative to the in-flow bar.
        return rect.height + gap;
    }

    function align() {
        if (!el.isConnected) return;
        var delta = el.getBoundingClientRect().top - headerOffset();
        if (Math.abs(delta) < 2) return;
        $root.stop(true).animate({ scrollTop: $root.scrollTop() + delta }, 280);
    }

    requestAnimationFrame(function () {
        requestAnimationFrame(function () {
            align();
            // Sticky bar height can change once the verse slider docks in it.
            setTimeout(align, 320);
            setTimeout(align, 900);
        });
    });
}

function scrollToElement($verse, offset) {
    var clearance = typeof offset === "number" ? offset : 50;
    $('html,body').animate({
        scrollTop: $verse.offset().top - clearance
    });
}

function getRandomIndex(count) {
    return Math.floor(Math.random() * (count));
}

function slider(max, startVerse) {
    var handle = $( "#custom-handle" );
    var $slider = $( "#slider" );
    var initial = parseInt(startVerse, 10);
    if (!Number.isFinite(initial) || initial < 1) initial = 1;
    if (initial > max) initial = max;
    var sliderOpts = {
        min: 1,
        max: max + 1,
        value: initial,
        slide: function( event, ui ) {
            handle.text( ui.value );
        },
        stop: function( event, ui ) {
            var verse = ui.value,
                $a = $("verses a").eq(verse-1);
            $a.addClass("highlighted");
            scrollToElement($a);
        }
    };

    if ($slider.hasClass("ui-slider")) {
        $slider.slider("option", "max", max + 1);
        $slider.slider("option", "value", initial);
        handle.text(initial);
    } else {
        $slider.slider($.extend({}, sliderOpts, {
            create: function() {
                handle.text(initial);
            }
        }));
    }

    if (typeof syncAudioVerseSlider === "function") {
        syncAudioVerseSlider(max, initial);
    }
}

function setSearchBarOpen(open) {
    var $bar = $("#search-toolbar");
    if (!$bar.length) return;
    $bar.toggleClass("is-open", !!open);
    $("#search-toggle").attr("aria-expanded", open ? "true" : "false");
    if (open) {
        setTimeout(function () {
            $("#search").trigger("focus");
        }, 280);
    } else {
        hideBookSuggest();
    }
}

function toggleSearchBar() {
    setSearchBarOpen(!$("#search-toolbar").hasClass("is-open"));
}

var searchBookSuggestIndex = -1;
var SEARCH_BOOK_SUGGEST_MAX = 8;
var searchBookSuggestPaused = false;

function normBookQuery(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

function levenshtein(a, b) {
    var m = a.length;
    var n = b.length;
    var i;
    var j;
    if (a === b) return 0;
    if (!m) return n;
    if (!n) return m;
    if (Math.abs(m - n) > 2) return 3;
    var v0 = new Array(n + 1);
    var v1 = new Array(n + 1);
    for (j = 0; j <= n; j++) v0[j] = j;
    for (i = 0; i < m; i++) {
        v1[0] = i + 1;
        for (j = 0; j < n; j++) {
            var cost = a.charAt(i) === b.charAt(j) ? 0 : 1;
            v1[j + 1] = Math.min(v1[j] + 1, v0[j + 1] + 1, v0[j] + cost);
        }
        for (j = 0; j <= n; j++) v0[j] = v1[j];
    }
    return v1[n];
}

function getBibleBooks() {
    var books = [];
    if (!window.bible || !window.bible.books) return books;
    for (var i = 0; i < window.bible.books.length; i++) {
        var b = window.bible.books[i];
        if (b && b.name) books.push({ name: b.name, abbrev: b.abbrev || "" });
    }
    return books;
}

function bookMatchQueries(raw) {
    var q = normBookQuery(raw);
    var queries = [];
    if (q) queries.push(q);
    var m = q.match(/^(.*?)(?:\s+\d+.*)$/);
    if (m && m[1] && m[1] !== q) queries.push(m[1]);
    return queries;
}

function scoreBookName(book, q) {
    var n = normBookQuery(book.name);
    if (!q || !n) return 0;
    if (n === q) return 400;
    var abbrev = normBookQuery(book.abbrev);
    if (abbrev && abbrev === q) return 350;
    var nCompact = n.replace(/ /g, "");
    var qCompact = q.replace(/ /g, "");
    if (n.indexOf(q) === 0) return 300 + Math.min(q.length, 40);
    if (nCompact.indexOf(qCompact) === 0) return 280 + Math.min(qCompact.length, 40);
    var words = n.split(" ");
    var i;
    for (i = 0; i < words.length; i++) {
        if (words[i].indexOf(q) === 0) return 240 + Math.min(q.length, 40);
    }
    if (abbrev && q.length >= 2 && abbrev.indexOf(q) === 0) return 260;
    if (n.indexOf(q) !== -1) return 200;
    if (nCompact.indexOf(qCompact) !== -1) return 180;
    if (q.length < 3) return 0;
    var maxD = q.length >= 6 ? 2 : 1;
    var last = words[words.length - 1];
    var d = levenshtein(n, q);
    if (d <= maxD) return 120 - d;
    d = levenshtein(last, q);
    if (d <= maxD) return 110 - d;
    d = levenshtein(nCompact, qCompact);
    if (d <= maxD) return 100 - d;
    return 0;
}

function matchBooksForQuery(raw) {
    var queries = bookMatchQueries(raw);
    if (!queries.length) return [];
    var books = getBibleBooks();
    var scored = [];
    var i;
    var j;
    for (i = 0; i < books.length; i++) {
        var best = 0;
        for (j = 0; j < queries.length; j++) {
            var s = scoreBookName(books[i], queries[j]);
            if (s > best) best = s;
        }
        if (best > 0) scored.push({ name: books[i].name, score: best });
    }
    scored.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.name.length - b.name.length;
    });
    var out = [];
    for (i = 0; i < scored.length && out.length < SEARCH_BOOK_SUGGEST_MAX; i++) {
        out.push(scored[i].name);
    }
    return out;
}

function hideBookSuggest() {
    $("#search-book-suggest").attr("hidden", true).empty();
    $("#search-toolbar").removeClass("has-book-suggest");
    $("#search").attr("aria-expanded", "false").removeAttr("aria-activedescendant");
    searchBookSuggestIndex = -1;
}

function renderBookSuggest(query) {
    if (searchBookSuggestPaused) {
        hideBookSuggest();
        return;
    }
    var matches = matchBooksForQuery(query);
    var $box = $("#search-book-suggest");
    if (!matches.length) {
        hideBookSuggest();
        return;
    }
    $box.empty().append($('<div class="search-book-suggest-head"/>').text("Open book:"));
    matches.forEach(function (name, i) {
        $box.append(
            $('<button type="button" class="search-book-suggest-item" role="option"/>')
                .attr("id", "search-book-opt-" + i)
                .attr("data-book", name)
                .text(name)
        );
    });
    $box.append(
        $('<button type="button" class="search-book-suggest-note"/>')
            .text("Or you can search passages")
    );
    $box.removeAttr("hidden");
    $("#search-toolbar").addClass("has-book-suggest");
    $("#search").attr("aria-expanded", "true");
    searchBookSuggestIndex = -1;
}

function pauseBookSuggest() {
    searchBookSuggestPaused = true;
    hideBookSuggest();
}

function resumeBookSuggest() {
    if (!searchBookSuggestPaused) return;
    searchBookSuggestPaused = false;
    renderBookSuggest($("#search").val());
}

function setActiveBookSuggest(index) {
    var $items = $("#search-book-suggest .search-book-suggest-item");
    if (!$items.length) return;
    if (index < 0) index = 0;
    if (index >= $items.length) index = $items.length - 1;
    searchBookSuggestIndex = index;
    $items.removeClass("is-active");
    var $item = $items.eq(index).addClass("is-active");
    $("#search").attr("aria-activedescendant", $item.attr("id"));
}

function openBookFromSearch(bookName) {
    if (!bookName) return;
    hideBookSuggest();
    $("#search").val("");
    setSearchBarOpen(false);
    doUserInteractions(bookName, 0, 1);
}

function searchMarkResultForHistory(event) {
    // $("#results .verse .active").removeClass("active"); // erase all previously clicked search hx
    $(event.target).addClass("active"); // add to search hx
}

function search2doUserInteraction() {
    var i = $(event.target).data("result-index"),
        result = results[i];

    doUserInteractions(result.bookName, result.chapterIndex, result.verseIndex + 1);

    event.preventDefault();
    event.stopPropagation();
    return false;
}

function getCurrentBibleVersionLabel() {
    var $ver = $("bibles a.active");
    if (!$ver.length) return "";
    var abbrev = $.trim($ver.text() || "");
    var name = $.trim($ver.attr("aria-label") || $ver.data("tip") || "");
    if (!abbrev) return "";
    if (name && name.toLowerCase() !== abbrev.toLowerCase()) {
        return abbrev + " (" + name + ")";
    }
    return abbrev;
}

function getAiBibleVersionPrompt() {
    var version = getCurrentBibleVersionLabel();
    if (!version) return "";
    return " The user is currently reading the " + version + ". When quoting or generating verse text, use that translation's wording and language style.";
}

function getAiBrowseBibleLinkContext() {
    return (
        "When linking to this Bible reader, use URLs like " +
        "https://wengindustries.com/app/sp/Bible/?view={\"v\":2,\"book\":\"Matthew\",\"chapter\":\"14\",\"verse\":\"22\"}&highlighted=[22,23,24,25,26,27,28,29,30,31,32,33]# " +
        "where view is JSON with v:2, book (full name), chapter (human chapter number), verse (starting verse to scroll to), and highlighted is a JSON array of 1-based verse numbers to highlight in that chapter. " +
        "Always set verse to the first verse the reader should scroll to (usually the first highlighted verse). URL-encode the view and highlighted query values."
    );
}

function buildAiBrowseReferenceUrl(reference) {
    var context =
        getAiBrowseBibleLinkContext() +
        " Correct and standardize this Bible reference (fix spelling, book names, and formatting). Show the cleaned reference, confirm the passage, and rewrite a ready-to-open link to our Bible reader using the exact v:2 URL format above (human chapter and verse numbers, full book name, highlighted array for the full passage range). Do not use 0-based chapter indexes. Do not omit the highlighted array when the passage spans multiple verses." +
        getAiBibleVersionPrompt();
    var query = reference + "\n\n" + context;
    return "https://chatgpt.com/?q=" + encodeURIComponent(query);
}

function buildAiBrowseQuestionUrl(question) {
    var context =
        getAiBrowseBibleLinkContext() +
        " Answer this Bible question or help me find the passage described. List the most relevant passage(s) with brief context, and provide a ready-to-open link to our Bible reader for each reference." +
        getAiBibleVersionPrompt();
    var query = question + "\n\n" + context;
    return "https://chatgpt.com/?q=" + encodeURIComponent(query);
}

function getActiveAiBrowseInput() {
    return $("#ai-browse-panel-question").hasClass("hidden")
        ? $("#ai-browse-reference-input")
        : $("#ai-browse-question-input");
}

function focusAiBrowseInput(select) {
    setTimeout(function () {
        var $input = getActiveAiBrowseInput();
        $input.trigger("focus");
        if (select) $input.select();
    }, 30);
}

function setAiBrowseTab(tab) {
    var isReference = tab !== "question";
    var $referenceTab = $("#ai-browse-tab-reference");
    var $questionTab = $("#ai-browse-tab-question");
    var $referencePanel = $("#ai-browse-panel-reference");
    var $questionPanel = $("#ai-browse-panel-question");

    $referenceTab.toggleClass("is-active", isReference).attr({ "aria-selected": isReference, tabindex: isReference ? 0 : -1 });
    $questionTab.toggleClass("is-active", !isReference).attr({ "aria-selected": !isReference, tabindex: isReference ? -1 : 0 });
    $referencePanel.toggleClass("hidden", !isReference).prop("hidden", !isReference);
    $questionPanel.toggleClass("hidden", isReference).prop("hidden", isReference);
}

function openAiBrowseModal() {
    var $modal = $("#ai-browse-modal");
    if (!$modal.length) return;
    setAiBrowseTab("reference");
    $modal.removeClass("hidden").removeAttr("hidden");
    $("#ai-browse-btn").addClass("is-open").attr("aria-expanded", "true");
    focusAiBrowseInput(true);
}

function closeAiBrowseModal() {
    var $modal = $("#ai-browse-modal");
    if (!$modal.length) return;
    $modal.addClass("hidden").attr("hidden", true);
    $("#ai-browse-btn").removeClass("is-open").attr("aria-expanded", "false");
}

function submitAiBrowseReference(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    var reference = $.trim($("#ai-browse-reference-input").val() || "");
    if (!reference) {
        $("#ai-browse-reference-input").trigger("focus");
        return false;
    }
    var url = buildAiBrowseReferenceUrl(reference);
    closeAiBrowseModal();
    window.open(url, "_blank", "noopener,noreferrer");
    return false;
}

function submitAiBrowseQuestion(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    var question = $.trim($("#ai-browse-question-input").val() || "");
    if (!question) {
        $("#ai-browse-question-input").trigger("focus");
        return false;
    }
    var url = buildAiBrowseQuestionUrl(question);
    closeAiBrowseModal();
    window.open(url, "_blank", "noopener,noreferrer");
    return false;
}

$(function() {
    window.bible = {};
    window.book = {};
    var bibleSwitcherCollapsed = false;
    try { bibleSwitcherCollapsed = localStorage.getItem("bibleSwitcherCollapsed") === "1"; } catch (e) { /* ignore */ }
    setBibleSwitcherCollapsed(bibleSwitcherCollapsed, false);
    $("#bible-switcher-toggle").on("click", function () {
        setBibleSwitcherCollapsed(!$("bibles").hasClass("is-collapsed"), true);
    });
    $(function() {
        selectBible($("bibles .active"));
    });
    
    $("#books").on("change", (event, target) => {
        var bookOption = ($.trim($("#books option:selected").text()) || "");
        var bookMatched = bible.books.filter(book=>book.name===bookOption);
        var chaptersCounted = 0;
        if(bookMatched.length>0) {
            window.book = bookMatched[0];
            chaptersCounted = book.chapters.length;
        } else {
            window.book = {};
            $("verses").html("");
            clearNextReadingNav();
            $("#slider").css("display", "none");
            if (typeof syncAudioVerseSlider === "function") syncAudioVerseSlider(0);
            if (typeof setAudioVersePanelOpen === "function") setAudioVersePanelOpen(false);
        }

        // Load chapter navigation
        listChapters(chaptersCounted);

        // Load synopsis
        showSynopsis();

        // Open chapter 1, verse 1 — or the same place after a version switch
        if (chaptersCounted > 0) {
            var restore = pendingBibleRestore;
            pendingBibleRestore = null;
            if (restore && restore.book === bookOption) {
                applyReadingPlace(restore);
            } else if (pendingSharedView && bookMatchesPendingSharedView(bookOption)) {
                // Shared ?view= link — doUserInteractions opens the target chapter/verse.
            } else {
                var $firstChapter = $("chapters a").first();
                $("chapters .active").removeClass("active");
                $firstChapter.addClass("active");
                showChapter($firstChapter.text());
                if ($("#slider").hasClass("ui-slider")) {
                    $("#slider").slider("option", "value", 1);
                    $("#custom-handle").text(1);
                }
            }
        } else {
            pendingBibleRestore = null;
        }
    });

    $("[data-toggle='toolbar']").tooltip();

    $("#search-form").on("submit", search);

    $("#search-toggle").on("click", function (e) {
        e.preventDefault();
        toggleSearchBar();
    });
    $("#search-go").on("click", function (e) {
        e.preventDefault();
        $("#search-form").trigger("submit");
    });
    $("#search").on("input", function () {
        renderBookSuggest($(this).val());
    }).on("mousedown", function () {
        resumeBookSuggest();
    }).on("keydown", function (e) {
        var $items = $("#search-book-suggest .search-book-suggest-item");
        var listOpen = $items.length && !$("#search-book-suggest").is("[hidden]");
        if (!listOpen) return;
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveBookSuggest(searchBookSuggestIndex + 1);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveBookSuggest(searchBookSuggestIndex < 0 ? $items.length - 1 : searchBookSuggestIndex - 1);
        } else if (e.key === "Enter") {
            if (searchBookSuggestIndex >= 0) {
                e.preventDefault();
                openBookFromSearch($items.eq(searchBookSuggestIndex).attr("data-book"));
            }
        } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            hideBookSuggest();
        }
    });
    $(document).on("mousedown", ".search-book-suggest-item", function (e) {
        e.preventDefault();
        openBookFromSearch($(this).attr("data-book"));
    });
    $(document).on("mousedown", ".search-book-suggest-note", function (e) {
        e.preventDefault();
        pauseBookSuggest();
    });
    $(document).on("mousedown", function (e) {
        if ($(e.target).closest("#search-toolbar").length) return;
        hideBookSuggest();
        if (!$("#search-toolbar").hasClass("is-open")) return;
        if ($.trim($("#search").val() || "")) return;
        setSearchBarOpen(false);
    });
    $(document).on("keydown.searchbar", function (e) {
        if (e.key !== "Escape") return;
        if (!$("#search-toolbar").hasClass("is-open")) return;
        if (!$("#topics-modal").hasClass("hidden")) return;
        if (!$("#ai-browse-modal").hasClass("hidden")) return;
        if (!$("#esv-copyright-modal").hasClass("hidden")) return;
        if (!$("#nlt-copyright-modal").hasClass("hidden")) return;
        if (!$("#bible-info-modal").hasClass("hidden")) return;
        setSearchBarOpen(false);
    });

    $("#ai-browse-btn").on("click", function (e) {
        e.preventDefault();
        openAiBrowseModal();
    });
    $("#ai-browse-tab-reference").on("click", function (e) {
        e.preventDefault();
        setAiBrowseTab("reference");
        focusAiBrowseInput(false);
    });
    $("#ai-browse-tab-question").on("click", function (e) {
        e.preventDefault();
        setAiBrowseTab("question");
        focusAiBrowseInput(false);
    });
    $("#ai-browse-reference-form").on("submit", submitAiBrowseReference);
    $("#ai-browse-question-form").on("submit", submitAiBrowseQuestion);
    $(document).on("click", "[data-ai-dismiss]", function (e) {
        e.preventDefault();
        closeAiBrowseModal();
    });
    $(document).on("keydown", function (e) {
        if (e.key === "Escape" && !$("#bible-info-modal").hasClass("hidden")) {
            closeBibleInfoModal();
            return;
        }
        if (e.key === "Escape" && !$("#esv-copyright-modal").hasClass("hidden")) {
            closeEsvCopyrightModal();
            return;
        }
        if (e.key === "Escape" && !$("#nlt-copyright-modal").hasClass("hidden")) {
            closeNltCopyrightModal();
            return;
        }
        if (e.key === "Escape" && !$("#ai-browse-modal").hasClass("hidden")) {
            closeAiBrowseModal();
        }
    });

    $("#esv-copyright-btn").on("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        openEsvCopyrightModal();
    });
    $(document).on("click", "[data-esv-copyright-dismiss]", function (e) {
        e.preventDefault();
        closeEsvCopyrightModal();
    });
    $("#nlt-copyright-btn").on("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        openNltCopyrightModal();
    });
    $(document).on("click", "[data-nlt-copyright-dismiss]", function (e) {
        e.preventDefault();
        closeNltCopyrightModal();
    });
    $("#bible-info-btn").on("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        openBibleInfoModal();
    });
    $(document).on("click", "[data-bible-info-dismiss]", function (e) {
        e.preventDefault();
        closeBibleInfoModal();
    });
    
});
function saveScrollPosition(){
    window.scrollPosition = $(window).scrollTop();
}

function restoreScrollPosition(){
    $(window).scrollTop(window.scrollPosition);
}
window.scrollPosition = 0;

function prevBook() {
    let selectedIndex = $("#books")[0].selectedIndex,
        length = $("#books option").length;

    if(selectedIndex -1 >= 0)
        changeBook(selectedIndex-1);
}

function nextBook() {
    let selectedIndex = $("#books")[0].selectedIndex,
    length = $("#books option").length;

    if(selectedIndex + 1 < length-1)
        changeBook(selectedIndex+1);
}

function changeBook(gotoIndex) {
    $("#books")[0].selectedIndex = gotoIndex;
    $("#books").trigger("change");
}

$(()=>{
    var mc = new Hammer($("#switch-book")[0]);
    mc.on("panleft", (mc)=>{
        mc.preventDefault();
        console.log("Panned left");
    }).on("panright", (mc)=>{
        mc.preventDefault();
        console.log("Panned right");
    });
});
