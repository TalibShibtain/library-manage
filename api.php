<?php
// api.php
// This is the central API file that handles all backend operations.

// --- Headers ---
// Allow requests from any origin (for development purposes).
header("Access-Control-Allow-Origin: *");
// Specify allowed HTTP methods.
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
// Specify allowed headers.
header("Access-Control-Allow-Headers: Content-Type, Authorization");
// Set the content type of the response to JSON.
header('Content-Type: application/json');

// --- Pre-flight request handling ---
// The browser sends an OPTIONS request before a POST request to check CORS policy.
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit;
}

// --- Include Database Connection ---
require 'db_connect.php';

// --- Define Constants ---
define('FINE_PER_DAY', 0.50); // Fine amount per day (e.g., 0.50 currency units)

// --- Main API Logic ---
// Get the action from the query string (e.g., api.php?action=getBooks)
$action = $_GET['action'] ?? '';
// Get the request body for POST requests
$input = json_decode(file_get_contents('php://input'), true);

try {
    switch ($action) {
        // --- Book Actions ---
        case 'getBooks':
            $stmt = $pdo->query("SELECT * FROM books ORDER BY title ASC");
            echo json_encode($stmt->fetchAll());
            break;

        case 'addBook':
            $sql = "INSERT INTO books (title, author, isbn, quantity, available) VALUES (?, ?, ?, ?, ?)";
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$input['title'], $input['author'], $input['isbn'], $input['quantity'], $input['quantity']]);
            echo json_encode(['status' => 'success', 'message' => 'Book added successfully']);
            break;

        // --- Member Actions ---
        case 'getMembers':
            $stmt = $pdo->query("SELECT * FROM members ORDER BY name ASC");
            echo json_encode($stmt->fetchAll());
            break;

        case 'addMember':
            $sql = "INSERT INTO members (name, email, phone) VALUES (?, ?, ?)";
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$input['name'], $input['email'], $input['phone']]);
            echo json_encode(['status' => 'success', 'message' => 'Member added successfully']);
            break;

        // --- Borrow Actions ---
        case 'getBorrows':
            $sql = "SELECT b.id, bo.title, m.name as member_name, b.borrow_date, b.due_date, b.return_date
                    FROM borrows b
                    JOIN books bo ON b.book_id = bo.id
                    JOIN members m ON b.member_id = m.id
                    ORDER BY b.borrow_date DESC";
            $stmt = $pdo->query($sql);
            echo json_encode($stmt->fetchAll());
            break;

        case 'borrowBook':
            $pdo->beginTransaction();
            // Check if book is available
            $stmt = $pdo->prepare("SELECT available FROM books WHERE id = ?");
            $stmt->execute([$input['book_id']]);
            $available = $stmt->fetchColumn();

            if ($available > 0) {
                // Insert into borrows table
                $borrow_date = date('Y-m-d');
                $due_date = date('Y-m-d', strtotime('+14 days')); // 14-day loan period
                $sql = "INSERT INTO borrows (book_id, member_id, borrow_date, due_date) VALUES (?, ?, ?, ?)";
                $stmt = $pdo->prepare($sql);
                $stmt->execute([$input['book_id'], $input['member_id'], $borrow_date, $due_date]);

                // Decrement available book count
                $sql = "UPDATE books SET available = available - 1 WHERE id = ?";
                $stmt = $pdo->prepare($sql);
                $stmt->execute([$input['book_id']]);

                $pdo->commit();
                echo json_encode(['status' => 'success', 'message' => 'Book borrowed successfully']);
            } else {
                $pdo->rollBack();
                echo json_encode(['status' => 'error', 'message' => 'Book is not available']);
            }
            break;

        case 'returnBook':
            $borrow_id = $input['borrow_id'];
            $pdo->beginTransaction();

            // Get borrow details
            $stmt = $pdo->prepare("SELECT * FROM borrows WHERE id = ? AND return_date IS NULL");
            $stmt->execute([$borrow_id]);
            $borrow = $stmt->fetch();

            if ($borrow) {
                $return_date = date('Y-m-d');
                // Update return date
                $stmt = $pdo->prepare("UPDATE borrows SET return_date = ? WHERE id = ?");
                $stmt->execute([$return_date, $borrow_id]);

                // Increment available book count
                $stmt = $pdo->prepare("UPDATE books SET available = available + 1 WHERE id = ?");
                $stmt->execute([$borrow['book_id']]);

                // Check for fines
                $due_date_time = new DateTime($borrow['due_date']);
                $return_date_time = new DateTime($return_date);
                if ($return_date_time > $due_date_time) {
                    $interval = $return_date_time->diff($due_date_time);
                    $days_late = $interval->days;
                    $fine_amount = $days_late * FINE_PER_DAY;

                    // Add fine to fines table
                    $sql = "INSERT INTO fines (borrow_id, member_id, amount) VALUES (?, ?, ?)";
                    $stmt = $pdo->prepare($sql);
                    $stmt->execute([$borrow_id, $borrow['member_id'], $fine_amount]);
                }
                $pdo->commit();
                echo json_encode(['status' => 'success', 'message' => 'Book returned successfully']);
            } else {
                $pdo->rollBack();
                echo json_encode(['status' => 'error', 'message' => 'This book has already been returned or the record is invalid.']);
            }
            break;

        // --- Fine Actions ---
        case 'getFines':
            $sql = "SELECT f.id, m.name as member_name, f.amount, f.status, f.created_at
                    FROM fines f
                    JOIN members m ON f.member_id = m.id
                    WHERE f.status = 'UNPAID'
                    ORDER BY f.created_at DESC";
            $stmt = $pdo->query($sql);
            echo json_encode($stmt->fetchAll());
            break;

        case 'payFine':
            $sql = "UPDATE fines SET status = 'PAID' WHERE id = ?";
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$input['fine_id']]);
            echo json_encode(['status' => 'success', 'message' => 'Fine marked as paid']);
            break;
            
        // --- Dashboard Stats ---
        case 'getStats':
            $totalBooks = $pdo->query("SELECT SUM(quantity) FROM books")->fetchColumn();
            $totalMembers = $pdo->query("SELECT COUNT(id) FROM members")->fetchColumn();
            $issuedBooks = $pdo->query("SELECT COUNT(id) FROM borrows WHERE return_date IS NULL")->fetchColumn();
            $unpaidFines = $pdo->query("SELECT SUM(amount) FROM fines WHERE status = 'UNPAID'")->fetchColumn();
            
            echo json_encode([
                'totalBooks' => (int)$totalBooks,
                'totalMembers' => (int)$totalMembers,
                'issuedBooks' => (int)$issuedBooks,
                'unpaidFines' => (float)$unpaidFines
            ]);
            break;

        default:
            http_response_code(404); // Not Found
            echo json_encode(['status' => 'error', 'message' => 'Action not found']);
            break;
    }
} catch (PDOException $e) {
    // If any database error occurs during the operations, send a 500 error.
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'An API error occurred: ' . $e->getMessage()]);
}
?>
