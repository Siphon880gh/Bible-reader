var pendingBibleRestore = null;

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
    showChapter($chap.text());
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
    return true;
}

function initBible(src) {
    $("chapters").html("");
    $("verses").html("");
    $.getJSON(src, function(inner) { 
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
    var src = $this.data("src"),
        copyright = $this.data("copyright");

    // Set Bible books, chapters, and verses
    initBible(src);

    // Set any copyright
    $("#copyright").text(copyright);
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

function updateURI(chapter, verse) {
    var book = $("#books").val();
    document.title = `${book} ${chapter}:${verse}`;
    window.history.pushState({}, "Sharing", "?view="+encodeURIComponent(`{"book":"${book}", "chapter":"${chapter}", "verse":"${verse}"}`)+"&highlighted="+encodeURIComponent(getArrHighlighted()));
    //Facebook sharer (without needing to auth your app) does not share parameters or hashes
    //window.open(`https://www.facebook.com/sharer/sharer.php?u=${window.location.href}`)

}

function showChapter(override) {
    var chapter = typeof override!=="undefined"?override:event.target.innerText;
    chapter = parseInt(chapter)?parseInt(chapter):0;
    // console.log(event.target.innerText);
    // console.log(chapter);
    // console.log("A");
    if(chapter===0) return;
    // console.log("B");
    chapter--;
        
    var verses = book.chapters[chapter]; var html=""; 
    for(var i = 0; i<verses.length; i++) {
        var verse = verses[i];
        html+=`<a href="javascript:void(0)" data-ref="${i+1}" onclick="$(this).toggleClass('highlighted'); /* persistTooltip(event);*/ updateURI(${chapter}, ${i+1}); setTimeout(function() { removeTooltip(${i+1}); }, 500);" data-toggle="tooltip" title="${book.name} ${chapter}:${i+1}">${verse} </a>`; 
    } 

    html=html+`<br><div id="info-btns" style="position:absolute; bottom:2.5px; right: 10.5px;"><span class='fa fa-bookmark' onclick='bookmarkOrShare();' style='cursor:pointer;'></span>&nbsp;&nbsp;&nbsp;&nbsp;<span class='fa fa-share' onclick='bookmarkOrShare();' style='cursor:pointer;'></span></div>`;

    $("verses").html(html);

    $('[data-toggle="tooltip"]')
        .tooltip({
            placement:"bottom",
            effect: 'slide',
            content: 'loading...',
            open: function (event, ui) {
                $(ui.tooltip).appendTo(this);
            }
        }); 
    
        $("#slider").css("display","block");
        slider(verses.length);

        updateURI(chapter, 1);

        // Chapter study panel: BibleHub summary for this chapter (+ Shmoop / Quizlet)
        if (typeof showChapterStudy === "function") {
            showChapterStudy(chapter + 1);
        }

        updateNextReadingNav();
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

function goNextChapter() {
    var $next = $("chapters a.active").next("a");
    if (!$next.length) return;
    selectChapterFromNav($next.text(), $next);
}

function goNextBookFromReading() {
    var $books = $("#books");
    if (!$books.length || !$books[0]) return;
    var selectedIndex = $books[0].selectedIndex;
    var optionCount = $books.find("option").length;
    if (selectedIndex + 1 >= optionCount) return;
    changeBook(selectedIndex + 1);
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
        try { 
            if(window.location.href.indexOf("view=")) {
                //var substr = window.location.href.substr(window.location.href.indexOf("view=")+7),
                var jsonText = $.url("?view");
                var obj = JSON.parse(jsonText);
                //console.log(JSON.parse(jsonText));
                var loop = setInterval(()=>{
                    if($("#books option").length>1) {
                        // debugger;
                        doUserInteractions(obj.book, obj.chapter, obj.verse);
                        clearInterval(loop);
                    }
                }, 200); // loop until books loaded, then the app can open the view verse
            } // if
        } catch (err) { }

        try { 
            if(window.location.href.indexOf("highlighted=")) {
                //var substr = window.location.href.substr(window.location.href.indexOf("view=")+7),
                var jsonText = $.url("?highlighted");
                var arr = JSON.parse(jsonText);
                //console.log(JSON.parse(jsonText));
                var loop2 = setInterval(()=>{
                    if($("verses a").length>0) {
                        for(var i=0; i<arr.length; i++) {
                            var verseNum = parseInt(arr[i], 10);
                            if (!verseNum) continue;
                            $("verses a[data-ref='" + verseNum + "']").addClass("highlighted");
                        }
                        if (typeof window.refreshHighlightNav === "function") {
                            window.refreshHighlightNav();
                        }
                        clearInterval(loop2);
                    }
                }, 200); // loop until books loaded, then the app can open the view verse
            } // if
        } catch (err) { }
})

function doUserInteractions(bookName, chapterIndex, verseIndex) {
    verseIndex--; // computer indexing, not human indexing
    // Select the book
    var $book = $("select#books");
    var index = $book.find(`option[value="${bookName}"]`)[0].index;
    $book[0].selectedIndex = index;
    $book.trigger("change");

    setTimeout(()=> {
        var $a = $("chapters a").eq(parseInt(chapterIndex));
        $a.trigger("click");
        showChapter($a);
    }, 200);

    setTimeout(()=> {
        var $a = $("verses a").eq(parseInt(verseIndex));
        $a.addClass("highlighted");
        scrollToElement($a);
    }, 400);
}

function search(event) {
    var results=[],
        searchTerm = $("#search").val();

    if(searchTerm.length===0) {
        if(event!==undefined) {
            event.stopPropagation();
            event.preventDefault();
        }
        return false;
    }

    // Eliminate case sensitivity
    searchTerm = searchTerm.toLowerCase();
    
    if(typeof bible.books==="undefined") {
        alert("Error: Please wait.");
        return false;
    };
    
    bible.books.forEach( (book,bookIndex) => {
        var books = bible.books,
            book = books[bookIndex],
            bookName = book.name,
            chapters = book.chapters;

        chapters.forEach( (chapter,chapterIndex) => {
            var verses = chapter;
            verses.forEach( (verse,verseIndex) => {
                // console.log(verse);
                if(verse.toLowerCase().indexOf(searchTerm)!==-1) {
                    results.push({
                                    "bookName":bookName,
                                    "chapterIndex": chapterIndex,
                                    "verseIndex": verseIndex,
                                    "verse": verse
                                });
                }
            }); // foreach verses
        }); // foreach chapters
    }); // foreach books

    window.results = results;

    const $resultsContainer = $("results");
    $resultsContainer.html("");
    $resultsContainer.append($("<h3></h3>").text("Search Results"));
    $resultsContainer.append($("<br/>"));
    var $results = $("<table id='results'></table>");
    
    results.forEach( (result, i) => {

        var $tr = $("<tr/>");
        var $tdRef = $("<td/>");
        var $tdContent = $("<td class='verse'><a/></td>");
        $tdRef.addClass("book-name")
                .text(`${result.bookName} ${result.chapterIndex+1}:${result.verseIndex+1}`)
                .on("click", (event)=> { let $el = $(event.target); $el.next().find("a").addClass("active"); })
        $tdContent
            .find("a")
                .text(result.verse)
                .attr("data-result-index", i)
                .on("click", (event)=> {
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

        // $results.append(`
        //     <tr>
        //         <td class="book-name">${result.bookName} ${result.chapterIndex+1}:${result.verseIndex+1}</td>
        //         <td class="verse"><a href="" data-result-index="${i}" onclick="search2doUserInteraction(); searchMarkResultForHistory(event); event.stopPropagation(); event.preventDefault(); return false;">${result.verse}</a></td>
        //     </tr>
        // `);
    });

    $resultsContainer.append($results);

    // Scroll screen to search results
    $("html, body").animate({scrollTop:$("results").offset().top});

    if(event!==undefined) {
        event.stopPropagation();
        event.preventDefault();
    }
    return false;
    
} // search

function getRandomVerse() {
    // Get random contexts
    var book = bible.books[getRandomIndex(bible.books.length)];
    var chapterIndex = getRandomIndex(book.chapters.length);
    var chapter = book.chapters[chapterIndex];
    var verseIndex = getRandomIndex(chapter.length);
    //var verse = chapter[getRandomIndex(chapter.length)];
    var bookName = book.name;

    doUserInteractions(bookName, chapterIndex, verseIndex);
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

function scrollToElement($verse) {
    $('html,body').animate({
        scrollTop: $verse.offset().top-50
    });
}

function getRandomIndex(count) {
    return Math.floor(Math.random() * (count));
}

function slider(max) {
    var handle = $( "#custom-handle" );
    var $slider = $( "#slider" );
    var sliderOpts = {
        min: 1,
        max: max + 1,
        value: 1,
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
        $slider.slider("option", "value", 1);
        handle.text(1);
    } else {
        $slider.slider($.extend({}, sliderOpts, {
            create: function() {
                handle.text(1);
            }
        }));
    }

    if (typeof syncAudioVerseSlider === "function") {
        syncAudioVerseSlider(max, 1);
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
    }
}

function toggleSearchBar() {
    setSearchBarOpen(!$("#search-toolbar").hasClass("is-open"));
}

function searchMarkResultForHistory(event) {
    // $("#results .verse .active").removeClass("active"); // erase all previously clicked search hx
    $(event.target).addClass("active"); // add to search hx
}

function search2doUserInteraction() {
    var i = $(event.target).data("result-index"),
        result = results[i];

    doUserInteractions(result.bookName, result.chapterIndex, result.verseIndex);

    event.preventDefault();
    event.stopPropagation();
    return false;
}

function goToLastSearchClicked(event) {
    $el = $(event.target);
    $books = $("#books");

    $lastClickedSearch = $("#results .verse .active").first();
    if($lastClickedSearch.length>0)
        scrollToElement($lastClickedSearch);
}

function openAiBrowseModal() {
    var $modal = $("#ai-browse-modal");
    if (!$modal.length) return;
    $modal.removeClass("hidden").removeAttr("hidden");
    $("#ai-browse-btn").addClass("is-open").attr("aria-expanded", "true");
    setTimeout(function () {
        $("#ai-browse-input").trigger("focus").select();
    }, 30);
}

function closeAiBrowseModal() {
    var $modal = $("#ai-browse-modal");
    if (!$modal.length) return;
    $modal.addClass("hidden").attr("hidden", true);
    $("#ai-browse-btn").removeClass("is-open").attr("aria-expanded", "false");
}

function buildAiBrowseChatGptUrl(passage) {
    var context =
        "When linking to this Bible reader, use URLs like " +
        "https://wengindustries.com/app/sp/Bible/?view={\"book\":\"1 Corinthians\", \"chapter\":\"15\", \"verse\":\"1\"}&highlighted=[]# " +
        "where view is JSON with book (full name), chapter, and verse (start verse), and highlighted is a JSON array of verse numbers. " +
        "URL-encode the view and highlighted query values. Help me open or discuss this passage and provide a ready link.";
    var query = passage + "\n\n" + context;
    return "https://chatgpt.com/?q=" + encodeURIComponent(query);
}

function submitAiBrowse(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    var passage = $.trim($("#ai-browse-input").val() || "");
    if (!passage) {
        $("#ai-browse-input").trigger("focus");
        return false;
    }
    var url = buildAiBrowseChatGptUrl(passage);
    closeAiBrowseModal();
    window.open(url, "_blank", "noopener,noreferrer");
    return false;
}

$(function() {
    window.bible = {};
    window.book = {};
    $(function() {
        selectBible($("bibles .active"));
    });
    
    $("#books").on("change", (event, target) => {
        var bookOption = $("select")[0][$("select")[0].selectedIndex].innerText;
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
    $("#search-history").on("click", function (e) {
        goToLastSearchClicked(e);
    });
    $(document).on("mousedown", function (e) {
        if (!$("#search-toolbar").hasClass("is-open")) return;
        if ($(e.target).closest("#search-toolbar").length) return;
        if ($.trim($("#search").val() || "")) return;
        setSearchBarOpen(false);
    });
    $(document).on("keydown.searchbar", function (e) {
        if (e.key !== "Escape") return;
        if (!$("#search-toolbar").hasClass("is-open")) return;
        if (!$("#topics-modal").hasClass("hidden")) return;
        if (!$("#ai-browse-modal").hasClass("hidden")) return;
        setSearchBarOpen(false);
    });

    $("#ai-browse-btn").on("click", function (e) {
        e.preventDefault();
        openAiBrowseModal();
    });
    $("#ai-browse-form").on("submit", submitAiBrowse);
    $(document).on("click", "[data-ai-dismiss]", function (e) {
        e.preventDefault();
        closeAiBrowseModal();
    });
    $(document).on("keydown", function (e) {
        if (e.key === "Escape" && !$("#ai-browse-modal").hasClass("hidden")) {
            closeAiBrowseModal();
        }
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