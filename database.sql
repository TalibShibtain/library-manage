-- This SQL script creates the database and tables for your Library Management System.
--
-- How to use:
-- 1. Open your MySQL management tool (like phpMyAdmin).
-- 2. Create a new database named 'library_system'.
-- 3. Select the 'library_system' database.
-- 4. Go to the 'SQL' tab and paste the entire content of this file.
-- 5. Click 'Go' or 'Execute' to run the script.

CREATE DATABASE IF NOT EXISTS `library_system`;
USE `library_system`;

-- Table structure for table `books`
CREATE TABLE `books` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(255) NOT NULL,
  `author` VARCHAR(255) NOT NULL,
  `isbn` VARCHAR(20) UNIQUE NOT NULL,
  `quantity` INT(11) NOT NULL,
  `available` INT(11) NOT NULL,
  `added_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Sample data for `books` table
INSERT INTO `books` (`title`, `author`, `isbn`, `quantity`, `available`) VALUES
('The Great Gatsby', 'F. Scott Fitzgerald', '9780743273565', 5, 5),
('To Kill a Mockingbird', 'Harper Lee', '9780061120084', 3, 3),
('1984', 'George Orwell', '9780451524935', 7, 7),
('Pride and Prejudice', 'Jane Austen', '9780141439518', 4, 4),
('The Catcher in the Rye', 'J.D. Salinger', '9780316769488', 2, 2);


-- Table structure for table `members`
CREATE TABLE `members` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) UNIQUE NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `join_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Sample data for `members` table
INSERT INTO `members` (`name`, `email`, `phone`) VALUES
('Alice Johnson', 'alice@example.com', '123-456-7890'),
('Bob Smith', 'bob@example.com', '987-654-3210');


-- Table structure for table `borrows`
CREATE TABLE `borrows` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `book_id` INT(11) NOT NULL,
  `member_id` INT(11) NOT NULL,
  `borrow_date` DATE NOT NULL,
  `due_date` DATE NOT NULL,
  `return_date` DATE DEFAULT NULL,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`book_id`) REFERENCES `books`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- Table structure for table `fines`
CREATE TABLE `fines` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `borrow_id` INT(11) NOT NULL,
  `member_id` INT(11) NOT NULL,
  `amount` DECIMAL(10, 2) NOT NULL,
  `status` ENUM('UNPAID', 'PAID') NOT NULL DEFAULT 'UNPAID',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`borrow_id`) REFERENCES `borrows`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
