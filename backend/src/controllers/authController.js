const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/db');
const { sendVerificationEmail } = require('../services/emailService');

const REG_NUMBER_REGEX = /^EG\/20\d{2}\/\d{4}$/;

exports.signup = async (req, res) => {
  try {
    const { email, mobile_phone, registration_number, first_name, last_name, department, password } = req.body;

    if (!REG_NUMBER_REGEX.test(registration_number)) {
      return res.status(400).json({ error: 'Registration number must be in format EG/20XX/XXXX' });
    }

    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR registration_number = $2',
      [email, registration_number]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'User with this email or registration number already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO users (email, mobile_phone, registration_number, first_name, last_name, department, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [email, mobile_phone, registration_number, first_name, last_name, department, passwordHash]
    );

    const userId = result.rows[0].id;
    const token = uuidv4();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await pool.query(
      'INSERT INTO email_verification_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [userId, token, expiresAt]
    );

    try {
      await sendVerificationEmail(email, `${first_name} ${last_name}`, token);
    } catch (emailErr) {
      console.error('Failed to send verification email:', emailErr.message);
    }

    res.status(201).json({ message: 'Account created. Please check your email to verify your account.' });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1 OR mobile_phone = $1',
      [identifier]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    if (!user.email_verified) {
      return res.status(403).json({ error: 'Please verify your email before logging in' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        registration_number: user.registration_number,
        department: user.department,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;

    const result = await pool.query(
      'SELECT * FROM email_verification_tokens WHERE token = $1 AND expires_at > NOW()',
      [token]
    );

    if (result.rows.length === 0) {
      // Check if the token exists but is expired vs already consumed (successful prior verification)
      const tokenExists = await pool.query(
        'SELECT user_id FROM email_verification_tokens WHERE token = $1',
        [token]
      );
      if (tokenExists.rows.length === 0) {
        // Token was already deleted — means it was already successfully used
        return res.json({ message: 'Email verified successfully. You can now log in.' });
      }
      return res.status(400).json({ error: 'Verification link has expired. Please sign up again.' });
    }

    const { user_id } = result.rows[0];

    await pool.query('UPDATE users SET email_verified = TRUE WHERE id = $1', [user_id]);
    await pool.query('DELETE FROM email_verification_tokens WHERE user_id = $1', [user_id]);

    res.json({ message: 'Email verified successfully. You can now log in.' });
  } catch (err) {
    console.error('Verify email error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getMe = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, email, mobile_phone, registration_number, first_name, last_name, department, created_at FROM users WHERE id = $1',
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get me error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
