const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { listPrescriptions, createPrescription, updatePrescriptionStatus } = require('../controllers/prescriptionController');

router.use(authenticate);

router.get('/', listPrescriptions);
router.post('/', createPrescription);
router.patch('/:id/status', updatePrescriptionStatus);

module.exports = router;
