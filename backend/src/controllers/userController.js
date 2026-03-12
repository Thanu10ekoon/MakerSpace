const pool = require('../config/db');

exports.searchUsers = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.length < 2) {
      return res.status(400).json({ error: 'Search query must be at least 2 characters' });
    }

    const result = await pool.query(
      `SELECT id, first_name, last_name, registration_number, department
       FROM users
       WHERE (first_name ILIKE $1 OR last_name ILIKE $1 OR registration_number ILIKE $1 OR email ILIKE $1)
       AND email_verified = TRUE
       LIMIT 20`,
      [`%${q}%`]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Search users error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
