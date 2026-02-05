const express = require('express');
const router = express.Router();
const bunkController = require('../controllers/bunkController');
const { authMiddleware, optionalAuth } = require('../middlewares/auth');
const { seedBunks } = require('../seeds/bunkSeeder');

// Public routes
router.get('/', optionalAuth, bunkController.getAllBunks);
router.get('/:bunkId', optionalAuth, bunkController.getBunkDetails);

// Seed endpoint - generate 500 bunks near Hyderabad
router.post('/seed/hyderabad', async (req, res) => {
  try {
    const result = await seedBunks();
    res.json({
      success: true,
      message: 'Bunks seeded successfully',
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error seeding bunks',
      error: error.message
    });
  }
});

// Protected routes (bunk owner)
router.post('/', authMiddleware, bunkController.createBunk);
router.put('/:bunkId', authMiddleware, bunkController.updateBunk);
router.patch('/:bunkId/stock', authMiddleware, bunkController.updateFuelStock);
router.delete('/:bunkId', authMiddleware, bunkController.deleteBunk);

module.exports = router;
