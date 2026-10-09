const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/roleCheck');
const { listExpenses, createExpense, getExpenseSummary } = require('../controllers/expenseController');

router.use(authenticate);
router.use(requireRole('BOSS'));

router.get('/', listExpenses);
router.post('/', createExpense);
router.get('/summary', getExpenseSummary);

module.exports = router;
