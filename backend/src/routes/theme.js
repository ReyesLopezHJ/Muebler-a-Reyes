const { Router } = require('express');
const { getThemeColors } = require('../lib/theme');

const router = Router();

router.get('/', (req, res) => {
  res.set('Cache-Control', 'public, max-age=300');
  res.json({ data: { colors: getThemeColors() } });
});

module.exports = router;
