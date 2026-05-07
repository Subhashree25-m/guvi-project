<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, DELETE");
header("Access-Control-Allow-Headers: Content-Type");

require_once __DIR__ . "/db_mysql.php";
require_once __DIR__ . "/db_redis.php";

$method = $_SERVER["REQUEST_METHOD"];


// ─────────────────────────────────────────────────────────────
// REGISTER USER
// ─────────────────────────────────────────────────────────────
if ($method === "POST") {

    $input = json_decode(file_get_contents("php://input"), true);

    if (
        !$input ||
        empty($input["name"]) ||
        empty($input["email"]) ||
        empty($input["password"])
    ) {
        echo json_encode([
            "success" => false,
            "message" => "All fields are required."
        ]);
        exit;
    }

    $name     = trim($input["name"]);
    $email    = trim($input["email"]);
    $password = password_hash(trim($input["password"]), PASSWORD_BCRYPT);

    try {

        // Check duplicate email
        $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->execute([$email]);

        if ($stmt->fetch()) {
            echo json_encode([
                "success" => false,
                "message" => "Email already registered."
            ]);
            exit;
        }

        // Insert new user
        $stmt = $pdo->prepare("
            INSERT INTO users (name, email, password)
            VALUES (?, ?, ?)
        ");

        $stmt->execute([$name, $email, $password]);

        echo json_encode([
            "success" => true,
            "message" => "Registration successful."
        ]);

    } catch (PDOException $e) {

        echo json_encode([
            "success" => false,
            "message" => "Database error: " . $e->getMessage()
        ]);
    }

}


// ─────────────────────────────────────────────────────────────
// DELETE ACCOUNT
// ─────────────────────────────────────────────────────────────
elseif ($method === "DELETE") {

    $input = json_decode(file_get_contents("php://input"), true);

    $userId = $input["userId"] ?? "";
    $token  = $input["token"] ?? "";

    if (empty($userId) || empty($token)) {
        echo json_encode([
            "success" => false,
            "message" => "Missing userId or token."
        ]);
        exit;
    }

    // Validate session in Redis
    $session = $redis->get("session:" . $token);

    if (!$session) {
        echo json_encode([
            "success" => false,
            "message" => "Unauthorized."
        ]);
        exit;
    }

    $sessionData = json_decode($session, true);

    if ((string)$sessionData["userId"] !== (string)$userId) {
        echo json_encode([
            "success" => false,
            "message" => "Invalid session."
        ]);
        exit;
    }

    try {

        // Delete user from MySQL
        $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
        $stmt->execute([$userId]);

        // Remove Redis session
        $redis->del("session:" . $token);

        echo json_encode([
            "success" => true,
            "message" => "Account deleted successfully."
        ]);

    } catch (PDOException $e) {

        echo json_encode([
            "success" => false,
            "message" => "Database error: " . $e->getMessage()
        ]);
    }

}


// ─────────────────────────────────────────────────────────────
// INVALID METHOD
// ─────────────────────────────────────────────────────────────
else {

    echo json_encode([
        "success" => false,
        "message" => "Method not allowed."
    ]);

}
?>