const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const authController = require('../controllers/authController');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');

router.post('/signup', [
  body('email').isEmail().normalizeEmail(),
  body('mobile_phone').notEmpty().trim(),
  body('registration_number').matches(/^EG\/20\d{2}\/\d{4}$/).withMessage('Must be in format EG/20XX/XXXX'),
  body('first_name').notEmpty().trim(),
  body('last_name').notEmpty().trim(),
  body('department').notEmpty().trim(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
], validate, authController.signup);

router.post('/login', [
  body('identifier').notEmpty().trim(),
  body('password').notEmpty(),
], validate, authController.login);

router.get('/verify-email/:token', authController.verifyEmail);

router.get('/me', auth, authController.getMe);

module.exports = router;
