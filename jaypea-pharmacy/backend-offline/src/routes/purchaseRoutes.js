const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { createPurchase, listPurchases, getPurchase } = require('../controllers/purchaseController');

router.use(authenticate);

router.post('/', createPurchase);
router.get('/', listPurchases);
router.get('/:id', getPurchase);

module.exports = router;
