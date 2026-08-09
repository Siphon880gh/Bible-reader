window.synopsisList = [];
window.oldSynopsis = "";

/** BibleHub path slugs (Song of Solomon uses "songs" on biblehub.com). */
window.bibleHubSlugs = {
    "Genesis": "genesis",
    "Exodus": "exodus",
    "Leviticus": "leviticus",
    "LEVITICUS": "leviticus",
    "Numbers": "numbers",
    "NUMBERS": "numbers",
    "Deuteronomy": "deuteronomy",
    "DEUTERONOMY": "deuteronomy",
    "Joshua": "joshua",
    "Judges": "judges",
    "Ruth": "ruth",
    "1 Samuel": "1_samuel",
    "2 Samuel": "2_samuel",
    "1 Kings": "1_kings",
    "2 Kings": "2_kings",
    "1 Chronicles": "1_chronicles",
    "2 Chronicles": "2_chronicles",
    "Ezra": "ezra",
    "Nehemiah": "nehemiah",
    "Esther": "esther",
    "Job": "job",
    "JOB": "job",
    "Psalms": "psalms",
    "Proverbs": "proverbs",
    "Ecclesiastes": "ecclesiastes",
    "ECCLESIASTES": "ecclesiastes",
    "Song of Solomon": "songs",
    "Isaiah": "isaiah",
    "Jeremiah": "jeremiah",
    "Lamentations": "lamentations",
    "Ezekiel": "ezekiel",
    "Daniel": "daniel",
    "Hosea": "hosea",
    "Joel": "joel",
    "Amos": "amos",
    "Obadiah": "obadiah",
    "Jonah": "jonah",
    "Micah": "micah",
    "Nahum": "nahum",
    "Habakkuk": "habakkuk",
    "HABAKKUK": "habakkuk",
    "Zephaniah": "zephaniah",
    "ZEPHANIAH": "zephaniah",
    "Haggai": "haggai",
    "HAGGAI": "haggai",
    "Zechariah": "zechariah",
    "ZECHARIAH": "zechariah",
    "Malachi": "malachi",
    "MALACHI": "malachi",
    "Matthew": "matthew",
    "Mark": "mark",
    "Luke": "luke",
    "John": "john",
    "Acts": "acts",
    "Romans": "romans",
    "1 Corinthians": "1_corinthians",
    "2 Corinthians": "2_corinthians",
    "Galatians": "galatians",
    "Ephesians": "ephesians",
    "Philippians": "philippians",
    "Colossians": "colossians",
    "1 Thessalonians": "1_thessalonians",
    "2 Thessalonians": "2_thessalonians",
    "1 Timothy": "1_timothy",
    "2 Timothy": "2_timothy",
    "Titus": "titus",
    "Philemon": "philemon",
    "Hebrews": "hebrews",
    "James": "james",
    "1 Peter": "1_peter",
    "2 Peter": "2_peter",
    "1 John": "1_john",
    "2 John": "2_john",
    "3 John": "3_john",
    "Jude": "jude",
    "Revelation": "revelation"
};

$(function() {
    // $.ajaxSetup({ cache: false }); // developmental environment
    $.getJSON("Synopsis/synopsis.json").done( (json) => {
        window.synopsisList = json;
    });
});

function changedSummary() {

    if(window.oldSynopsis===$("#summary").text()) {
        return;
    }
    window.oldSynopsis=$("#summary").text();

    var password = prompt("Please enter the password to make changes", "");

    let params = {
        password: password, // brief test
        title: $("#books").val(),
        summary: $("#summary").text(),
    }

    $.get("access.php", params)
     .done((res)=> {
         if(res==="failed") {
            alert("Error: Incorrect password. Not saved.");
         } else {
            // Saved confirmation message
            $("#notify-updated").fadeIn(400);
            setTimeout(()=>{
                $("#notify-updated").fadeOut(400);
            }, 500);

            // Update local copy so can click back and forth without it reverting to an old synopsis
            const titleSelected = $("#books").val();
            var i = synopsisList.findIndex((obj)=> { return obj.titleMatch.match(new RegExp(titleSelected, 'i')); });
            synopsisList[i].synopsis = $("#summary").html();

        } // else
     });
}

function findSynopsisEntry(titleMatch) {
    for (var i = 0; i < window.synopsisList.length; i++) {
        if (window.synopsisList[i].titleMatch.toLowerCase().match(titleMatch.toLowerCase()) !== null) {
            return window.synopsisList[i];
        }
    }
    return null;
}

function bibleHubSlugForBook(titleMatch) {
    if (window.bibleHubSlugs[titleMatch]) {
        return window.bibleHubSlugs[titleMatch];
    }
    var key = Object.keys(window.bibleHubSlugs).find(function (k) {
        return k.toLowerCase() === titleMatch.toLowerCase();
    });
    if (key) return window.bibleHubSlugs[key];
    // Fallback: "1 Corinthians" → "1_corinthians"
    return titleMatch.toLowerCase().replace(/\s+/g, "_");
}

/** Chapter-dynamic BibleHub summary URL, e.g. https://biblehub.com/isaiah/1.htm#summary */
function bibleHubChapterUrl(titleMatch, chapterNum) {
    var slug = bibleHubSlugForBook(titleMatch);
    var n = parseInt(chapterNum, 10) || 1;
    return "https://biblehub.com/" + slug + "/" + n + ".htm#summary";
}

window.studyListView = (function () {
    try { return localStorage.getItem("bibleStudyListView") === "1"; } catch (e) { return false; }
})();
window.bookStudyCollapsed = (function () {
    try { return localStorage.getItem("bibleBookStudyCollapsed") === "1"; } catch (e) { return false; }
})();
window.chapterStudyCollapsed = (function () {
    try { return localStorage.getItem("bibleChapterStudyCollapsed") === "1"; } catch (e) { return false; }
})();
window._lastChapterStudyNum = 1;

function linkIcon(matchedLink) {
    if (matchedLink.indexOf("mTPHF1iDUwA") > -1)
        return "<span class='icon-play-video'></span>";
    if (matchedLink.indexOf("youtube.com") > -1 && matchedLink.indexOf("cartoon") > -1)
        return "<span class='icon-play-video'></span>";
    if (matchedLink.indexOf("youtu.be") > -1 || matchedLink.indexOf("youtube.com") > -1) {
        if (matchedLink.indexOf("sermon") > -1)
            return '<span class="fa fa-volume-up icon-sermon" style="margin-right: 1ch;" title="Sermon"></span>';
        return "<span class='icon-play-video'></span>";
    }
    if (matchedLink.indexOf("quizlet.com") > -1)
        return '<span style="margin-right: 1ch;"><img src="img/quizlet.png" style="height:14px; width:14px; vertical-align:-1px;"></img></span>';
    if (matchedLink.indexOf("shmoop.com") > -1)
        return '<span class="fa fa-book" style="margin-right: 1ch;"></span>';
    if (matchedLink.indexOf("biblehub.com") > -1)
        return '<span class="fa fa-bookmark" style="margin-right: 1ch;"></span>';
    if (matchedLink.indexOf("blueletterbible.org") > -1)
        return '<span class="fa fa-book-open" style="margin-right: 1ch;"></span>';
    return '<span class="fa fa-graduation-cap"></span>';
}

/** Short display name for a study link. */
function studyLinkLabel(url, fallbackLabel) {
    if (fallbackLabel) return fallbackLabel;
    if (url.indexOf("mTPHF1iDUwA") > -1) return "Animated Story of Bible";
    if (url.indexOf("youtube.com") > -1 && url.indexOf("cartoon") > -1) return "Animated Story";
    if (url.indexOf("blueletterbible.org") > -1) return "Blue Letter Bible";
    if (url.indexOf("shmoop.com") > -1) return "Shmoop";
    if (url.indexOf("sparknotes.com") > -1) return "SparkNotes";
    if (url.indexOf("quizlet.com") > -1) return "Quizlet";
    if (url.indexOf("youtube.com") > -1 && url.indexOf("sermon") > -1) return "Sermon";
    if (url.indexOf("biblehub.com") > -1) return "BibleHub";
    if (url.indexOf("cliffsnotes.com") > -1) return "CliffsNotes";
    return (url.substr(0, 25) + "...");
}

/**
 * Explanation column for list view.
 * opts.chapterPanel — chapter Study uses chapter-specific Shmoop / BibleHub copy.
 * opts.chapterNum — active chapter for BibleHub description.
 */
function studyLinkDescription(url, opts) {
    opts = opts || {};
    var n = parseInt(opts.chapterNum, 10) || 1;
    if (url.indexOf("mTPHF1iDUwA") > -1) return "Animated Story of Bible (3 hours 22 mins)";
    if (url.indexOf("blueletterbible.org") > -1) return "Summary of each book";
    if (url.indexOf("youtube.com") > -1 && url.indexOf("cartoon") > -1) return "Animated Story";
    if (url.indexOf("shmoop.com") > -1) {
        if (opts.chapterPanel) return "Shmoop — easy to read chapter summary";
        return "Easy summary";
    }
    if (url.indexOf("sparknotes.com") > -1) return "Deep dive analysis";
    if (url.indexOf("quizlet.com") > -1) return "Get Quizzed";
    if (url.indexOf("youtube.com") > -1 && url.indexOf("sermon") > -1) return "Sermon";
    if (url.indexOf("biblehub.com") > -1) {
        return "BibleHub summary ch." + n + " — passage by passage summary";
    }
    return "Study resource";
}

/** Rank for book Study link order: Animated Story → Shmoop → SparkNotes → Quizlet → Sermon. */
function bookStudyLinkRank(url) {
    if (url.indexOf("youtube.com") > -1 && url.indexOf("cartoon") > -1) return 1;
    if (url.indexOf("shmoop.com") > -1) return 2;
    if (url.indexOf("sparknotes.com") > -1) return 3;
    if (url.indexOf("quizlet.com") > -1) return 4;
    if (url.indexOf("youtube.com") > -1 && url.indexOf("sermon") > -1) return 5;
    return 50;
}

function applyStudyPanelCollapse($host, collapsed) {
    $host.toggleClass("is-collapsed", !!collapsed);
    $host.find(".study-panel-collapse").attr("aria-expanded", collapsed ? "false" : "true");
}

/** Header with collapse control + optional list/compact toggle. Returns the body container for content. */
function beginStudyPanel($host, opts) {
    opts = opts || {};
    var kind = opts.kind === "chapter" ? "chapter" : "book";
    var title = opts.title || (kind === "chapter" ? "Chapter study" : "Study");
    var listOn = !!window.studyListView;
    var collapsed = kind === "chapter" ? !!window.chapterStudyCollapsed : !!window.bookStudyCollapsed;
    var hideListToggle = !!opts.hideListToggle;

    $host.addClass("study-panel");
    var toolsHtml = hideListToggle
        ? ""
        : (`<div class="study-panel-tools">` +
        `<button type="button" class="study-view-toggle${listOn ? " is-on" : ""}" ` +
        `aria-pressed="${listOn ? "true" : "false"}" ` +
        `onclick="toggleStudyListView(); return false;">` +
        `${listOn ? "Compact" : "List"}` +
        `</button></div>`);
    $host.append(
        `<div class="study-panel-head">` +
        `<button type="button" class="study-panel-collapse" aria-expanded="${collapsed ? "false" : "true"}" ` +
        `onclick="toggleStudyPanelCollapse('${kind}'); return false;">` +
        `<span class="study-panel-chevron" aria-hidden="true"></span>` +
        `<span class="study-panel-title">${title}</span>` +
        `</button>` +
        toolsHtml +
        `</div>` +
        `<div class="study-panel-body"></div>`
    );
    applyStudyPanelCollapse($host, collapsed);
    return $host.children(".study-panel-body").last();
}

function beginStudyLinks($host, opts) {
    opts = opts || {};
    var listMode = opts.forceListView ? true : !!window.studyListView;
    if (listMode) {
        $host.append(
            `<div class="study-links study-links--list">` +
            `<div class="study-links-head"><span>Link</span><span>What it does</span></div>` +
            `</div>`
        );
    } else {
        $host.append(`<div class="study-links"></div>`);
    }
    return $host.children(".study-links").last();
}

function appendStudyLink($host, url, label, opts) {
    var listMode = $host.hasClass("study-links--list");
    // List view uses short names; description column carries the detail.
    var text = listMode ? studyLinkLabel(url, null) : studyLinkLabel(url, label);
    var icon = linkIcon(url);
    if (listMode) {
        var desc = studyLinkDescription(url, opts);
        $host.append(
            `<div class="study-link-row">` +
            `<a target="_blank" href="${url}">${icon}${text}</a>` +
            `<span class="study-link-desc">${desc}</span>` +
            `</div>`
        );
        return;
    }
    $host.append(`<p><a target="_blank" href="${url}">${icon}${text}</a></p>`);
}

function toggleStudyListView() {
    window.studyListView = !window.studyListView;
    try {
        localStorage.setItem("bibleStudyListView", window.studyListView ? "1" : "0");
    } catch (e) { /* ignore */ }
    if (!$("#books")[0] || $("#books")[0].selectedIndex === 0) return;
    showSynopsis();
    var chap = parseInt($("chapters .active").text(), 10) || window._lastChapterStudyNum || 1;
    showChapterStudy(chap);
}

function toggleStudyPanelCollapse(kind) {
    if (kind === "chapter") {
        window.chapterStudyCollapsed = !window.chapterStudyCollapsed;
        try {
            localStorage.setItem("bibleChapterStudyCollapsed", window.chapterStudyCollapsed ? "1" : "0");
        } catch (e) { /* ignore */ }
        applyStudyPanelCollapse($("#chapter-study"), window.chapterStudyCollapsed);
        return;
    }
    window.bookStudyCollapsed = !window.bookStudyCollapsed;
    try {
        localStorage.setItem("bibleBookStudyCollapsed", window.bookStudyCollapsed ? "1" : "0");
    } catch (e) { /* ignore */ }
    applyStudyPanelCollapse($("summary"), window.bookStudyCollapsed);
}

function pickLinksByHost(links, hostSubstring) {
    return (links || []).filter(function (u) { return u.indexOf(hostSubstring) > -1; });
}

/** Book-level Study panel links: keep YouTube / Quizlet / Shmoop / other guides; drop static BibleHub (chapter panel owns those). */
function bookLevelLinks(links) {
    return (links || []).filter(function (u) {
        return u.indexOf("biblehub.com") === -1;
    }).sort(function (a, b) {
        return bookStudyLinkRank(a) - bookStudyLinkRank(b);
    });
}

/**
 * Function: showSynopsis
 * Desc: Shows book synopsis + learning links for the selected book
 */
function showSynopsis() {
    var bookIndex = $("#books")[0].selectedIndex;
    var bookSelected = $("#books")[0][bookIndex];
    var titleMatch = $(bookSelected).text();
    var isHomeStudy = !titleMatch || titleMatch === "Choose book" || titleMatch === "Loading Books";

    var entry = findSynopsisEntry(titleMatch);
    var matched = !!entry;
    var matchedSynopsis = entry ? (entry.synopsis || "") : "";
    var matchedLinks = entry && entry.links
        ? (isHomeStudy ? entry.links.slice() : bookLevelLinks(entry.links))
        : [];

    if (matched) {
        $("summary").css("display", "block");
        $("summary").html("");
        var $bookBody = beginStudyPanel($("summary"), {
            kind: "book",
            title: "Study",
            hideListToggle: isHomeStudy
        });
        if (matchedSynopsis.length) {
            if (isHomeStudy) {
                // Home overview image — not editable (no password prompt).
                $bookBody.append(`<div class="home-study-visual">${matchedSynopsis}</div>`);
            } else {
                $bookBody.append(`<p id="summary" contenteditable="true" onblur="changedSummary();">${matchedSynopsis}</p>`);
                window.oldSynopsis = matchedSynopsis;
            }
        } else if (matchedLinks.length === 0) {
            // empty
        } else {
            $bookBody.append("<p>More info:</p>");
        }

        if (matchedLinks.length) {
            var $bookLinks = beginStudyLinks($bookBody, { forceListView: isHomeStudy });
            matchedLinks.forEach(function (matchedLink) {
                appendStudyLink($bookLinks, matchedLink, null, { chapterPanel: false });
            });
        }
    } else {
        $("summary").css("display", "none");
        $("#chapter-study").css("display", "none").html("");
    }
} // showSynopsis

/** Chapter Study Shmoop search, e.g. "numbers chapter 26". */
function shmoopChapterSearchUrl(titleMatch, chapterNum) {
    var n = parseInt(chapterNum, 10) || 1;
    var query = (titleMatch || "").toLowerCase().trim() + " chapter " + n;
    return "https://www.shmoop.com/search/?&query=" + encodeURIComponent(query) + "&start=0&num=10&pageNumber=1";
}

/**
 * Chapter Study panel under the book Study panel.
 * BibleHub URL uses the active chapter number: .../{slug}/{n}.htm#summary
 * Shmoop searches "{book} chapter {n}".
 */
function showChapterStudy(chapterNum) {
    var $panel = $("#chapter-study");
    var bookIndex = $("#books")[0].selectedIndex;
    if (bookIndex === 0) {
        $panel.css("display", "none").html("");
        return;
    }

    var titleMatch = $($("#books")[0][bookIndex]).text();
    var entry = findSynopsisEntry(titleMatch);
    if (!entry || titleMatch === "Choose book") {
        $panel.css("display", "none").html("");
        return;
    }

    var n = parseInt(chapterNum, 10) || 1;
    window._lastChapterStudyNum = n;
    var hubUrl = bibleHubChapterUrl(titleMatch, n);
    var shmoopUrl = shmoopChapterSearchUrl(titleMatch, n);
    var chapOpts = { chapterPanel: true, chapterNum: n };

    $panel.css("display", "block").html("");
    var $chapBody = beginStudyPanel($panel, { kind: "chapter", title: "Chapter study" });
    $chapBody.append(`<p class="chapter-study-ref">${titleMatch} ${n}</p>`);
    var $chapLinks = beginStudyLinks($chapBody);
    appendStudyLink($chapLinks, hubUrl, "BibleHub summary (ch. " + n + ")", chapOpts);
    appendStudyLink($chapLinks, shmoopUrl, "Shmoop: " + titleMatch.toLowerCase() + " chapter " + n, chapOpts);
}
