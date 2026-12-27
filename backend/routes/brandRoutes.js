const express = require('express');
const router = express.Router();
const brandController = require('../controllers/brandController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');

router.get('/', brandController.getAllBrands);

// Tuyến đường cho Quản trị viên
router.post('/', protect, adminOnly, brandController.createBrand);
router.put('/:id', protect, adminOnly, brandController.updateBrand);
router.delete('/:id', protect, adminOnly, brandController.deleteBrand);

module.exports = router;
