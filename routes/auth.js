const express = require('express');
const router = express.Router();
const db = require('../db');

router.post('/login', async (req, res) => {
    const { email, password, role } = req.body;
    try {
        const [rows] = await db.execute(
            'SELECT * FROM users WHERE email = ? AND password_hash = ? AND role = ?',
            [email, password, role]
        );
        if (rows.length > 0) {
            req.session.user = rows[0];
            return res.json({ success: true, role: rows[0].role, name: rows[0].name });
        }
        res.status(401).json({ success: false, message: 'Invalid email, password, or role.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.post('/register', async (req, res) => {
    const { name, email, password, phone } = req.body;
    try {
        await db.execute(
            'INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, "user")',
            [name, email, password, phone]
        );
        res.json({ success: true });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'Email already registered.' });
        }
        res.status(500).json({ success: false, message: err.message });
    }
});

router.get('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/');
    });
});

module.exports = router;