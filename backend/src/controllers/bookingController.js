const pool = require('../config/db');

exports.createBooking = async (req, res) => {
  try {
    const { start_time, end_time } = req.body;
    const userId = req.userId;

    const start = new Date(start_time);
    const end = new Date(end_time);

    if (start >= end) {
      return res.status(400).json({ error: 'Start time must be before end time' });
    }

    if (start < new Date()) {
      return res.status(400).json({ error: 'Cannot book in the past' });
    }

    // Application-level overlap check (database EXCLUDE constraint also enforces this)
    const overlap = await pool.query(
      'SELECT id FROM bookings WHERE start_time < $2 AND end_time > $1',
      [start, end]
    );

    if (overlap.rows.length > 0) {
      return res.status(409).json({ error: 'This time slot overlaps with an existing booking' });
    }

    const result = await pool.query(
      `INSERT INTO bookings (user_id, start_time, end_time)
       VALUES ($1, $2, $3)
       RETURNING id, start_time, end_time, created_at`,
      [userId, start, end]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.constraint === 'no_overlap') {
      return res.status(409).json({ error: 'This time slot overlaps with an existing booking' });
    }
    console.error('Create booking error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getBookings = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.id, b.user_id, b.start_time, b.end_time, b.created_at,
              u.first_name, u.last_name, u.registration_number
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       WHERE b.end_time > NOW()
       ORDER BY b.start_time ASC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Get bookings error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getCurrentBooking = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.id, b.start_time, b.end_time,
              u.first_name, u.last_name, u.registration_number
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       WHERE b.start_time <= NOW() AND b.end_time > NOW()
       LIMIT 1`
    );

    if (result.rows.length === 0) {
      return res.json({ active: false });
    }

    res.json({ active: true, booking: result.rows[0] });
  } catch (err) {
    console.error('Get current booking error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.deleteBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    const result = await pool.query(
      'DELETE FROM bookings WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Booking not found or not authorized' });
    }

    res.json({ message: 'Booking cancelled' });
  } catch (err) {
    console.error('Delete booking error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
