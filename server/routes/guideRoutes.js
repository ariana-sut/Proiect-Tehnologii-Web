const express = require("express");
const router = express.Router();
const guideController = require("../controllers/guideController");
const { verifyToken, requireRole } = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");

router.get("/tours", verifyToken, requireRole("guide"), guideController.getGuideTours);
router.get("/reservations", verifyToken, requireRole("guide"), guideController.getGuideReservations);
router.put("/reservations/:id/status", verifyToken, requireRole("guide"), guideController.updateReservationStatus);
router.get("/profile", verifyToken, requireRole("guide"), guideController.getGuideProfile);
router.put("/profile", verifyToken, requireRole("guide"), upload.single("avatar"), guideController.updateGuideProfile);

module.exports = router;