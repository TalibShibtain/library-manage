<?php
// db_connect.php
// This file contains the database connection logic.

// --- Database Configuration ---
// Replace these with your actual database credentials.
$db_host = 'localhost'; // Usually 'localhost'
$db_user = 'root';      // Your MySQL username
$db_pass = '';          // Your MySQL password
$db_name = 'library_system'; // The database name you created

// --- Establish Connection ---
try {
    // Create a new PDO instance for a more secure database connection.
    $pdo = new PDO("mysql:host=$db_host;dbname=$db_name;charset=utf8mb4", $db_user, $db_pass);

    // Set PDO error mode to exception to catch and handle errors gracefully.
    $pdo->setAttribute(PDO::ATTR_ERROR, PDO::ERROR_EXCEPTION);

    // Set the default fetch mode to associative array for easier handling of results.
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

} catch (PDOException $e) {
    // If the connection fails, stop the script and display a detailed error message.
    // In a production environment, you would log this error instead of showing it to the user.
    header('Content-Type: application/json');
    http_response_code(500); // Internal Server Error
    echo json_encode([
        'status' => 'error',
        'message' => 'Database connection failed: ' . $e->getMessage()
    ]);
    exit(); // Terminate the script
}

// The $pdo object is now ready to be used by other PHP scripts that include this file.
?>
