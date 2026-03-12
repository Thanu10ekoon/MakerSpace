const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');

router.get('/:token', projectController.getInvitation);
router.post('/:token', projectController.handleInvitation);

module.exports = router;
