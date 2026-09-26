const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/roleCheck');
const { listUsers, createWorker, toggleUserActive, resetPassword } = require('../controllers/userController');

router.use(authenticate);
router.use(requireRole('BOSS'));

router.get('/', listUsers);
router.post('/', createWorker);
router.patch('/:id/status', toggleUserActive);
router.patch('/:id/reset-password', resetPassword);

module.exports = router;
