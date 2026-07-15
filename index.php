<!DOCTYPE html>
<html lang="en">
  <head>
   <title>Bible</title>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no">
    <link rel="icon" href="/favicon.ico?v=1.1">

    <!-- jQuery and Bootstrap  -->
    <link rel="stylesheet" href="https://maxcdn.bootstrapcdn.com/bootstrap/3.3.6/css/bootstrap.min.css">    
    <script src="https://code.jquery.com/jquery-2.1.4.min.js"></script>
    <link rel="stylesheet" href="https://use.fontawesome.com/releases/v5.2.0/css/all.css" integrity="sha384-hWVjflwFxL6sNzntih27bfxkr27PmbbK/iSvJ+a4+0owXq79v+lsFkW54bOGbiDQ" crossorigin="anonymous">

    <link href="css/elements.css" rel="stylesheet"/>

    <style>
    .hidden {
        display: none;
    }
    #scroll-back-down {
        opacity: .75;
    }
    #scroll-back-down:hover {
        opacity: 1;
    }
    .clickable {
        cursor: pointer;
    }
    </style>


</head>
    <body>
        <div class="container">
        <h1 style="cursor:pointer;" onclick="window.location.href='./'">Bible</h1>
        <h6>By Weng Fei Fung.</h6>
        <div>
<a target="_blank" href="https://github.com/Siphon880gh" rel="nofollow"><img src="https://img.shields.io/badge/GitHub--blue?style=social&logo=GitHub" alt="Github" data-canonical-src="https://img.shields.io/badge/GitHub--blue?style=social&logo=GitHub" style="max-width:10ch;"></a>
<a target="_blank" href="https://www.linkedin.com/in/weng-fung/" rel="nofollow"><img src="https://img.shields.io/badge/LinkedIn-blue?style=flat&logo=linkedin&labelColor=blue" alt="Linked-In" data-canonical-src="https://img.shields.io/badge/LinkedIn-blue?style=flat&amp;logo=linkedin&amp;labelColor=blue" style="max-width:10ch;"></a>
<a target="_blank" href="https://www.youtube.com/@WayneTeachesCode/" rel="nofollow"><img src="https://img.shields.io/badge/Youtube-red?style=flat&logo=youtube&labelColor=red" alt="Youtube" data-canonical-src="https://img.shields.io/badge/Youtube-red?style=flat&amp;logo=youtube&amp;labelColor=red" style="max-width:10ch;"></a>  
        </div>

        <div style="position:fixed;bottom:10px;right:10px;font-size:20px; display:none;">
            <span class="fa fa-save" style="cursor:pointer;" onclick='alert("Coming Soon! Stay tuned. -Weng");'></span>
            <span class="fa fa-save" style="visibility:hidden;"></span>
            <span class="fa fa-list" style="cursor:pointer;" onclick='alert("Coming Soon! Stay tuned. -Weng");'></span>
        </div>

        <bibles style="position:absolute;top:10px;right:10px;">
        <a href="#" data-src="Bible/json/en_bbe.json" data-copyright="" data-restriction="" onclick="$('summary').text('').css('display', 'none'); selectBible()" class="active">BE</a>
        |
        <a href="#" data-src="Bible/json/en_kjv.json" data-copyright="" data-restriction="" onclick="$('summary').text('').css('display', 'none'); selectBible()">KJV</a>
        </bibles>
         

        <div style="margin-top:2rem;">
            <select id="books" style="display:inline-block; margin-bottom: 1rem; color:#4747e2; border-color:blue; border-width:1.4px;">
                <option id="status-choosing" value="blank">Loading Books</option>
            </select>
            <span id="switch-book">
                <span>&nbsp;&nbsp;&nbsp;</span>
                <a href="javascript:void(0);" onclick="prevBook()" class="fa fa-caret-left"></a>
                <span>&nbsp;&nbsp;&nbsp;</span>
                <a href="javascript:void(0);" onclick="nextBook()" class="fa fa-caret-right"></a>
            </span>
            <!-- &nbsp;&nbsp;
            <span id="synopsis-wrapper"><span class="fa fa-book" style="cursor:pointer;" onclick="showSynopsis(event);" data-toggle="toolbar" title="Get a synopsis for the current book"></span>&nbsp;&nbsp;</span> -->
            <br/>

            <span class="fa fa-angle-double-right" onclick="getNextBook();" style="cursor:pointer;" data-toggle="toolbar" title="Next book"></span>&nbsp;&nbsp;
            <span id="search-toolbar">
                <span class="fa fa-search" onclick='toggleSearchBar()' style="cursor:pointer;"></span>

                <form id="search-form"><input type="text" class="d-none" id="search" placeholder="Book title or verse word" style="border-radius:5px;"/></form>

                <span class="fa fa-arrow-circle-right d-none" onclick="$(this).prev().trigger('submit');"
                    style="cursor:pointer;"></span>
                <span class="separator d-none" style="font-weight:200; color:#ccc;">&nbsp;|&nbsp;</span>

                <span class="fa fa-history d-none" onclick='goToLastSearchClicked(event)' style="cursor:pointer;" data-toggle="toolbar" title="Goes to last clicked search result. So you can jump back and forth between reading a verse and where you left off on your verse search results."></span>
            </span>
        </div>


        <div>
                    <div style="display: inline-block;">
                        <span>Play the text</span>
                        &nbsp;
                        <span class="fa fa-play" 
                            onclick="toggleSpeak();"
                            style="cursor:pointer; margin-top:20px;"
                            data-toggle="toolbar"
                            title="<b>Read the chapter</b><br>Not playing? Click <span class='fa fa-question'></span>"
                            data-html="true"
                            >&nbsp;&nbsp;&nbsp;&nbsp;</span>
                    </div>

                    <div style="display: inline-block;">
                        <span class="fa fa-random" onclick="getRandomVerse();" style="cursor:pointer;" data-toggle="toolbar" title="Randomize book/chapter/verse"></span>&nbsp;&nbsp;&nbsp;
                    </div>

                    <div id="speed-modes-wrapper" style="display: inline-block;">
                        &nbsp;
                        <span class="fa fa-cog btnx clickable" onclick="togglePlayModes()"></span>
                        <span id="speed-modes"style="display:none; font-size:8px; vertical-align:middle;">
                            <span onclick="$('#speed-modes span').removeClass('active'); $(this).addClass('active'); $().articulate('stop'); $().articulate('rate', 1.3); $('verses').articulate('speak');" style="cursor:pointer;">Fast</span>
                            |
                            <span onclick="$('#speed-modes span').removeClass('active'); $(this).addClass('active'); $().articulate('stop'); $().articulate('rate', 1.3); $('verses').articulate('speak');" style="cursor:pointer;">Normal</span>
                            |
                            <span onclick="$('#speed-modes span').removeClass('active'); $(this).addClass('active'); $().articulate('stop'); $().articulate('rate', 1.3); $('verses').articulate('speak');" style="cursor:pointer;">Medium</span>
                            |
                            <span onclick="$('#speed-modes span').removeClass('active'); $(this).addClass('active'); $().articulate('stop'); $().articulate('rate', 1.3); $('verses').articulate('speak');" style="cursor:pointer;;">Slow</span>
                            &nbsp;
                        </span>
                    </div>
                    &nbsp;&nbsp;&nbsp;

                    <span id="help-read-text-btn" class="fa fa-question clickable" 
                            onclick="$('#help-read-text').toggle('show')"
                            data-toggle="toolbar"
                            title="Not playing?"
                            >&nbsp;</span>

                    <span id="help-read-text" style="display: none; margin-top:0; font-size:8px;">If not playing on your iPhone, look at the mute switch (red is mute) or just use headphones (<span class="fa fa-headphones"></span>).</span>
                    <!--
                        Mobile: <span class="fa fa-mobile"></span>
                        Tablets, computers, stereos:
                        On tablets and computers, this can play on stereo: <span class="fa fa-tablet"></span>-<span class="fa fa-volume-up"></span>, <span class="fa fa-laptop">-<span class="fa fa-volume-up"></span>.</span>
                    --> 
         </div> <br/>

        <div class="input-form" style="margin-top: -10px; margin-bottom: 5px;">
            <label for="volume" style="font-weight:400;">Set volume (eg. 0.5)&nbsp;&nbsp;</label>
            <input id="volume" type="number" value="1" min="0" max="1" step="0.1" onchange="if(parseInt($(this).val())<0 || parseInt($(this).val())>1) $(this).val(1); $().articulate('volume', $(this).val());" style="width:8ch;" />
        </div> <!-- Setting loop delay -->

        <summary class="panel panel-info center-block-off max-width text-info small" style='display:none;'></summary>

        <div style="margin-top:2rem;">
            <div id="chapter-wrapper"><span>Chapters: </span>
                <a href="#" data-rapid-display-default="inline" data-rapid-display='$("chapters").text().length' style="font-size:2rem; display:none;" onclick='var $prev=$("chapters .active").prev(); showChapter($prev.text()); $prev.click();'><</a>
                <chapters></chapters>
                <a href="#" data-rapid-display-default="inline" data-rapid-display='$("chapters").text().length' style="font-size:2rem; display:none;" onclick='var $next=$("chapters .active").next(); showChapter($next.text()); $next.click();'>></a>
            </div>
        </div>

        <div id="slider" style="margin-top:0.5rem; font-size:8px; display:none;">
            <div id="custom-handle" class="ui-slider-handle"></div>
        </div>
        
        <verses></verses>
        <results></results>

        <div id="copyright"></div>

        <template id="books-template">
            <option id="status-choosing" value="Choose book">Choose book</option>
            {{#books}}
                <option value="{{name}}">{{name}}</option>
            {{/books}}
        </template>

        </div><!-- container -->

        <div id="scroll-back-down" class="hidden" style="position:fixed; bottom:5px; right:5px;">
            <a href="javascript:void(0)" onclick="restoreScrollPosition()">
                <span class="fa fa-caret-square-down"></span>
            </a>
        </div>
        
        <div id="notify-updated" style="display:none; position: fixed; bottom: 5px; right: 5px; background-color:lightgreen; color:green; border:1px solid green; opacity:.75; border-radius:10px; padding: 5px;">&nbsp;Saved&nbsp;</div>

        <!-- Modal -->
        <!-- <div id="synopsisModal" class="modal fade" role="dialog">
        <div class="modal-dialog">

            <div class="modal-content">
            <div class="modal-header">
                <button type="button" class="close" data-dismiss="modal">&times;</button>
                <h4 class="modal-title">Modal Header</h4>
            </div>
            <div class="modal-body">
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-default" data-dismiss="modal">Close</button>
            </div>
            </div>

        </div>
        </div> -->

        <!-- jQuery UI -->
        <link href="https://code.jquery.com/ui/1.11.3/themes/ui-lightness/jquery-ui.css" rel="stylesheet"/>
        <script src="https://code.jquery.com/ui/1.11.4/jquery-ui.min.js"></script>
        <script src="https://cdn.jsdelivr.net/npm/jquery-ui-touch-punch@0.2.3/jquery.ui.touch-punch.min.js"></script>
        
        <script src="https://cdn.jsdelivr.net/npm/handlebars@4.0.5/dist/handlebars.min.js"></script>
        <script src="https://maxcdn.bootstrapcdn.com/bootstrap/3.3.6/js/bootstrap.min.js"></script>

        <script src="js/vendors/articulate.js/articulate.min.js"></script>
        <script src="js/speak.js"></script>

        <script src="js/synopsis.js"></script>
        <script src="js/bible.js"></script>

        <!-- Helper functions -->
        <script src="js/directives.js"></script>

        <script src="https://rawcdn.githack.com/websanova/js-url/13a3d2725c8a6d59f7d7287f4abb1638801a5dde/url.min.js"></script>
        <!-- https://github.com/websanova/js-url -->

        <!-- Detect swipe left and swipe right -->
        <script src="https://hammerjs.github.io/dist/hammer.min.js"></script>

   
    </body>
</html>