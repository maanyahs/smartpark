const express = require('express');
const router = express.Router();
const db = require('../db');

function requireUser(req, res, next) {
    if (!req.session.user) return res.status(401).json({ error: 'Not logged in' });
    next();
}

router.get('/lots', requireUser, async (req, res) => {
    try {
        const [lots] = await db.execute(`
            SELECT l.*,
            (SELECT COUNT(*) FROM parking_slots s WHERE s.lot_id = l.lot_id AND s.is_available = 1) as available
            FROM parking_lots l
            ORDER BY available DESC
        `);
        res.json(lots);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/slots/:lot_id', requireUser, async (req, res) => {
    try {
        const [slots] = await db.execute(
            'SELECT * FROM parking_slots WHERE lot_id = ? ORDER BY slot_number',
            [req.params.lot_id]
        );
        res.json(slots);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/book', requireUser, async (req, res) => {
    const { lot_id, vehicle_number, duration, slot_type } = req.body;
    const user_id = req.session.user.user_id;
    try {
        const [existing] = await db.execute(
            'SELECT * FROM bookings WHERE user_id = ? AND status = "active"', [user_id]
        );
        if (existing.length > 0)
            return res.json({ success: false, message: 'You already have an active booking. End it first.' });

        const typeFilter = slot_type || 'Car';
        const [slots] = await db.execute(
            'SELECT slot_id, slot_number FROM parking_slots WHERE lot_id = ? AND is_available = 1 AND slot_type = ? LIMIT 1',
            [lot_id, typeFilter]
        );
        if (slots.length === 0)
            return res.json({ success: false, message: `No available ${typeFilter} slots in this lot.` });

        const slot = slots[0];
        const dur = parseInt(duration) || 2;
        const arriveAfter = new Date();
        const exitBefore = new Date(arriveAfter.getTime() + dur * 3600000);
        const arrive = arriveAfter.toTimeString().slice(0, 8);
        const exit = exitBefore.toTimeString().slice(0, 8);

        await db.execute(
            'INSERT INTO bookings (user_id, slot_id, lot_id, vehicle_number, duration_hours, arrive_after, exit_before, status) VALUES (?, ?, ?, ?, ?, ?, ?, "active")',
            [user_id, slot.slot_id, lot_id, vehicle_number, dur, arrive, exit]
        );
        await db.execute('UPDATE parking_slots SET is_available = 0 WHERE slot_id = ?', [slot.slot_id]);
        res.json({ success: true, slot_number: slot.slot_number });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/active-booking', requireUser, async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT b.*, s.slot_number, s.slot_type,
                   l.name as lot_name, l.address, l.gps_lat, l.gps_lng
            FROM bookings b
            JOIN parking_slots s ON b.slot_id = s.slot_id
            JOIN parking_lots l ON b.lot_id = l.lot_id
            WHERE b.user_id = ? AND b.status = 'active'
        `, [req.session.user.user_id]);
        res.json(rows[0] || null);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/end-session', requireUser, async (req, res) => {
    const { booking_id, slot_id } = req.body;
    try {
        await db.execute('UPDATE bookings SET status = "completed" WHERE booking_id = ?', [booking_id]);
        await db.execute('UPDATE parking_slots SET is_available = 1 WHERE slot_id = ?', [slot_id]);
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Community: suggest a new spot (goes live immediately for demo; in production, add admin approval)
router.post('/suggest-spot', requireUser, async (req, res) => {
    const { name, address, total_slots, price_per_hour } = req.body;
    try {
        const [result] = await db.execute(
            'INSERT INTO parking_lots (name, address, gps_lat, gps_lng, total_slots, price_per_hour) VALUES (?, ?, 0, 0, ?, ?)',
            [name, address, parseInt(total_slots), parseFloat(price_per_hour)]
        );
        const lot_id = result.insertId;
        const types = ['Car', 'Car', 'Car', 'Bike', 'Scooter'];
        for (let i = 1; i <= parseInt(total_slots); i++) {
            const letter = String.fromCharCode(65 + Math.floor((i - 1) / 10));
            const num = String(i % 10 === 0 ? 10 : i % 10).padStart(2, '0');
            await db.execute(
                'INSERT INTO parking_slots (lot_id, slot_number, slot_type) VALUES (?, ?, ?)',
                [lot_id, `${letter}-${num}`, types[(i - 1) % types.length]]
            );
        }
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/history', requireUser, async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT b.*, s.slot_number, l.name as lot_name
            FROM bookings b
            JOIN parking_slots s ON b.slot_id = s.slot_id
            JOIN parking_lots l ON b.lot_id = l.lot_id
            WHERE b.user_id = ? ORDER BY b.booked_at DESC LIMIT 10
        `, [req.session.user.user_id]);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;