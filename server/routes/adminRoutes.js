const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.get('/users', verifyToken, requireRole('admin'), adminController.getAllUsers);
router.delete('/tours/:id', verifyToken, requireRole('admin'), adminController.deleteTourAsAdmin);
router.delete('/reviews/:id', verifyToken, requireRole('admin'), adminController.deleteReviewAsAdmin);

module.exports = router;