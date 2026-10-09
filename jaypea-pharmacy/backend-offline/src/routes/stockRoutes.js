const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { changeStock, listMovements } = require('../controllers/stockController');

router.use(authenticate);

router.post('/', changeStock);
router.get('/', listMovements);

module.exports = router;
