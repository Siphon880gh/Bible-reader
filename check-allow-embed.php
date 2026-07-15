<?php
/* Deprecated: This tests if a link is iframeable (eg. you created a HTML summary versus external URL) against CORS policy. Now we just put a summary text in a div w/wo link */

function allowEmbed($url) {
    $header = @get_headers($url, 1);

    // URL okay?
    if (!$header || stripos($header[0], '200 ok') === false) return false;

    // Check X-Frame-Option
    elseif (isset($header['X-Frame-Options']) && (stripos($header['X-Frame-Options'], 'SAMEORIGIN') !== false || stripos($header['X-Frame-Options'], 'deny') !== false)) {
        return false;
    }

    // Everything passed? Return true!
    return true;
}
if(isset($_GET["url"])) {
    if(allowEmbed($_GET["url"]))
        echo json_encode(array("allowed"=>true));
    else
        echo json_encode(array("allowed"=>false));
}
?>