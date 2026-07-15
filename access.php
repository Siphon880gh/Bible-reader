<?php
    $synopsisPath = "Synopsis/synopsis.json";
    // TODO:  Not very secured because no hashing
    $password = "go";
    if(isset($_GET["password"]) && $_GET["password"]===$password) {
        if(isset($_GET["summary"]) && strlen($_GET["summary"])>0) {
                
            if(isset($_GET["title"]) && strlen($_GET["title"])>0) {
                // var_dump($_GET["title"]);
                // echo "<br/><br/>";
                // var_dump($_GET["summary"]);
                $txt = "";
                $txt = file_get_contents($synopsisPath, true);
                $objs = json_decode($txt, true); // books

                $requestTitle = $_GET["title"];
                $key = array_search($requestTitle, array_column($objs, 'titleMatch'));
                if($key!==false) {
                    $obj = $objs[$key]; // book

                    // Rewrite objs at obj key with new summary
                    $obj["synopsis"] = $_GET["summary"];
                    $objs[$key] = $obj;
                    $json = json_encode($objs);
                    // var_dump($json);
                    // die();
                    file_put_contents($synopsisPath, $json);
                    die();
                }
            }
        }
    }
    // echo json_encode(array("status"=>"false"));
    echo "failed";

?>