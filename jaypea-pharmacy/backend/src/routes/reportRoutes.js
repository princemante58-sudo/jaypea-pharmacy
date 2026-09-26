const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/roleCheck');
const { salesReport, inventoryReport, salesLedger } = require('../controllers/reportController');

router.use(authenticate);
router.use(requireRole('BOSS'));

router.get('/sales', salesReport);
router.get('/inventory', inventoryReport);
router.get('/sales-ledger', salesLedger);

module.exports = router;
