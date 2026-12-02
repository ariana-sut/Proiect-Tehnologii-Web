const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { verifyToken } = require('../middleware/authMiddleware');
router.get('/tour/:tour_id', reviewController.getReviewsByTour);
router.post('/', verifyToken, reviewController.createReview);
module.exports = router;