<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST");
header("Access-Control-Allow-Headers: Content-Type");

require_once __DIR__ . "/db_redis.php";
require_once __DIR__ . "/db_mongo.php";

$method = $_SERVER["REQUEST_METHOD"];

// ── Helper: validate session via Redis ────────────────────────
function validateSession($redis, $token) {
    $data = $redis->get("session:" . $token);
    return $data ? json_decode($data, true) : null;
}

// ── GET : Fetch profile ───────────────────────────────────────
if ($method === "GET") {
    $token  = $_GET["token"]  ?? "";
    $userId = $_GET["userId"] ?? "";

    $session = validateSession($redis, $token);
    if (!$session || (string)$session["userId"] !== (string)$userId) {
        echo json_encode(["success" => false, "message" => "Unauthorized. Please login again."]);
        exit;
    }

    $profile = $mongoCollection->findOne(["userId" => $userId]);

    if ($profile) {
        $profileArr = [
            "name"        => $profile["name"]        ?? $session["name"],
            "email"       => $session["email"],
            "age"         => $profile["age"]         ?? "",
            "dob"         => $profile["dob"]         ?? "",
            "gender"      => $profile["gender"]      ?? "",
            "phone"       => $profile["phone"]       ?? "",
            "city"        => $profile["city"]        ?? "",
            "state"       => $profile["state"]       ?? "",
            "country"     => $profile["country"]     ?? "",
            "bio"         => $profile["bio"]         ?? "",
            "occupation"  => $profile["occupation"]  ?? "",
            "memberSince" => $profile["memberSince"] ?? date("M Y")
        ];
    } else {
        $profileArr = [
            "name"        => $session["name"],
            "email"       => $session["email"],
            "age"         => "",
            "dob"         => "",
            "gender"      => "",
            "phone"       => "",
            "city"        => "",
            "state"       => "",
            "country"     => "",
            "bio"         => "",
            "occupation"  => "",
            "memberSince" => date("M Y")
        ];
    }

    echo json_encode(["success" => true, "profile" => $profileArr]);

// ── POST : Update profile ─────────────────────────────────────
} elseif ($method === "POST") {
    $input = json_decode(file_get_contents("php://input"), true);

    $token  = $input["token"]  ?? "";
    $userId = $input["userId"] ?? "";

    $session = validateSession($redis, $token);
    if (!$session || (string)$session["userId"] !== (string)$userId) {
        echo json_encode(["success" => false, "message" => "Unauthorized. Please login again."]);
        exit;
    }

    // Build update data from whatever fields are sent
    $updateData = ["userId" => $userId, "updatedAt" => new MongoDB\BSON\UTCDateTime()];

    $fields = ["name","age","dob","gender","phone","city","state","country","bio","occupation","memberSince"];
    foreach ($fields as $field) {
        if (isset($input[$field])) {
            $updateData[$field] = trim($input[$field]);
        }
    }

    // Upsert into MongoDB
    $mongoCollection->updateOne(
        ["userId" => $userId],
        ["\$set" => $updateData],
        ["upsert" => true]
    );

    // Update name in Redis session if changed
    if (!empty($updateData["name"])) {
        $session["name"] = $updateData["name"];
        $ttl = $redis->ttl("session:" . $token);
        $redis->setEx("session:" . $token, max($ttl, 1), json_encode($session));
    }

    echo json_encode(["success" => true, "message" => "Profile updated successfully."]);

} else {
    echo json_encode(["success" => false, "message" => "Method not allowed."]);
}