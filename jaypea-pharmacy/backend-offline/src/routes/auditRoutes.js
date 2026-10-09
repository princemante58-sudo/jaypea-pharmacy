const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/roleCheck');
const { listAuditLogs, listActions } = require('../controllers/auditController');

router.use(authenticate);
router.use(requireRole('BOSS'));

router.get('/', listAuditLogs);
router.get('/actions', listActions);

module.exports = router;
