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

function linkIcon(matchedLink) {
    if (matchedLink.indexOf("youtube.com") > -1 && matchedLink.indexOf("cartoon") > -1)
        return "<span class='icon-play-video'></span>";
    if (matchedLink.indexOf("youtube.com") > -1 && matchedLink.indexOf("sermon") > -1)
        return "<span class='icon-play-video blue'></span>";
    if (matchedLink.indexOf("quizlet.com") > -1)
        return '<span style="margin-right: 1ch;"><img src="img/quizlet.png" style="height:15px; width:15px;"></img></span>';
    if (matchedLink.indexOf("shmoop.com") > -1)
        return '<span class="fa fa-book" style="margin-right: 1ch;"></span>';
    if (matchedLink.indexOf("biblehub.com") > -1)
        return '<span class="fa fa-bookmark" style="margin-right: 1ch;"></span>';
    return '<span class="fa fa-graduation-cap"></span>';
}

function appendStudyLink($host, url, label) {
    var text = label || (url.substr(0, 25) + "...");
    var html = `<p><a target="_blank" href="${url}">${linkIcon(url)}${text}</a></p>`;
    $host.append(html);
}

function pickLinksByHost(links, hostSubstring) {
    return (links || []).filter(function (u) { return u.indexOf(hostSubstring) > -1; });
}

/** Book-level Study panel links: keep YouTube / Quizlet / Shmoop / other guides; drop static BibleHub (chapter panel owns those). */
function bookLevelLinks(links) {
    return (links || []).filter(function (u) {
        return u.indexOf("biblehub.com") === -1;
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

    var entry = findSynopsisEntry(titleMatch);
    var matched = !!entry;
    var matchedSynopsis = entry ? (entry.synopsis || "") : "";
    var matchedLinks = entry && entry.links ? bookLevelLinks(entry.links) : [];

    if (matched) {
        $("summary").css("display", "block");
        $("summary").html("");
        if (matchedSynopsis.length) {
            $("summary").append(`<p id="summary" contenteditable="true" onblur="changedSummary();">${matchedSynopsis}</p>`);
            window.oldSynopsis = matchedSynopsis;
        } else if (matchedLinks.length === 0) {
            // empty
        } else {
            $("summary").append("<p>More info:</p>");
        }

        matchedLinks.forEach(function (matchedLink) {
            appendStudyLink($("summary"), matchedLink);
        });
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
 * Shmoop searches "{book} chapter {n}"; Quizlet uses the book link from synopsis.json.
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
    var hubUrl = bibleHubChapterUrl(titleMatch, n);
    var shmoopUrl = shmoopChapterSearchUrl(titleMatch, n);
    var quizlet = pickLinksByHost(entry.links || [], "quizlet.com");

    $panel.css("display", "block").html("");
    $panel.append(`<p class="chapter-study-ref">${titleMatch} ${n}</p>`);
    appendStudyLink($panel, hubUrl, "BibleHub summary (ch. " + n + ")");
    appendStudyLink($panel, shmoopUrl, "Shmoop: " + titleMatch.toLowerCase() + " chapter " + n);
    quizlet.forEach(function (u) { appendStudyLink($panel, u, "Quizlet"); });
}
