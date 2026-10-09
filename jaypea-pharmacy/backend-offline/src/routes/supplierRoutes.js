const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { listSuppliers, createSupplier, updateSupplier } = require('../controllers/supplierController');

router.use(authenticate);

router.get('/', listSuppliers);
router.post('/', createSupplier);
router.put('/:id', updateSupplier);

module.exports = router;
