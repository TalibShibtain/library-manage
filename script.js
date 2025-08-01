// script.js

document.addEventListener('DOMContentLoaded', () => {
    // --- Configuration ---
    const API_URL = 'api.php'; // Your backend API endpoint
    const YOUR_UPI_ID = 'mdshabiralam0'; // IMPORTANT: Replace with your UPI ID
    const YOUR_NAME = 'Library Management System'; // IMPORTANT: Replace with your name or library's name

    // --- DOM Element References ---
    const navLinks = document.querySelectorAll('.nav-link');
    const pages = document.querySelectorAll('.page');
    const modal = document.getElementById('modal');
    const modalBody = document.getElementById('modalBody');
    const closeModalBtn = document.querySelector('.close-btn');

    // --- State Management ---
    let booksData = [];
    let membersData = [];

    // --- API Helper Function ---
    async function apiRequest(action, method = 'GET', data = null) {
        const url = `${API_URL}?action=${action}`;
        const options = {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };
        if (data && method !== 'GET') {
            options.body = JSON.stringify(data);
        }

        try {
            const response = await fetch(url, options);
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Network response was not ok');
            }
            // For methods that might not return a body (like some POSTs)
            const contentType = response.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
                return response.json();
            } else {
                return { status: 'success' };
            }
        } catch (error) {
            console.error('API Error:', error);
            alert(`An error occurred: ${error.message}`);
            return null;
        }
    }

    // --- Page Navigation Logic ---
    function showPage(targetId) {
        pages.forEach(page => page.classList.remove('active'));
        document.getElementById(targetId).classList.add('active');

        navLinks.forEach(link => link.classList.remove('active'));
        document.querySelector(`.nav-link[data-target="${targetId}"]`).classList.add('active');

        // Load data for the shown page
        loadPageData(targetId);
    }

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = e.currentTarget.dataset.target;
            showPage(targetId);
        });
    });

    // --- Modal Logic ---
    function showModal(content) {
        modalBody.innerHTML = content;
        modal.style.display = 'flex';
    }

    function hideModal() {
        modal.style.display = 'none';
        modalBody.innerHTML = '';
    }

    closeModalBtn.addEventListener('click', hideModal);
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            hideModal();
        }
    });

    // --- Data Loading and Rendering ---
    async function loadPageData(pageId) {
        switch (pageId) {
            case 'dashboard':
                loadDashboardStats();
                break;
            case 'books':
                loadBooks();
                break;
            case 'members':
                loadMembers();
                break;
            case 'borrows':
                loadBorrows();
                break;
            case 'fines':
                loadFines();
                break;
        }
    }

    async function loadDashboardStats() {
        const stats = await apiRequest('getStats');
        if (stats) {
            document.getElementById('stat-total-books').textContent = stats.totalBooks || 0;
            document.getElementById('stat-total-members').textContent = stats.totalMembers || 0;
            document.getElementById('stat-issued-books').textContent = stats.issuedBooks || 0;
            document.getElementById('stat-unpaid-fines').textContent = (stats.unpaidFines || 0).toFixed(2);
        }
    }

    async function loadBooks() {
        booksData = await apiRequest('getBooks');
        renderBooks(booksData);
    }

    function renderBooks(books) {
        const tableBody = document.querySelector('#booksTable tbody');
        tableBody.innerHTML = books && books.length > 0 ? books.map(book => `
            <tr>
                <td>${book.title}</td>
                <td>${book.author}</td>
                <td>${book.isbn}</td>
                <td>${book.quantity}</td>
                <td>${book.available}</td>
            </tr>
        `).join('') : '<tr><td colspan="5">No books found.</td></tr>';
    }
    
    document.getElementById('searchBookInput').addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const filteredBooks = booksData.filter(book => 
            book.title.toLowerCase().includes(searchTerm) || 
            book.author.toLowerCase().includes(searchTerm)
        );
        renderBooks(filteredBooks);
    });

    async function loadMembers() {
        membersData = await apiRequest('getMembers');
        const tableBody = document.querySelector('#membersTable tbody');
        tableBody.innerHTML = membersData && membersData.length > 0 ? membersData.map(member => `
            <tr>
                <td>${member.name}</td>
                <td>${member.email}</td>
                <td>${member.phone}</td>
                <td>${new Date(member.join_date).toLocaleDateString()}</td>
            </tr>
        `).join('') : '<tr><td colspan="4">No members found.</td></tr>';
    }

    async function loadBorrows() {
        const borrows = await apiRequest('getBorrows');
        const tableBody = document.querySelector('#borrowsTable tbody');
        tableBody.innerHTML = borrows && borrows.length > 0 ? borrows.map(borrow => `
            <tr>
                <td>${borrow.title}</td>
                <td>${borrow.member_name}</td>
                <td>${new Date(borrow.borrow_date).toLocaleDateString()}</td>
                <td>${new Date(borrow.due_date).toLocaleDateString()}</td>
                <td>${borrow.return_date ? new Date(borrow.return_date).toLocaleDateString() : 'Not Returned'}</td>
            </tr>
        `).join('') : '<tr><td colspan="5">No borrow records found.</td></tr>';
    }

    async function loadFines() {
        const fines = await apiRequest('getFines');
        const tableBody = document.querySelector('#finesTable tbody');
        tableBody.innerHTML = fines && fines.length > 0 ? fines.map(fine => `
            <tr>
                <td>${fine.member_name}</td>
                <td>$${parseFloat(fine.amount).toFixed(2)}</td>
                <td>${new Date(fine.created_at).toLocaleDateString()}</td>
                <td><span class="status-${fine.status.toLowerCase()}">${fine.status}</span></td>
                <td>
                    <button class="btn-primary btn-sm" onclick="handlePayFine(${fine.id}, ${fine.amount})">Pay Fine</button>
                </td>
            </tr>
        `).join('') : '<tr><td colspan="5">No pending fines.</td></tr>';
    }

    // --- Event Handlers for Buttons ---
    document.getElementById('addBookBtn').addEventListener('click', showAddBookForm);
    document.getElementById('addMemberBtn').addEventListener('click', showAddMemberForm);
    document.getElementById('borrowBookBtn').addEventListener('click', showBorrowBookForm);
    document.getElementById('returnBookBtn').addEventListener('click', showReturnBookForm);

    // --- Form Display Functions ---
    function showAddBookForm() {
        showModal(`
            <h2>Add New Book</h2>
            <form id="addBookForm">
                <div class="form-group">
                    <label for="title">Title</label>
                    <input type="text" id="title" required>
                </div>
                <div class="form-group">
                    <label for="author">Author</label>
                    <input type="text" id="author" required>
                </div>
                <div class="form-group">
                    <label for="isbn">ISBN</label>
                    <input type="text" id="isbn" required>
                </div>
                <div class="form-group">
                    <label for="quantity">Quantity</label>
                    <input type="number" id="quantity" required min="1">
                </div>
                <button type="submit" class="btn-primary">Add Book</button>
            </form>
        `);
        document.getElementById('addBookForm').addEventListener('submit', handleAddBook);
    }

    function showAddMemberForm() {
        showModal(`
            <h2>Add New Member</h2>
            <form id="addMemberForm">
                <div class="form-group">
                    <label for="name">Name</label>
                    <input type="text" id="name" required>
                </div>
                <div class="form-group">
                    <label for="email">Email</label>
                    <input type="email" id="email" required>
                </div>
                <div class="form-group">
                    <label for="phone">Phone</label>
                    <input type="tel" id="phone" required>
                </div>
                <button type="submit" class="btn-primary">Add Member</button>
            </form>
        `);
        document.getElementById('addMemberForm').addEventListener('submit', handleAddMember);
    }
    
    async function showBorrowBookForm() {
        const availableBooks = booksData.filter(b => b.available > 0);
        showModal(`
            <h2>Borrow a Book</h2>
            <form id="borrowBookForm">
                <div class="form-group">
                    <label for="book_id">Select Book</label>
                    <select id="book_id" required>
                        <option value="">-- Choose a book --</option>
                        ${availableBooks.map(b => `<option value="${b.id}">${b.title} by ${b.author}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label for="member_id">Select Member</label>
                    <select id="member_id" required>
                        <option value="">-- Choose a member --</option>
                        ${membersData.map(m => `<option value="${m.id}">${m.name}</option>`).join('')}
                    </select>
                </div>
                <button type="submit" class="btn-primary">Borrow</button>
            </form>
        `);
        document.getElementById('borrowBookForm').addEventListener('submit', handleBorrowBook);
    }

    async function showReturnBookForm() {
        const borrowedRecords = await apiRequest('getBorrows');
        const unreturnedBooks = borrowedRecords.filter(b => !b.return_date);
        showModal(`
            <h2>Return a Book</h2>
            <form id="returnBookForm">
                <div class="form-group">
                    <label for="borrow_id">Select Book to Return</label>
                    <select id="borrow_id" required>
                        <option value="">-- Choose a borrowed book --</option>
                        ${unreturnedBooks.map(b => `<option value="${b.id}">${b.title} (Borrowed by ${b.member_name})</option>`).join('')}
                    </select>
                </div>
                <button type="submit" class="btn-primary">Return Book</button>
            </form>
        `);
        document.getElementById('returnBookForm').addEventListener('submit', handleReturnBook);
    }

    // --- Form Submission Handlers ---
    async function handleAddBook(e) {
        e.preventDefault();
        const data = {
            title: document.getElementById('title').value,
            author: document.getElementById('author').value,
            isbn: document.getElementById('isbn').value,
            quantity: parseInt(document.getElementById('quantity').value)
        };
        const result = await apiRequest('addBook', 'POST', data);
        if (result && result.status === 'success') {
            alert('Book added successfully!');
            hideModal();
            loadBooks();
            loadDashboardStats();
        }
    }

    async function handleAddMember(e) {
        e.preventDefault();
        const data = {
            name: document.getElementById('name').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value
        };
        const result = await apiRequest('addMember', 'POST', data);
        if (result && result.status === 'success') {
            alert('Member added successfully!');
            hideModal();
            loadMembers();
            loadDashboardStats();
        }
    }

    async function handleBorrowBook(e) {
        e.preventDefault();
        const data = {
            book_id: document.getElementById('book_id').value,
            member_id: document.getElementById('member_id').value,
        };
        const result = await apiRequest('borrowBook', 'POST', data);
        if (result) {
            alert(result.message);
            if (result.status === 'success') {
                hideModal();
                loadBorrows();
                loadBooks();
                loadDashboardStats();
            }
        }
    }

    async function handleReturnBook(e) {
        e.preventDefault();
        const data = {
            borrow_id: document.getElementById('borrow_id').value,
        };
        const result = await apiRequest('returnBook', 'POST', data);
        if (result) {
            alert(result.message);
            if (result.status === 'success') {
                hideModal();
                loadBorrows();
                loadBooks();
                loadFines();
                loadDashboardStats();
            }
        }
    }
    
    // --- Fine Payment Logic ---
    window.handlePayFine = function(fineId, amount) {
        const upiLink = `upi://pay?pa=${YOUR_UPI_ID}&pn=${encodeURIComponent(YOUR_NAME)}&am=${amount.toFixed(2)}&tn=LibraryFine-${fineId}`;
        
        showModal(`
            <h2>Pay Fine via QR Code</h2>
            <div id="qr-code-container">
                <canvas id="qr-code-canvas"></canvas>
            </div>
            <div id="qr-payment-info">
                <p>Scan the QR code with any UPI app to pay <strong>$${amount.toFixed(2)}</strong>.</p>
                <p>After successful payment, click the button below to mark it as paid.</p>
            </div>
            <button id="confirmPaymentBtn" class="btn-primary">Confirm Payment</button>
        `);

        new QRious({
            element: document.getElementById('qr-code-canvas'),
            value: upiLink,
            size: 250,
            padding: 10,
            level: 'H'
        });

        document.getElementById('confirmPaymentBtn').onclick = async () => {
            const result = await apiRequest('payFine', 'POST', { fine_id: fineId });
            if (result && result.status === 'success') {
                alert('Fine marked as paid!');
                hideModal();
                loadFines();
                loadDashboardStats();
            }
        };
    }

    // --- Initial Load ---
    showPage('dashboard');
});
