function toggleSpeak() {
    let $verses = $("verses a");
    if($verses.length===0) {
        alert("Oops! There needs to be text for the app to read to you. Select a book and chapter first.");
        return;
    }
    
    var $this = $(event.target); 
    if($this.hasClass('active')) { $('verses').articulate('stop'); $this.removeClass('active') }
    else { $('verses').articulate('speak'); $this.addClass('active') }
}

function setPlayButtonSpeaking(on) {
    var $btn = $("#play-btn");
    if (!$btn.length) return;
    if (on) {
        $btn.addClass("active").removeClass("fa-play").addClass("fa-pause");
    } else {
        $btn.removeClass("active fa-pause").addClass("fa-play");
    }
}

/** Stop any speech and read from verseNum (1-based) through the end of the chapter. */
function speakFromVerse(verseNum) {
    var $all = $("verses a[data-ref]");
    if (!$all.length) {
        alert("Oops! There needs to be text for the app to read to you. Select a book and chapter first.");
        return;
    }

    verseNum = parseInt(verseNum, 10) || 1;
    verseNum = Math.max(1, Math.min(verseNum, $all.length));

    var $from = $all.slice(verseNum - 1);
    var $verse = $all.eq(verseNum - 1);

    // Stop everything currently queued/playing
    $().articulate("stop");
    if (window.speechSynthesis) window.speechSynthesis.cancel();

    if (typeof scrollToElement === "function") scrollToElement($verse);
    else if ($verse.length) {
        $("html,body").animate({ scrollTop: $verse.offset().top - 50 }, 300);
    }

    var book = $("#books").val() || "";
    var chap = $("chapters .active").text() || "";
    $("#now-playing").html("<b>Playing</b> " + book + (chap ? " " + chap : "") + ":" + verseNum).data("idle", false);

    // articulate refuses new speak while speaking; cancel is async in some browsers
    setPlayButtonSpeaking(true);
    setTimeout(function () {
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        $from.articulate("speak");
        setPlayButtonSpeaking(true);
    }, 160);
}

function syncAudioVerseSlider(maxVerses, preferredVerse) {
    var $panel = $("#audio-verse-panel");
    var $slider = $("#audio-verse-slider");
    var $handle = $("#audio-verse-handle");
    if (!$slider.length) return;

    maxVerses = parseInt(maxVerses, 10) || $("verses a[data-ref]").length || 0;
    if (maxVerses < 1) {
        $panel.attr("hidden", true);
        $("body").removeClass("audio-verse-open");
        $("#audio-verse-toggle").attr("aria-expanded", "false");
        if ($slider.hasClass("ui-slider")) {
            try { $slider.slider("destroy"); } catch (e) {}
        }
        return;
    }

    var verse = parseInt(preferredVerse, 10);
    if (!verse || verse < 1) {
        verse = parseInt($("verses a.highlighted").last().attr("data-ref"), 10) || 1;
    }
    verse = Math.max(1, Math.min(verse, maxVerses));

    function updateRefLabel(v) {
        var book = $("#books").val() || "";
        var chap = $("chapters .active").text() || "";
        var ref = (book ? book + " " : "") + (chap ? chap + ":" : "") + v;
        $("#audio-verse-ref").text(ref);
        $handle.text(v);
    }

    if ($slider.hasClass("ui-slider")) {
        $slider.slider("option", "max", maxVerses);
        $slider.slider("option", "value", verse);
        updateRefLabel(verse);
        return;
    }

    $slider.slider({
        min: 1,
        max: maxVerses,
        value: verse,
        create: function () {
            updateRefLabel(verse);
        },
        slide: function (event, ui) {
            updateRefLabel(ui.value);
        },
        stop: function (event, ui) {
            updateRefLabel(ui.value);
            speakFromVerse(ui.value);
        }
    });
}

function setAudioVersePanelOpen(open) {
    var $panel = $("#audio-verse-panel");
    var $toggle = $("#audio-verse-toggle");
    var count = $("verses a[data-ref]").length;
    if (open && count < 1) {
        alert("Oops! Select a book and chapter first.");
        return;
    }
    if (open) {
        $panel.removeAttr("hidden");
        $("body").addClass("audio-verse-open");
        $toggle.attr("aria-expanded", "true");
        syncAudioVerseSlider(count);
    } else {
        $panel.attr("hidden", true);
        $("body").removeClass("audio-verse-open");
        $toggle.attr("aria-expanded", "false");
    }
}

function toggleAudioVersePanel() {
    var open = !$("body").hasClass("audio-verse-open");
    setAudioVersePanelOpen(open);
}

$(function() {
    $().articulate('rate', .7);

    $(document).on("click", "#audio-verse-toggle", function (e) {
        e.preventDefault();
        e.stopPropagation();
        toggleAudioVersePanel();
    });

    $(document).on("click", "#audio-verse-collapse", function (e) {
        e.preventDefault();
        e.stopPropagation();
        setAudioVersePanelOpen(false);
    });
});
