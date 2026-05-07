<?php


require_once __DIR__ . "/../vendor/autoload.php";  

$mongoUri    = "mongodb://127.0.0.1:27017";
$mongoClient = new MongoDB\Client($mongoUri);


$mongoCollection = $mongoClient->guvi_intern->profiles;