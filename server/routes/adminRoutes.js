const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.get('/users', verifyToken, requireRole('admin'), adminController.getAllUsers);
router.delete('/users/:id', verifyToken, requireRole('admin'), adminController.deleteUserAsAdmin);

router.get('/tours', verifyToken, requireRole('admin'), adminController.getAllTours);
router.delete('/tours/:id', verifyToken, requireRole('admin'), adminController.deleteTourAsAdmin);

router.get('/reviews', verifyToken, requireRole('admin'), adminController.getAllReviews);
router.delete('/reviews/:id', verifyToken, requireRole('admin'), adminController.deleteReviewAsAdmin);

module.exports = router;