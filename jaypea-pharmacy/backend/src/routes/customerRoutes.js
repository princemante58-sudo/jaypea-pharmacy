const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { listCustomers, createCustomer, getCustomerHistory } = require('../controllers/customerController');

router.use(authenticate);

router.get('/', listCustomers);
router.post('/', createCustomer);
router.get('/:id/history', getCustomerHistory);

module.exports = router;
