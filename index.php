<?php
/**
 * Cache-bust local CSS/JS: append ?v=<filemtime> so uploads aren't served stale.
 */
function asset_url($path) {
    $full = __DIR__ . '/' . ltrim($path, '/');
    $v = is_file($full) ? filemtime($full) : time();
    return htmlspecialchars($path, ENT_QUOTES, 'UTF-8') . '?v=' . $v;
}
?>
<!DOCTYPE html>
<html lang="en">
  <head>
   <title>Bible</title>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no">
    <meta name="theme-color" content="#26324f">
    <link rel="icon" href="/favicon.ico?v=1.1">

    <!-- jQuery and Bootstrap  -->
    <link rel="stylesheet" href="https://maxcdn.bootstrapcdn.com/bootstrap/3.3.6/css/bootstrap.min.css">    
    <script src="https://code.jquery.com/jquery-2.1.4.min.js"></script>
    <link rel="stylesheet" href="https://use.fontawesome.com/releases/v5.2.0/css/all.css" integrity="sha384-hWVjflwFxL6sNzntih27bfxkr27PmbbK/iSvJ+a4+0owXq79v+lsFkW54bOGbiDQ" crossorigin="anonymous">

    <!-- Reading typefaces -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;1,9..144,500&family=Spectral:ital,wght@0,400;0,500;0,600;1,400&display=swap" rel="stylesheet">

    <link href="<?= asset_url('css/elements.css') ?>" rel="stylesheet"/>
    <link href="<?= asset_url('css/app.css') ?>" rel="stylesheet"/>
</head>
    <body id="page-top">
        <div class="container">

            <!-- ============ Top bar ============ -->
            <header class="topbar">
                <div class="brand" onclick="window.location.href='./'" title="Home">
                    <h1>Bible</h1>
                </div>

                <div class="topbar-end">
                    <button type="button" id="tour-btn" class="tour-btn" title="Show tour from the beginning" aria-label="Show tour from the beginning">
                        <span class="fa fa-map-signs" aria-hidden="true"></span>
                        <span class="tour-btn-label">Tour</span>
                    </button>
                </div>
            </header>

            <!-- ============ Continue reading (populated by enhance.js) ============ -->
            <section id="resume-banner" class="resume hidden">
                <div class="grow">
                    <div class="resume-eyebrow">Continue reading</div>
                    <div class="resume-ref" id="resume-ref">&nbsp;</div>
                </div>
                <button class="btn-primary" id="resume-go" type="button">Resume</button>
                <button class="resume-dismiss" id="resume-dismiss" type="button" aria-label="Dismiss">&times;</button>
            </section>

            <!-- ============ Reader navigation: pick a book + search ============ -->
            <nav class="reader-nav">
                <div class="picker">
                    <select id="books" title="Choose a book">
                        <option id="status-choosing" value="blank">Loading Books</option>
                    </select>
                    <span id="switch-book">
                        <span>&nbsp;</span>
                        <a href="javascript:void(0);" onclick="prevBook()" class="fa fa-caret-left" title="Previous book"></a>
                        <span>&nbsp;</span>
                        <a href="javascript:void(0);" onclick="nextBook()" class="fa fa-caret-right" title="Next book"></a>
                    </span>
                </div>

                <span id="search-toolbar" class="search-toolbar icon-expand">
                    <button type="button" id="search-toggle" class="icon-expand-btn" title="Search the Bible" aria-label="Search the Bible" aria-expanded="false" aria-controls="search-panel">
                        <span class="fa fa-search icon-expand-glyph" aria-hidden="true"></span>
                    </button>
                    <span id="search-panel" class="icon-expand-panel">
                        <span class="icon-expand-panel-inner search-panel-inner">
                            <form id="search-form"><input type="text" id="search" placeholder="Search the whole Bible" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="search-book-suggest" aria-haspopup="listbox" /></form>
                            <button type="button" class="search-action fa fa-arrow-circle-right" id="search-go" title="Search" aria-label="Run search"></button>
                        </span>
                    </span>
                    <div id="search-book-suggest" class="search-book-suggest" hidden role="listbox" aria-label="Open book"></div>
                </span>

                <span id="topics-toolbar" class="topics-toolbar">
                    <button type="button" id="topics-btn" class="topics-btn icon-chip" title="Search topics" aria-label="Search topics" aria-haspopup="dialog" aria-expanded="false" aria-controls="topics-modal">
                        <span class="fa fa-tags icon-expand-glyph" aria-hidden="true"></span>
                        <span class="icon-expand-panel">
                            <span class="icon-expand-panel-inner"><span class="icon-chip-label">Topics</span></span>
                        </span>
                    </button>
                </span>

                <span id="ai-toolbar" class="ai-toolbar">
                    <button type="button" id="ai-browse-btn" class="ai-browse-btn icon-chip" title="AI Browse" aria-label="AI Browse" aria-haspopup="dialog" aria-expanded="false" aria-controls="ai-browse-modal">
                        <span class="fa fa-robot icon-expand-glyph" aria-hidden="true"></span>
                        <span class="icon-expand-panel">
                            <span class="icon-expand-panel-inner"><span class="icon-chip-label">AI Browse</span></span>
                        </span>
                    </button>
                </span>
            </nav>

            <!-- ============ Chapters ============ -->
            <div id="chapter-wrapper">
                <div class="chapter-head">
                    <span class="chapter-label">Chapters</span>
                    <div class="chapter-steppers">
                        <a href="#" class="chapter-step" data-rapid-display-default="inline-flex" data-rapid-display='$("chapters").text().length' onclick='var $prev=$("chapters .active").prev(); if($prev.length) selectChapterFromNav($prev.text(), $prev); return false;' title="Previous chapter">&lsaquo;</a>
                        <a href="#" class="chapter-step" data-rapid-display-default="inline-flex" data-rapid-display='$("chapters").text().length' onclick='var $next=$("chapters .active").next(); if($next.length) selectChapterFromNav($next.text(), $next); return false;' title="Next chapter">&rsaquo;</a>
                    </div>
                </div>
                <chapters></chapters>
            </div>

            <div id="slider-home">
                <div id="slider" style="display:none;">
                    <div id="custom-handle" class="ui-slider-handle"></div>
                </div>
            </div>

            <!-- ============ Study / synopsis ============ -->
            <summary class="text-info small" style='display:none;'></summary>
            <!-- ============ Chapter study (BibleHub for current chapter) ============ -->
            <aside id="chapter-study" class="study-panel chapter-study" style="display:none;"></aside>

            <!-- ============ Reading tools ============ -->
            <div class="reading-tools" id="reading-tools">
                <div class="reading-tools-row">
                    <div class="text-size">
                        <span class="lbl">Text</span>
                        <button type="button" onclick="adjustVerseSize(-1)" aria-label="Smaller text">A&minus;</button>
                        <button type="button" onclick="adjustVerseSize(1)" aria-label="Larger text">A+</button>
                        <button type="button" id="text-layout-toggle" class="text-layout-toggle" onclick="toggleVerseLayout()" aria-pressed="false" title="Toggle easier reading layout">Easy read</button>
                    </div>
                    <div class="reading-actions">
                        <div class="tool-icons" id="tool-icons">
                            <button type="button" class="tool-icon hidden" id="tool-notes" data-tool="notes" title="Notes" aria-label="Notes" hidden>
                                <span class="fa fa-sticky-note tool-icon-glyph" aria-hidden="true"></span>
                                <span class="tool-icon-label">Notes</span>
                                <span class="tool-icon-count notes-count-strip" id="tool-notes-count" hidden>
                                    <span class="notes-count-cell is-empty" data-scope="chapter">
                                        <span class="notes-count-lbl">Ch</span>
                                        <span class="notes-count-num" id="tool-notes-count-chapter">&ndash;</span>
                                    </span>
                                    <span class="notes-count-cell is-empty" data-scope="book">
                                        <span class="notes-count-lbl">Bk</span>
                                        <span class="notes-count-num" id="tool-notes-count-book">&ndash;</span>
                                    </span>
                                    <span class="notes-count-cell is-empty" data-scope="all">
                                        <span class="notes-count-lbl">All</span>
                                        <span class="notes-count-num" id="tool-notes-count-all">&ndash;</span>
                                    </span>
                                </span>
                            </button>
                            <button type="button" class="tool-icon hidden" id="tool-highlights" data-tool="highlights" title="Highlights" aria-label="Highlights" hidden>
                                <span class="fa fa-bookmark tool-icon-glyph" aria-hidden="true"></span>
                                <span class="tool-icon-label">Highlights</span>
                                <span class="tool-icon-count" id="tool-highlights-count" hidden></span>
                            </button>
                        </div>
                        <a href="#page-top" class="tool-top" id="go-top-btn" title="Back to top">Top</a>
                    </div>
                </div>
            </div>

            <!-- ============ Scripture ============ -->
            <verses></verses>

            <!-- ============ Continue reading (next chapter / next book) ============ -->
            <nav id="next-reading" class="next-reading" hidden aria-label="Continue reading"></nav>

            <!-- ============ Search results ============ -->
            <results></results>

            <div id="copyright"></div>

            <footer class="site-footer">
                <button type="button" class="credits-toggle" id="credits-toggle" aria-expanded="false" aria-controls="credits-panel">About &amp; credits</button>
                <div id="credits-panel" class="credits-body" hidden>
                    <p>Built by Weng Fei Fung</p>
                    <div class="socials">
                        <a target="_blank" href="https://github.com/Siphon880gh" rel="nofollow">GitHub</a>
                        <a target="_blank" href="https://www.linkedin.com/in/weng-fung/" rel="nofollow">LinkedIn</a>
                        <a target="_blank" href="https://www.youtube.com/@WayneTeachesCode/" rel="nofollow">YouTube</a>
                    </div>
                </div>
            </footer>

            <template id="books-template">
                <option id="status-choosing" value="Choose book">Choose book</option>
                {{#books}}
                    <option value="{{name}}">{{name}}</option>
                {{/books}}
            </template>

        </div><!-- container -->

        <!-- Version switcher (bottom-right) -->
        <bibles>
            <button type="button" id="bible-switcher-toggle" class="bible-switcher-toggle" title="Collapse Bible translations" aria-label="Collapse Bible translations" aria-expanded="true" aria-controls="bible-version-options">
                <span class="fa fa-chevron-down bible-switcher-collapse-icon" aria-hidden="true"></span>
                <span class="fa fa-book bible-switcher-book-icon" aria-hidden="true"></span>
            </button>
            <div id="bible-version-options" class="bible-switcher-content">
                <div class="bible-switcher-foot">
                    <span class="bible-switcher-label" id="bible-switcher-label">Bibles</span>
                    <button type="button" id="bible-info-btn" class="bible-info-btn" title="About Bible translations" aria-label="About Bible translations" aria-haspopup="dialog" aria-controls="bible-info-modal" aria-expanded="false">
                        <span class="fa fa-info-circle" aria-hidden="true"></span>
                    </button>
                </div>
                <span class="bible-version-stack">
                    <span class="bible-version-row">
                <a href="#" data-src="Bible/json/en_nlt.meta.json" data-live="nlt" data-copyright="" data-restriction="" data-tip="New Living Translation" aria-label="New Living Translation" onclick="$('summary').text('').css('display', 'none'); $('#chapter-study').text('').css('display', 'none'); selectBible(); return false;">NLT</a>
                <button type="button" id="nlt-copyright-btn" class="esv-copyright-btn" title="NLT copyright" aria-label="NLT copyright notice" aria-haspopup="dialog" aria-controls="nlt-copyright-modal" aria-expanded="false">
                    <span class="fa fa-copyright" aria-hidden="true"></span>
                </button>
                    </span>
                    <span class="bible-version-row">
                <a href="#" data-src="Bible/json/en_bbe.json" data-copyright="" data-restriction="" data-tip="Bible in Basic English" aria-label="Bible in Basic English" onclick="$('summary').text('').css('display', 'none'); $('#chapter-study').text('').css('display', 'none'); selectBible(); return false;">BE</a>
                <span class="bible-copyright-icon" aria-hidden="true"><span class="fa fa-copyright"></span></span>
                    </span>
                    <span class="bible-version-row">
                        <a href="#" data-src="Bible/json/en_niv.json" data-copyright="Scripture quotations taken from The Holy Bible, New International Version®, NIV®. Copyright © 1973, 1978, 1984, 2011 by Biblica, Inc. All rights reserved worldwide." data-restriction="" data-tip="New International Version" aria-label="New International Version" onclick="$('summary').text('').css('display', 'none'); $('#chapter-study').text('').css('display', 'none'); selectBible(); return false;" class="active">NIV</a>
                        <span class="bible-copyright-icon" aria-hidden="true"><span class="fa fa-copyright"></span></span>
                    </span>
                    <span class="bible-version-row">
                <a href="#" data-src="Bible/json/en_esv.meta.json" data-live="esv" data-copyright="" data-restriction="" data-tip="English Standard Version" aria-label="English Standard Version" onclick="$('summary').text('').css('display', 'none'); $('#chapter-study').text('').css('display', 'none'); selectBible(); return false;">ESV</a>
                <button type="button" id="esv-copyright-btn" class="esv-copyright-btn" title="ESV copyright" aria-label="ESV copyright notice" aria-haspopup="dialog" aria-controls="esv-copyright-modal" aria-expanded="false">
                    <span class="fa fa-copyright" aria-hidden="true"></span>
                </button>
                    </span>
                    <span class="bible-version-row">
                <a href="#" data-src="Bible/json/en_kjv.json" data-copyright="" data-restriction="" data-tip="King James Version" aria-label="King James Version" onclick="$('summary').text('').css('display', 'none'); $('#chapter-study').text('').css('display', 'none'); selectBible(); return false;">KJV</a>
                <span class="bible-copyright-icon" aria-hidden="true"><span class="fa fa-copyright"></span></span>
                    </span>
                </span>
            </div>
        </bibles>

        <!-- ============ Sticky audio player ============ -->
        <div id="audio-dock" hidden>
            <div id="audio-verse-panel" class="audio-verse-panel" hidden>
                <div class="audio-verse-head">
                    <span class="audio-verse-label">Verse</span>
                    <span id="audio-verse-ref" class="audio-verse-ref"></span>
                    <button type="button" id="audio-verse-collapse" class="audio-verse-collapse" title="Collapse verse bar" aria-label="Collapse verse bar">
                        <span class="fa fa-chevron-down" aria-hidden="true"></span>
                    </button>
                </div>
                <div id="audio-verse-slider">
                    <div id="audio-verse-handle" class="ui-slider-handle"></div>
                </div>
            </div>

            <div id="audio-bar">
                <div class="ab-primary">
                    <button type="button" id="play-btn" class="ab-play fa fa-play" onclick="toggleSpeak();" data-toggle="toolbar"
                          title="<b>Read the chapter aloud</b><br>Not playing? Tap <span class='fa fa-question'></span>" data-html="true"
                          aria-label="Read the chapter aloud" aria-pressed="false"></button>
                    <span class="ab-label" id="now-playing">Listen to this chapter</span>
                </div>

                <button type="button" id="audio-verse-toggle" class="ab-btn ab-verse-btn" title="Verses" aria-label="Verses" aria-expanded="false" aria-controls="audio-verse-panel">
                    <span class="fa fa-sliders-h" aria-hidden="true"></span>
                    <span class="ab-verse-label">Verses</span>
                </button>

                <div class="ab-tools" role="group" aria-label="Listening options">
                    <span id="speed-modes-wrapper" class="ab-expand">
                        <button type="button" id="speed-toggle" class="ab-btn btnx" title="Speed" aria-label="Speed" aria-expanded="false" aria-controls="speed-modes" onclick="toggleSpeedModes(event)">
                            <span class="fa fa-tachometer-alt" aria-hidden="true"></span>
                        </button>
                        <span id="speed-modes" class="ab-expand-panel" role="group" aria-label="Reading speed" inert aria-hidden="true">
                            <span class="ab-expand-panel-inner">
                                <button type="button" data-rate="1.5" onclick="setSpeed(this)">Fast</button>
                                <button type="button" data-rate="1.0" class="active" onclick="setSpeed(this)">Normal</button>
                                <button type="button" data-rate="0.85" onclick="setSpeed(this)">Medium</button>
                                <button type="button" data-rate="0.6" onclick="setSpeed(this)">Slow</button>
                            </span>
                        </span>
                    </span>

                    <span id="voice-wrap" class="ab-expand audio-voice-select">
                        <button type="button" id="voice-toggle" class="ab-btn" title="Voice" aria-label="Voice" aria-expanded="false" aria-controls="voice-panel">
                            <span class="fa fa-user" aria-hidden="true"></span>
                        </button>
                        <span id="voice-panel" class="ab-expand-panel" inert aria-hidden="true">
                            <span class="ab-expand-panel-inner">
                                <label class="ab-field-label" for="voice-select">Voice</label>
                                <select id="voice-select" aria-label="Choose a speech voice">
                                    <option value="browser-default">Browser default</option>
                                </select>
                            </span>
                        </span>
                    </span>

                    <span id="volume-wrap" class="ab-expand">
                        <button type="button" id="volume-toggle" class="ab-btn" title="Volume" aria-label="Volume" aria-expanded="false" aria-controls="volume-panel">
                            <span id="volume-icon" class="fa fa-volume-up" aria-hidden="true"></span>
                        </button>
                        <span id="volume-panel" class="ab-expand-panel" inert aria-hidden="true">
                            <span class="ab-expand-panel-inner">
                                <label class="ab-field-label" for="volume">Volume</label>
                                <input id="volume" type="range" value="100" min="0" max="100" step="5" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" aria-valuetext="100 percent" title="Volume" />
                                <span id="volume-value" class="ab-meter" aria-hidden="true">100%</span>
                            </span>
                        </span>
                    </span>
                </div>

                <div class="ab-utils" role="group" aria-label="More">
                    <button type="button" class="ab-btn fa fa-random" onclick="getRandomVerse();" data-toggle="toolbar" title="Random verse" aria-label="Random verse"></button>
                    <span class="ab-help">
                        <button type="button" id="help-read-text-btn" class="ab-btn" data-toggle="toolbar" title="Not playing?" aria-label="Help if audio is not playing" aria-expanded="false" aria-controls="help-read-text">
                            <span class="fa fa-question" aria-hidden="true"></span>
                        </button>
                        <div id="help-read-text" hidden>
                            If it is not playing on iPhone, check the mute switch on the side (orange means muted) or use headphones <span class="fa fa-headphones" aria-hidden="true"></span>.
                        </div>
                    </span>
                </div>
            </div>
        </div>

        <div id="scroll-back-down" class="hidden">
            <a href="javascript:void(0)" onclick="restoreScrollPosition()" title="Back to where you were">
                <span class="fa fa-caret-square-down"></span>
            </a>
        </div>

        <!-- Multi-highlight navigator (bottom-right) -->
        <aside id="highlight-nav" class="hidden" aria-label="Highlighted verses">
            <div class="hl-nav-head" title="Drag to move">
                <span class="hl-nav-grip" aria-hidden="true"></span>
                Highlights <span id="hl-nav-count"></span>
                <button type="button" id="hl-nav-collapse" class="notes-nav-collapse" title="Collapse" aria-label="Collapse highlights">
                    <span class="fa fa-minus" aria-hidden="true"></span>
                </button>
            </div>
            <div id="hl-nav-list"></div>
            <div class="hl-nav-foot">
                <button type="button" id="hl-nav-share" class="hl-nav-share" title="Share or save this place"><span class="fa fa-share-alt" aria-hidden="true"></span> Share / Save</button>
                <button type="button" id="hl-nav-clear" class="hl-nav-clear" title="Clear all highlights">Clear all</button>
            </div>
        </aside>

        <!-- Passage notes navigator -->
        <aside id="notes-nav" class="hidden" aria-label="Passage notes">
            <div class="notes-nav-head" title="Drag to move">
                <span class="hl-nav-grip" aria-hidden="true"></span>
                Notes
                <button type="button" id="notes-nav-collapse" class="notes-nav-collapse" title="Collapse" aria-label="Collapse notes">
                    <span class="fa fa-minus" aria-hidden="true"></span>
                </button>
            </div>
            <div class="notes-nav-tabs" role="tablist" aria-label="Notes range">
                <button type="button" class="notes-nav-tab is-active" id="notes-tab-chapter" role="tab" data-notes-scope="chapter" aria-selected="true" aria-controls="notes-nav-list">Chapter <span class="notes-tab-count" id="notes-tab-chapter-count">(0)</span></button>
                <button type="button" class="notes-nav-tab" id="notes-tab-book" role="tab" data-notes-scope="book" aria-selected="false" aria-controls="notes-nav-list" tabindex="-1">Book <span class="notes-tab-count" id="notes-tab-book-count">(0)</span></button>
                <button type="button" class="notes-nav-tab" id="notes-tab-all" role="tab" data-notes-scope="all" aria-selected="false" aria-controls="notes-nav-list" tabindex="-1">All <span class="notes-tab-count" id="notes-tab-all-count">(0)</span></button>
            </div>
            <div id="notes-nav-list"></div>
        </aside>

        <!-- Note editor -->
        <div id="note-editor" class="note-editor hidden" role="dialog" aria-modal="true" aria-labelledby="note-editor-heading" hidden>
            <div class="note-editor-backdrop" data-note-dismiss="1"></div>
            <div class="note-editor-card">
                <div class="note-editor-head" id="note-editor-heading">
                    Note <span id="note-editor-ref"></span>
                </div>
                <label class="note-field">
                    <span class="note-field-lbl">Title</span>
                    <input type="text" id="note-title" placeholder="Optional — leave blank to use the note text" maxlength="120" autocomplete="off" />
                </label>
                <label class="note-field">
                    <span class="note-field-lbl">Details</span>
                    <textarea id="note-details" rows="5" placeholder="Write your note…"></textarea>
                </label>
                <div class="note-editor-actions">
                    <button type="button" id="note-delete" class="note-btn note-btn-danger">Delete</button>
                    <span class="note-editor-spacer"></span>
                    <button type="button" id="note-cancel" class="note-btn note-btn-ghost" data-note-dismiss="1">Cancel</button>
                    <button type="button" id="note-save" class="note-btn note-btn-primary">Save</button>
                </div>
            </div>
        </div>

        <!-- AI Browse -->
        <div id="ai-browse-modal" class="ai-browse-modal hidden" role="dialog" aria-modal="true" aria-labelledby="ai-browse-heading" hidden>
            <div class="ai-browse-backdrop" data-ai-dismiss="1"></div>
            <div class="ai-browse-card">
                <div class="ai-browse-head" id="ai-browse-heading">AI Browse</div>
                <p class="ai-browse-intro">Use ChatGPT to fix a reference, find a passage, or answer a Bible question — with links back to this reader. We don’t run AI here in order to limit costs.</p>

                <div class="ai-browse-tabs" role="tablist" aria-label="AI Browse mode">
                    <button type="button" class="ai-browse-tab is-active" id="ai-browse-tab-reference" role="tab" aria-selected="true" aria-controls="ai-browse-panel-reference">By reference number</button>
                    <button type="button" class="ai-browse-tab" id="ai-browse-tab-question" role="tab" aria-selected="false" aria-controls="ai-browse-panel-question" tabindex="-1">Search by question(s)</button>
                </div>

                <div id="ai-browse-panel-reference" class="ai-browse-panel" role="tabpanel" aria-labelledby="ai-browse-tab-reference">
                    <p class="ai-browse-hint">Type a book/chapter/verse reference — typos and loose formatting are fine. AI will rewrite it in standard form and give you a link to open it here — e.g. <em>1 Corinthins 15 1-4</em>.</p>
                    <form id="ai-browse-reference-form">
                        <label class="note-field">
                            <span class="note-field-lbl">Reference</span>
                            <input type="text" id="ai-browse-reference-input" placeholder="e.g. 1 Corinthins 15 1-4" maxlength="200" autocomplete="off" required />
                        </label>
                        <div class="note-editor-actions">
                            <span class="note-editor-spacer"></span>
                            <button type="button" class="note-btn note-btn-ghost" data-ai-dismiss="1">Cancel</button>
                            <button type="submit" class="note-btn note-btn-primary">Open in ChatGPT</button>
                        </div>
                    </form>
                </div>

                <div id="ai-browse-panel-question" class="ai-browse-panel hidden" role="tabpanel" aria-labelledby="ai-browse-tab-question" hidden>
                    <p class="ai-browse-hint">Ask a Bible question or describe a passage you’re looking for — a story, phrase, or topic. AI will find relevant references with links to open them here — e.g. <em>Where does the Bible mention the Trinity?</em> or <em>where Jesus walks on water</em>.</p>
                    <form id="ai-browse-question-form">
                        <label class="note-field">
                            <span class="note-field-lbl">Question or description</span>
                            <textarea id="ai-browse-question-input" rows="4" placeholder="e.g. Where does the Bible mention the Trinity? or the sermon on the mount" maxlength="500" autocomplete="off" required></textarea>
                        </label>
                        <div class="note-editor-actions">
                            <span class="note-editor-spacer"></span>
                            <button type="button" class="note-btn note-btn-ghost" data-ai-dismiss="1">Cancel</button>
                            <button type="submit" class="note-btn note-btn-primary">Open in ChatGPT</button>
                        </div>
                    </form>
                </div>
            </div>
        </div>

        <!-- Topics browse -->
        <div id="topics-modal" class="topics-modal hidden" role="dialog" aria-modal="true" aria-labelledby="topics-heading" hidden>
            <div class="topics-backdrop" data-topics-dismiss="1"></div>
            <div class="topics-card">
                <div class="topics-card-head">
                    <div class="topics-head" id="topics-heading">Search topics</div>
                    <div class="topics-head-actions">
                        <span class="topics-share-wrap">
                            <span class="topics-share-cluster" role="group" aria-label="Share Search topics">
                                <button type="button" id="topics-share-btn" class="topics-share-action" title="Share Search topics">
                                    <span class="fa fa-share-alt" aria-hidden="true"></span>
                                    Share
                                </button>
                                <button type="button" id="topics-share-info-btn" class="topics-share-info-btn" title="What this share link does" aria-label="What this share link does" aria-expanded="false" aria-controls="topics-share-info">
                                    <span class="fa fa-info-circle" aria-hidden="true"></span>
                                </button>
                            </span>
                            <div id="topics-share-info" class="topics-share-info hidden" hidden role="status">
                                Opens the Bible app to this modal.
                            </div>
                        </span>
                        <button type="button" class="topics-close" data-topics-dismiss="1" aria-label="Close">&times;</button>
                    </div>
                </div>

                <div id="topics-browse-view">
                    <div class="topics-search-wrap">
                        <label class="note-field topics-search-field">
                            <span class="note-field-lbl">Find a topic</span>
                            <input type="search" id="topics-search" placeholder="e.g. anxiety, healing, finances…" maxlength="120" autocomplete="off" />
                        </label>
                        <div id="topics-suggest" class="topics-suggest hidden" role="listbox" aria-label="Topic suggestions" hidden></div>
                    </div>
                    <div id="topics-list" class="topics-list" aria-live="polite"></div>
                    <div class="topics-pager">
                        <button type="button" id="topics-prev" class="note-btn note-btn-ghost" disabled>Prev</button>
                        <span id="topics-page-label" class="topics-page-label"></span>
                        <button type="button" id="topics-next" class="note-btn note-btn-ghost" disabled>Next</button>
                    </div>
                </div>

                <div id="topics-detail-view" class="topics-detail-view hidden" hidden>
                    <button type="button" id="topics-back" class="topics-back">&larr; All topics</button>
                    <h3 id="topics-detail-title" class="topics-detail-title"></h3>
                    <p id="topics-detail-desc" class="topics-detail-desc"></p>
                    <a id="topics-openbible" class="topics-openbible" href="#" target="_blank" rel="noopener noreferrer">
                        <span class="fa fa-external-link-alt" aria-hidden="true"></span>
                        Open on OpenBible.info
                    </a>
                    <div id="topics-detail-body" class="topics-detail-body"></div>
                </div>

                <div class="topics-credits">
                    Topic sources: <a href="https://www.openbible.info/topics/" target="_blank" rel="noopener noreferrer">OpenBible.info</a>
                    &middot;
                    <a href="https://github.com/kennethreitz/kjvstudy.org" target="_blank" rel="noopener noreferrer">kjvstudy.org</a>
                    &middot;
                    Google
                </div>
            </div>
        </div>

        <!-- Return to last topic after jumping to a verse -->
        <div id="topics-return" class="topics-return hidden" hidden>
            <button type="button" id="topics-return-dismiss" class="topics-return-dismiss" title="Dismiss" aria-label="Dismiss topic shortcut">&times;</button>
            <button type="button" id="topics-return-open" class="topics-return-open" title="Back to topic verses" aria-label="Back to topic verses">
                <span class="fa fa-tags topics-return-glyph" aria-hidden="true"></span>
                <span class="topics-return-label" id="topics-return-label">Topic</span>
            </button>
        </div>
        
        <!-- Verse context menu (right-click / long-press) -->
        <div id="verse-context-menu" class="verse-context-menu hidden" hidden role="menu" aria-label="Verse actions">
            <button type="button" role="menuitem" data-verse-action="copy">Copy</button>
            <button type="button" role="menuitem" data-verse-action="ai-explain">AI explain verse</button>
            <button type="button" role="menuitem" data-verse-action="note">Add/modify note</button>
            <button type="button" role="menuitem" data-verse-action="highlight">Highlight</button>
        </div>

        <!-- Verse actions modal (two-finger tap on touch) -->
        <div id="verse-action-modal" class="verse-action-modal hidden" role="dialog" aria-modal="true" aria-labelledby="verse-action-heading" hidden>
            <div class="verse-action-backdrop" data-verse-action-dismiss="1"></div>
            <div class="verse-action-card">
                <div class="verse-action-head" id="verse-action-heading">Verse actions</div>
                <p class="verse-action-ref" id="verse-action-ref"></p>
                <div class="verse-action-list" role="menu">
                    <button type="button" role="menuitem" data-verse-action="copy">Copy</button>
                    <button type="button" role="menuitem" data-verse-action="ai-explain">AI explain verse</button>
                    <button type="button" role="menuitem" data-verse-action="note">Add/modify note</button>
                    <button type="button" role="menuitem" data-verse-action="highlight">Highlight</button>
                </div>
                <div class="note-editor-actions">
                    <span class="note-editor-spacer"></span>
                    <button type="button" class="note-btn note-btn-ghost" data-verse-action-dismiss="1">Cancel</button>
                </div>
            </div>
        </div>

        <div id="bible-info-modal" class="bible-info-modal hidden" role="dialog" aria-modal="true" aria-labelledby="bible-info-heading" hidden>
            <div class="bible-info-backdrop" data-bible-info-dismiss="1"></div>
            <div class="bible-info-card">
                <div class="bible-info-head" id="bible-info-heading" tabindex="-1">Bible translations</div>
                <div class="bible-info-body">
                    <p>You can read the NLT, BE, NIV, ESV, or KJV. Bible in Basic English (BE) uses simpler words.</p>
                    <p>The line below runs from thought-for-thought (meaning in natural English) to literal (word-for-word, closer to the original Hebrew and Greek).</p>
                    <figure class="bible-spectrum">
                        <figcaption class="bible-spectrum-caption">Translation spectrum</figcaption>
                        <div class="bible-spectrum-ends">
                            <span>Thought-for-thought</span>
                            <span>Literal</span>
                        </div>
                        <ol class="bible-spectrum-track">
                            <li class="bible-spectrum-mark" style="--p: 8%;">
                                <span class="bible-spectrum-dot" aria-hidden="true"></span>
                                <span class="bible-spectrum-abbr">NLT</span>
                            </li>
                            <li class="bible-spectrum-mark" style="--p: 24%;">
                                <span class="bible-spectrum-dot" aria-hidden="true"></span>
                                <span class="bible-spectrum-abbr">BE</span>
                            </li>
                            <li class="bible-spectrum-mark" style="--p: 41%;">
                                <span class="bible-spectrum-dot" aria-hidden="true"></span>
                                <span class="bible-spectrum-abbr">NIV</span>
                            </li>
                            <li class="bible-spectrum-mark" style="--p: 58%;">
                                <span class="bible-spectrum-dot" aria-hidden="true"></span>
                                <span class="bible-spectrum-abbr">ESV</span>
                            </li>
                            <li class="bible-spectrum-mark is-unavailable" style="--p: 71%;">
                                <span class="bible-spectrum-dot" aria-hidden="true"></span>
                                <span class="bible-spectrum-abbr">NKJV</span>
                                <span class="bible-spectrum-na">Not in this app</span>
                            </li>
                            <li class="bible-spectrum-mark is-unavailable" style="--p: 82%;">
                                <span class="bible-spectrum-dot" aria-hidden="true"></span>
                                <span class="bible-spectrum-abbr">NASB</span>
                                <span class="bible-spectrum-na">Not in this app</span>
                            </li>
                            <li class="bible-spectrum-mark" style="--p: 93%;">
                                <span class="bible-spectrum-dot" aria-hidden="true"></span>
                                <span class="bible-spectrum-abbr">KJV</span>
                            </li>
                        </ol>
                        <p class="bible-spectrum-legend">Filled marks are in this reader. Open marks are not.</p>
                    </figure>
                    <ul class="bible-info-list">
                        <li><span class="bible-info-abbr">NLT</span>: New Living Translation. Uses a “thought-for-thought” (dynamic equivalence) approach, translating whole phrases and meanings into natural, modern English rather than matching exact words. Written around a 6th-grade reading level, making it very smooth and easy to understand.</li>
                        <li><span class="bible-info-abbr">BE</span>: Bible in Basic English. Renders the meaning with a small, common English vocabulary (about 850 everyday words, plus a few extra biblical terms) so the sense is as plain as possible. Written for simple, clear reading, which makes it a good choice for new readers or anyone who wants very straightforward wording.</li>
                        <li><span class="bible-info-abbr">NIV</span>: New International Version. Uses a mediating approach that blends “word-for-word” (formal equivalence) and “thought-for-thought” (dynamic equivalence), aiming for both accuracy to the original languages and clear, natural English. Written around a 7th to 8th grade reading level, making it widely used in churches and everyday reading.</li>
                        <li><span class="bible-info-abbr">ESV</span>: English Standard Version. Uses an “essentially literal” (formal equivalence) approach, staying close to the original Hebrew and Greek wording and sentence structure while still aiming to read as literary English. Written around a 10th-grade reading level, so it sounds a bit more formal and is often chosen for study.</li>
                        <li class="bible-info-unavailable"><span class="bible-info-abbr">NKJV</span> <span class="bible-info-na">Not in this app</span>: New King James Version. Updates the King James Version into contemporary English while keeping its sentence rhythms and a “word-for-word” (formal equivalence) approach. Written around a 7th to 8th grade reading level, so it feels familiar to KJV readers without as much archaic language.</li>
                        <li class="bible-info-unavailable"><span class="bible-info-abbr">NASB</span> <span class="bible-info-na">Not in this app</span>: New American Standard Bible. Uses a highly “word-for-word” (formal equivalence) approach, matching the original Hebrew and Greek as closely as English allows, even when the result is less smooth. Written around an 11th-grade reading level, making it especially useful for close study.</li>
                        <li><span class="bible-info-abbr">KJV</span>: King James Version. A 1611 “word-for-word” translation into the English of its time, long prized for its literary cadence and church use. The language is now over 400 years old, so some words no longer mean what they once did. Written around a 12th-grade reading level because of that older English.</li>
                    </ul>
                    <p>The NIV is the default translation. The ESV is widely used among Protestant and evangelical Christians. Thank you, Crossway, for letting us include it. Thank you, Tyndale House, for the New Living Translation, served through API.Bible.</p>
                </div>
                <div class="note-editor-actions">
                    <span class="note-editor-spacer"></span>
                    <button type="button" class="note-btn note-btn-ghost" data-bible-info-dismiss="1">Close</button>
                </div>
            </div>
        </div>

        <div id="esv-copyright-modal" class="esv-copyright-modal hidden" role="dialog" aria-modal="true" aria-labelledby="esv-copyright-heading" hidden>
            <div class="esv-copyright-backdrop" data-esv-copyright-dismiss="1"></div>
            <div class="esv-copyright-card">
                <div class="esv-copyright-head" id="esv-copyright-heading">English Standard Version</div>
                <div class="esv-copyright-body" id="esv-copyright-notice">
                    <p>Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved. The ESV text may not be quoted in any publication made available to the public by a Creative Commons license. The ESV may not be translated into any other language.</p>
                    <p>Users may not copy or download more than 500 verses of the ESV Bible or more than one half of any book of the ESV Bible.</p>
                    <p><a href="https://www.esv.org/" target="_blank" rel="noopener noreferrer">www.esv.org</a></p>
                </div>
                <div class="note-editor-actions">
                    <span class="note-editor-spacer"></span>
                    <button type="button" class="note-btn note-btn-ghost" data-esv-copyright-dismiss="1">Close</button>
                </div>
            </div>
        </div>

        <div id="nlt-copyright-modal" class="esv-copyright-modal hidden" role="dialog" aria-modal="true" aria-labelledby="nlt-copyright-heading" hidden>
            <div class="esv-copyright-backdrop" data-nlt-copyright-dismiss="1"></div>
            <div class="esv-copyright-card">
                <div class="esv-copyright-head" id="nlt-copyright-heading">New Living Translation</div>
                <div class="esv-copyright-body" id="nlt-copyright-notice">
                    <p>Scripture quotations marked (NLT) are taken from the Holy Bible, New Living Translation, copyright ©1996, 2004, 2015 by Tyndale House Foundation. Used by permission of Tyndale House Publishers, Carol Stream, Illinois 60188. All rights reserved.</p>
                    <p>The NLT text may be quoted up to and inclusive of 500 verses without written permission, provided the verses quoted do not account for more than 25 percent of the work and a complete book of the Bible is not quoted.</p>
                    <p><a href="https://www.newlivingtranslation.com/" target="_blank" rel="noopener noreferrer">www.newlivingtranslation.com</a></p>
                </div>
                <div class="note-editor-actions">
                    <span class="note-editor-spacer"></span>
                    <button type="button" class="note-btn note-btn-ghost" data-nlt-copyright-dismiss="1">Close</button>
                </div>
            </div>
        </div>

        <div id="toast"></div>

        <!-- jQuery UI -->
        <link href="https://code.jquery.com/ui/1.11.3/themes/ui-lightness/jquery-ui.css" rel="stylesheet"/>
        <script src="https://code.jquery.com/ui/1.11.4/jquery-ui.min.js"></script>
        <script src="https://cdn.jsdelivr.net/npm/jquery-ui-touch-punch@0.2.3/jquery.ui.touch-punch.min.js"></script>
        
        <script src="https://cdn.jsdelivr.net/npm/handlebars@4.0.5/dist/handlebars.min.js"></script>
        <script src="https://maxcdn.bootstrapcdn.com/bootstrap/3.3.6/js/bootstrap.min.js"></script>

        <script src="<?= asset_url('js/vendors/articulate.js/articulate.js') ?>"></script>
        <script src="<?= asset_url('js/speak.js') ?>"></script>

        <script src="<?= asset_url('js/synopsis.js') ?>"></script>
        <script src="<?= asset_url('js/bible.js') ?>"></script>
        <script src="<?= asset_url('js/topics.js') ?>"></script>

        <!-- Helper functions -->
        <script src="<?= asset_url('js/directives.js') ?>"></script>

        <script src="https://rawcdn.githack.com/websanova/js-url/13a3d2725c8a6d59f7d7287f4abb1638801a5dde/url.min.js"></script>
        <!-- https://github.com/websanova/js-url -->

        <!-- Detect swipe left and swipe right -->
        <script src="https://hammerjs.github.io/dist/hammer.min.js"></script>

        <!-- Low-friction enhancements: resume, real share, working speed control, play state -->
        <script src="<?= asset_url('js/enhance.js') ?>"></script>
   
    </body>
</html>
