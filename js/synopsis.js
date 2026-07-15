window.synopsisList = [];
window.oldSynopsis = "";
$(function() {
    // $.ajaxSetup({ cache: false }); // developmental environment
    $.getJSON("Synopsis/synopsis.json").done( (json) => {
        // console.log(json);
        // var $synopsisIcon = $(".fa-book");
        window.synopsisList = json;

        // Deprecated: This shows the summary icon if a synopsis exists for a book
        // Now ready to let user load synopses 
        // setInterval( ()=>{
        //     bookIndex = $("#books")[0].selectedIndex;
        //     if(bookIndex>0) {
        //         $synopsisIcon.show();
        //     } else {
        //         $synopsisIcon.hide();
        //     }
        //     //console.log($("#books")[0].selectedIndex, $synopsisIcon.length)
        // }, 200);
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
            // const filterTasks = (taskArray, obj) => taskArray.filter( 
            //     task => {
            //         Object.keys(task).some( key => obj[key] && obj[key]==task[key])
            //     });
            // const filterTasks = (taskArray, )
            // filterTasks(synopsisList,{titleMatch: title});
            var i = synopsisList.findIndex((obj)=> { return obj.titleMatch.match(new RegExp(titleSelected, 'i')); });
            // console.log(i);
            synopsisList[i].synopsis = $("#summary").html();

        } // else
     });
}

/**
 * Function: showSynopsis
 * Desc: Shows links to synopsis etc for the selected book
 */
function showSynopsis() {
    var bookIndex = $("#books")[0].selectedIndex;
    // if(bookIndex===0) return;

    var bookSelected = $("#books")[0][bookIndex];
    var titleMatch = $(bookSelected).text();

    var matched=false,
        matchedSynopsis = "",
        matchedLinks = [];

    for(var i=0; i<window.synopsisList.length; i++) {
        if(window.synopsisList[i].titleMatch.toLowerCase().match(titleMatch.toLowerCase())!==null) {
            matched = true;
            matchedSynopsis = window.synopsisList[i].synopsis;
            // debugger;
            if(window.synopsisList[i].links && window.synopsisList[i].links.length>0) {
                matchedLinks = window.synopsisList[i].links;
            }
            break;
        }
    } // for

    // debugger;
    
    if(matched) {
        // debugger;
            $("summary").css("display", "block");
            $("summary").html("");
            if(matchedSynopsis.length) {
                // alert(matchedSynopsis);
                $("summary").append(`<p id="summary" contenteditable="true" onblur="changedSummary();">${matchedSynopsis}</p>`);
                window.oldSynopsis = matchedSynopsis;
            } else {
                if(matchedLinks.length===0) {
                    // $("summary").text("");
                } else {
                    $("summary").append("<p>More info:</p>");
                }
            }

            matchedLinks.forEach((matchedLink) => { 
                let anyIcon = ""; 
                if(matchedLink.indexOf("youtube.com")>-1 && matchedLink.indexOf("cartoon")>-1)
                    anyIcon = "<span class='icon-play-video'></span>";
                else if(matchedLink.indexOf("youtube.com")>-1 && matchedLink.indexOf("sermon")>-1)
                    anyIcon = "<span class='icon-play-video blue'></span>";
                else if(matchedLink.indexOf("quizlet.com")>-1)
                    anyIcon = '<span style="margin-right: 1ch;"><img src="img/quizlet.png" style="height:15px; width:15px;"></img></span>';
                else {
                    anyIcon = '<span class="fa fa-graduation-cap"></span>';
                }
                var html = `<p><a target="_blank" href="${matchedLink}">${anyIcon}${matchedLink.substr(0, 25)}...</a></p>`;
                $("summary").append(html);
            });

            // window.open(matchedLink);
            // $("#synopsisModal .modal-body").html("");

            // var $iframe = $(`<iframe 
            // src="${matchedLink}"></iframe>`);
            // $iframe.css("width", "100%").css("height", "80vh");
            // $iframe.on("message", (msg) => {alert(msg)});

            // Modal will fail if external website has set set 'X-Frame-Options' to 'sameorigin'.
            
            // $.getJSON("check-allow-embed.php", {url: matchedLink})
            //     .done( (data) => {
            //         // if($("#synopsisModal .modal-body iframe").length===0) {
            //         if(!data.allowed) {
            //             window.open(matchedLink);
            //         } else {
            //             $("#synopsisModal .modal-body").append($iframe);
            //             $('#synopsisModal').modal('show');
            //         }
            // }); // done
            // } else {
                // var w = window.open('', '_blank');
                // w.document.body.innerHTML = matchedSynopsis;
                // $("#synopsisModal .modal-body").html("");
                    
                // $("#synopsisModal .modal-body")
                //     .html(`<p>${matchedSynopsis}</p>`);
                // $('#synopsisModal').modal('show');
            // }
        } // matched
        else {
            $("summary").css("display", "none");
        }
} // showSynopsis