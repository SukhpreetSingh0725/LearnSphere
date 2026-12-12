
const express = require("express");

const {
  createAnnouncement,
  getAnnouncements,
} = require("../controllers/announcementController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

// Instructor/Admin: Create announcement
router.post(
  "/:courseId",
  protect,
  authorizeRoles("instructor", "admin"),
  createAnnouncement
);

// Student: View course announcements
router.get(
  "/:courseId",
  protect,
  authorizeRoles("student"),
  getAnnouncements
);

module.exports = router;
