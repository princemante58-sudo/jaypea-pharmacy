const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/roleCheck');
const { bossDashboard, workerDashboard } = require('../controllers/dashboardController');

router.use(authenticate);

router.get('/boss', requireRole('BOSS'), bossDashboard);
router.get('/worker', workerDashboard);

module.exports = router;
