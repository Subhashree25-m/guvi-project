<?php


$redis = new Redis();

try {
    $redis->connect("127.0.0.1", 6379);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Redis connection failed: " . $e->getMessage()]);
    exit;
}