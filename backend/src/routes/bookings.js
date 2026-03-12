const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');

router.post('/', auth, [
  body('start_time').isISO8601().withMessage('Invalid start time'),
  body('end_time').isISO8601().withMessage('Invalid end time'),
], validate, bookingController.createBooking);

router.get('/', bookingController.getBookings);

router.get('/current', bookingController.getCurrentBooking);

router.delete('/:id', auth, bookingController.deleteBooking);

module.exports = router;
