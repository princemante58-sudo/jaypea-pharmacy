const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { listMedicines, getMedicine, createMedicine, updateMedicine } = require('../controllers/medicineController');

router.use(authenticate);

router.get('/', listMedicines);
router.get('/:id', getMedicine);
router.post('/', createMedicine);
router.put('/:id', updateMedicine);

module.exports = router;
