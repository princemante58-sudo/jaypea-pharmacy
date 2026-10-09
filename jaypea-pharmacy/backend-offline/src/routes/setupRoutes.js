const express = require('express');
const router = express.Router();
const { runSetup, isSetupComplete } = require('../setup');

router.get('/status', (req, res) => {
  res.json({ needsSetup: !isSetupComplete() });
});

router.post('/', async (req, res, next) => {
  try {
    if (isSetupComplete()) {
      return res.status(400).json({ error: 'Setup has already been completed.' });
    }
    const { pharmacyName, bossUsername, bossPassword } = req.body;
    if (!pharmacyName || !bossUsername || !bossPassword) {
      return res.status(400).json({ error: 'pharmacyName, bossUsername, and bossPassword are required' });
    }
    if (bossPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    await runSetup({ pharmacyName, bossUsername, bossPassword });
    res.json({ message: 'Setup complete' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
