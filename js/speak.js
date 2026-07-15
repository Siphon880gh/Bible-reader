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

$(function() {
    $().articulate('rate', .7);
});