const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { createSale, listSales, getSale } = require('../controllers/saleController');

router.use(authenticate);

router.post('/', createSale);
router.get('/', listSales);
router.get('/:id', getSale);

module.exports = router;
