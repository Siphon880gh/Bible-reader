var BIBLE_VOICE_STORAGE_KEY = "bible.speechVoice";
var bibleSpeechVoiceName = null;

/*
 * Articulate creates SpeechSynthesisUtterance instances internally. Wrapping
 * the browser constructor lets the voice picker work with that legacy plugin
 * while still allowing Browser default to clear a previous selection.
 */
(function installSpeechVoiceHook() {
    if (!window.SpeechSynthesisUtterance || window.__bibleSpeechVoiceHook) return;
    var NativeUtterance = window.SpeechSynthesisUtterance;
    window.SpeechSynthesisUtterance = function (text) {
        var utterance = new NativeUtterance(text);
        var voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
        var voice = voices.filter(function (item) { return item.name === bibleSpeechVoiceName; })[0];
        if (voice) utterance.voice = voice;
        return utterance;
    };
    window.SpeechSynthesisUtterance.prototype = NativeUtterance.prototype;
    window.__bibleSpeechVoiceHook = true;
})();

function readSavedSpeechVoice() {
    try { return localStorage.getItem(BIBLE_VOICE_STORAGE_KEY) || "browser-default"; } catch (e) { return "browser-default"; }
}

function findGoogleUsVoiceName(voices) {
    var i, voice, label;
    for (i = 0; i < voices.length; i++) {
        voice = voices[i];
        label = voice.name + " \u00b7 " + voice.lang;
        if (/google/i.test(label) && /en[-_]US/i.test(label)) return voice.name;
    }
    return null;
}

function saveSpeechVoice(value) {
    try { localStorage.setItem(BIBLE_VOICE_STORAGE_KEY, value); } catch (e) { /* ignore */ }
}

function syncSpeechVoicePicker() {
    var $select = $("#voice-select");
    if (!$select.length || !window.speechSynthesis) return;

    var selected = $select.data("user-selected") ? ($select.val() || "browser-default") : readSavedSpeechVoice();
    var seen = {};
    var voices = window.speechSynthesis.getVoices().filter(function (voice) {
        var key = voice.name + "\u0000" + voice.lang;
        if (seen[key]) return false;
        seen[key] = true;
        return true;
    }).sort(function (a, b) {
        var aLabel = a.name + " \u00b7 " + a.lang;
        var bLabel = b.name + " \u00b7 " + b.lang;
        return aLabel.localeCompare(bLabel, undefined, { sensitivity: "base" });
    });

    $select.empty().append($("<option>", { value: "browser-default", text: "Browser default" }));
    voices.forEach(function (voice) {
        $("<option>", {
            value: voice.name,
            text: voice.name + " \u00b7 " + voice.lang
        }).appendTo($select);
    });

    // Some browsers populate voices only after the voiceschanged event. Keep
    // a saved choice intact while that asynchronous list is still empty.
    if (!voices.length) {
        $select.val("browser-default");
        return;
    }

    if (!$select.data("user-selected") && (selected === "browser-default" || !selected)) {
        selected = findGoogleUsVoiceName(voices) || "browser-default";
    }

    var available = selected === "browser-default" || voices.some(function (voice) { return voice.name === selected; });
    var next = available ? selected : "browser-default";
    $select.val(next);
    bibleSpeechVoiceName = next === "browser-default" ? null : next;
    if (bibleSpeechVoiceName) $().articulate("setVoice", "name", bibleSpeechVoiceName);
    if (!available && selected !== "browser-default") saveSpeechVoice("browser-default");
}

function audioChapterRef(verseNum) {
    var book = $("#books").val() || "";
    var chap = $("chapters .active").text() || "";
    var ref = book + (chap ? " " + chap : "");
    if (verseNum) ref += ":" + verseNum;
    return ref.trim();
}

function setNowPlaying(playing, verseNum) {
    var $label = $("#now-playing");
    if (!$label.length) return;
    var ref = audioChapterRef(verseNum);
    if (playing && ref) {
        $label.html("<b>Playing</b> " + ref).data("idle", false);
    } else if (ref) {
        $label.text(ref).data("idle", true);
    } else {
        $label.text("Listen to this chapter").data("idle", true);
    }
}

function setAudioVolume(percent) {
    percent = parseInt(percent, 10);
    if (isNaN(percent)) percent = 100;
    percent = Math.max(0, Math.min(100, percent));
    var $input = $("#volume");
    $input.val(percent);
    $input.attr({
        "aria-valuenow": percent,
        "aria-valuetext": percent + " percent"
    });
    $("#volume-value").text(percent + "%");
    var $icon = $("#volume-icon");
    $icon.removeClass("fa-volume-up fa-volume-down fa-volume-off");
    if (percent <= 0) $icon.addClass("fa-volume-off");
    else if (percent < 40) $icon.addClass("fa-volume-down");
    else $icon.addClass("fa-volume-up");
    $().articulate("volume", percent / 100);
}

function syncAudioBarExpandState($wrap, open) {
    $wrap.toggleClass("is-open", open);
    $wrap.find("[aria-expanded]").first().attr("aria-expanded", open ? "true" : "false");
    $wrap.find(".ab-expand-panel").each(function () {
        this.inert = !open;
        this.setAttribute("aria-hidden", open ? "false" : "true");
        $(this).toggleClass("open", open);
    });
}

function closeAudioBarExpands(exceptId) {
    $("#voice-wrap, #speed-modes-wrapper, #volume-wrap").each(function () {
        if (exceptId && this.id === exceptId) return;
        syncAudioBarExpandState($(this), false);
    });
}

function toggleAudioBarExpand(id) {
    var $wrap = $("#" + id);
    if (!$wrap.length) return;
    var open = !$wrap.hasClass("is-open");
    closeAudioBarExpands(open ? id : null);
    syncAudioBarExpandState($wrap, open);
    if (open && id === "voice-wrap") {
        setTimeout(function () { $("#voice-select").trigger("focus"); }, 40);
    }
    if (open && id === "volume-wrap") {
        setTimeout(function () { $("#volume").trigger("focus"); }, 40);
    }
}

function setHelpPanelOpen(open) {
    var $panel = $("#help-read-text");
    var $btn = $("#help-read-text-btn");
    if (open) {
        closeAudioBarExpands();
        $panel.removeAttr("hidden");
    } else {
        $panel.attr("hidden", true);
    }
    $btn.attr("aria-expanded", open ? "true" : "false");
}

function initSpeechVoicePicker() {
    var $select = $("#voice-select");
    if (!$select.length || !("speechSynthesis" in window)) {
        $select.closest(".audio-voice-select").attr("hidden", true);
        return;
    }

    $select.val(readSavedSpeechVoice());
    $select.on("change", function () {
        var value = $(this).val() || "browser-default";
        $(this).data("user-selected", true);
        bibleSpeechVoiceName = value === "browser-default" ? null : value;
        if (value === "browser-default") {
            $().articulate("resetVoice");
        } else {
            $().articulate("setVoice", "name", value);
        }
        saveSpeechVoice(value);
        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
            setPlayButtonSpeaking(false);
        }
    });

    syncSpeechVoicePicker();
    if (bibleSpeechVoiceName) $().articulate("setVoice", "name", bibleSpeechVoiceName);
    window.speechSynthesis.addEventListener("voiceschanged", syncSpeechVoicePicker);
}

function syncAudioDockVisibility() {
    var hasVerses = $("verses a[data-ref]").length > 0;
    var $dock = $("#audio-dock");
    if (!$dock.length) return;

    $dock.prop("hidden", !hasVerses);
    if (hasVerses) {
        if ($("#now-playing").data("idle") !== false) setNowPlaying(false);
    } else {
        $("#audio-verse-panel").attr("hidden", true);
        $("body").removeClass("audio-verse-open");
        $("#audio-verse-toggle").attr("aria-expanded", "false");
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        setPlayButtonSpeaking(false);
        setNowPlaying(false);
    }
}

function toggleSpeak() {
    let $verses = $("verses a");
    if($verses.length===0) {
        alert("Oops! There needs to be text for the app to read to you. Select a book and chapter first.");
        return;
    }

    var $this = $("#play-btn");
    if($this.hasClass('active')) {
        $('verses').articulate('stop');
        setPlayButtonSpeaking(false);
        setNowPlaying(false);
    } else {
        $('verses').articulate('speak');
        setPlayButtonSpeaking(true);
        setNowPlaying(true);
    }
}

function setPlayButtonSpeaking(on) {
    var $btn = $("#play-btn");
    if (!$btn.length) return;
    if (on) {
        $btn.addClass("active").removeClass("fa-play").addClass("fa-pause");
        $btn.attr({ "aria-pressed": "true", "aria-label": "Pause reading" });
    } else {
        $btn.removeClass("active fa-pause").addClass("fa-play");
        $btn.attr({ "aria-pressed": "false", "aria-label": "Read the chapter aloud" });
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

    setNowPlaying(true, verseNum);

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
        if (typeof setHelpPanelOpen === "function") setHelpPanelOpen(false);
        closeAudioBarExpands();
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
    $().articulate('rate', 1);
    initSpeechVoicePicker();
    setAudioVolume($("#volume").val() || 100);
    closeAudioBarExpands();
    syncAudioDockVisibility();
    var verses = document.querySelector("verses");
    if (verses && window.MutationObserver) {
        new MutationObserver(syncAudioDockVisibility).observe(verses, {
            childList: true,
            subtree: true
        });
    }

    $(document).on("click", "#audio-verse-toggle", function (e) {
        e.preventDefault();
        e.stopPropagation();
        setHelpPanelOpen(false);
        toggleAudioVersePanel();
    });

    $(document).on("click", "#audio-verse-collapse", function (e) {
        e.preventDefault();
        e.stopPropagation();
        setAudioVersePanelOpen(false);
    });

    $(document).on("click", "#voice-toggle", function (e) {
        e.preventDefault();
        e.stopPropagation();
        setHelpPanelOpen(false);
        toggleAudioBarExpand("voice-wrap");
    });

    $(document).on("click", "#volume-toggle", function (e) {
        e.preventDefault();
        e.stopPropagation();
        setHelpPanelOpen(false);
        toggleAudioBarExpand("volume-wrap");
    });

    $(document).on("input change", "#volume", function () {
        setAudioVolume($(this).val());
    });

    $(document).on("click", "#help-read-text-btn", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var open = $("#help-read-text").attr("hidden") !== undefined;
        if (open) setAudioVersePanelOpen(false);
        setHelpPanelOpen(open);
    });

    $(document).on("click", function (e) {
        if ($(e.target).closest("#voice-wrap, #speed-modes-wrapper, #volume-wrap, #help-read-text, #help-read-text-btn").length) return;
        closeAudioBarExpands();
        setHelpPanelOpen(false);
    });

    $(document).on("keydown", function (e) {
        if (e.key !== "Escape") return;
        closeAudioBarExpands();
        setHelpPanelOpen(false);
        setAudioVersePanelOpen(false);
    });
});
