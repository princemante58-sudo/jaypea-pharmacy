const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/roleCheck');
const { getSettings, updateSettings } = require('../controllers/settingsController');

router.use(authenticate);

router.get('/', getSettings);
router.put('/', requireRole('BOSS'), updateSettings);

module.exports = router;
