const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/roleCheck');
const { listCategories, createCategory } = require('../controllers/categoryController');

router.use(authenticate);

router.get('/', listCategories);
router.post('/', requireRole('BOSS'), createCategory);

module.exports = router;
