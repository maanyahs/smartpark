const express = require('express');
const router = express.Router();
const db = require('../db');

function requireAdmin(req, res, next) {
    if (!req.session.user || req.session.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    next();
}

router.get('/stats', requireAdmin, async (req, res) => {
    try {
        const [[{ total_lots }]] = await db.execute('SELECT COUNT(*) as total_lots FROM parking_lots');
        const [[{ total_slots }]] = await db.execute('SELECT COUNT(*) as total_slots FROM parking_slots');
        const [[{ active_bookings }]] = await db.execute('SELECT COUNT(*) as active_bookings FROM bookings WHERE status = "active"');
        const [[{ available_slots }]] = await db.execute('SELECT COUNT(*) as available_slots FROM parking_slots WHERE is_available = 1');
        res.json({ total_lots, total_slots, active_bookings, available_slots });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/lots', requireAdmin, async (req, res) => {
    const [lots] = await db.execute('SELECT * FROM parking_lots');
    res.json(lots);
});

router.post('/lots', requireAdmin, async (req, res) => {
    const { name, address, gps_lat, gps_lng, total_slots, price_per_hour } = req.body;
    try {
        const [result] = await db.execute(
            'INSERT INTO parking_lots (name, address, gps_lat, gps_lng, total_slots, price_per_hour) VALUES (?, ?, ?, ?, ?, ?)',
            [name, address, gps_lat || 0, gps_lng || 0, total_slots, price_per_hour]
        );
        const lot_id = result.insertId;
        const types = ['Car', 'Car', 'Car', 'Bike', 'Scooter'];
        for (let i = 1; i <= parseInt(total_slots); i++) {
            const letter = String.fromCharCode(65 + Math.floor((i - 1) / 10));
            const num = String(i % 10 === 0 ? 10 : i % 10).padStart(2, '0');
            const t = types[(i - 1) % types.length];
            await db.execute(
                'INSERT INTO parking_slots (lot_id, slot_number, slot_type) VALUES (?, ?, ?)',
                [lot_id, `${letter}-${num}`, t]
            );
        }
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/lots/:id', requireAdmin, async (req, res) => {
    await db.execute('DELETE FROM parking_lots WHERE lot_id = ?', [req.params.id]);
    res.json({ success: true });
});

router.get('/bookings', requireAdmin, async (req, res) => {
    const [rows] = await db.execute(`
        SELECT b.*, u.name as user_name, u.email, s.slot_number, l.name as lot_name
        FROM bookings b
        JOIN users u ON b.user_id = u.user_id
        JOIN parking_slots s ON b.slot_id = s.slot_id
        JOIN parking_lots l ON b.lot_id = l.lot_id
        WHERE b.status = 'active'
        ORDER BY b.booked_at DESC
    `);
    res.json(rows);
});

router.get('/users', requireAdmin, async (req, res) => {
    const [rows] = await db.execute('SELECT user_id, name, email, phone, role, created_at FROM users');
    res.json(rows);
});

module.exports = router;