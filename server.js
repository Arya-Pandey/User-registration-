const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
const PORT = 5000;

// Middleware
app.use(express.json({ limit: '10mb' })); // Increased limit for base64 images
app.use(cors()); // Allow frontend requests

// MySQL Database Connection
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: 'Shyama@09', // Leave empty or set your MySQL password
    database: 'attendance'
};

const connection = mysql.createConnection(dbConfig);

// Test connection
connection.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        return;
    }
    console.log('✅ Connected to MySQL database successfully');
});

// Create students table if it doesn't exist
const createTableQuery = `
CREATE TABLE IF NOT EXISTS students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    photo LONGTEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
`;

connection.query(createTableQuery, (err, result) => {
    if (err) {
        console.error('Error creating table:', err);
    } else {
        console.log('✅ Students table ready');
    }
});

// API Endpoint: Register student attendance
app.post('/register', (req, res) => {
    const { name, email, image } = req.body;

    // Validation
    if (!name || !email || !image) {
        return res.status(400).json({ 
            error: 'Name, email, and image are required' 
        });
    }

    // Check if student already exists
    const checkQuery = 'SELECT id FROM students WHERE email = ?';
    connection.query(checkQuery, [email], (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Database error' });
        }

        if (results.length > 0) {
            return res.status(400).json({ 
                error: 'Student with this email already registered' 
            });
        }

        // Insert new student
        const insertQuery = 'INSERT INTO students (name, email, photo) VALUES (?, ?, ?)';
        connection.query(insertQuery, [name, email, image], (err, result) => {
            if (err) {
                console.error('Insert error:', err);
                return res.status(500).json({ error: 'Failed to save student data' });
            }

            console.log(`✅ New student registered: ${name} (${email})`);
            res.json({ 
                success: true, 
                message: 'Attendance registered successfully!',
                id: result.insertId 
            });
        });
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'Server running', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📱 Frontend: http://localhost:${PORT}/../index.html`); // Note: serves static files if needed
});

// Graceful shutdown
process.on('SIGINT', () => {
    connection.end();
    console.log('Database connection closed');
    process.exit(0);
});
