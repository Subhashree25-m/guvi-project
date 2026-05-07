<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, DELETE");
header("Access-Control-Allow-Headers: Content-Type");

require_once __DIR__ ."/db_mysql.php";
require_once __DIR__ ."/db_redis.php";

$method = $_SERVER["REQUEST_METHOD"];
$input  = json_decode(file_get_contents("php://input"), true);

// ── POST : Login ───────────────────────────────────────────────
if ($method === "POST") {
    if (!$input || empty($input["email"]) || empty($input["password"])) {
        echo json_encode(["success" => false, "message" => "Email and password are required."]);
        exit;
    }

    $email    = trim($input["email"]);
    $password = trim($input["password"]);

    try {
        // Fetch user – prepared statement
        $stmt = $pdo->prepare("SELECT id, name, password FROM users WHERE email = ?");
        $stmt->execute([$email]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$user || !password_verify($password, $user["password"])) {
            echo json_encode(["success" => false, "message" => "Invalid email or password."]);
            exit;
        }

        // Generate session token
        $token = bin2hex(random_bytes(32));

        // Store session in Redis (expires in 2 hours)
        $redis->setEx("session:" . $token, 7200, json_encode([
            "userId" => $user["id"],
            "name"   => $user["name"],
            "email"  => $email
        ]));

        echo json_encode([
            "success" => true,
            "token"   => $token,
            "userId"  => $user["id"],
            "name"    => $user["name"]
        ]);
    } catch (PDOException $e) {
        echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
    }

// ── DELETE : Logout ────────────────────────────────────────────
} elseif ($method === "DELETE") {
    if (!empty($input["token"])) {
        $redis->del("session:" . $input["token"]);
    }
    echo json_encode(["success" => true, "message" => "Logged out."]);

} else {
    echo json_encode(["success" => false, "message" => "Method not allowed."]);
}