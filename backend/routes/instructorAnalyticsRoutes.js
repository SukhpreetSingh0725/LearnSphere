const express = require("express");

const {
  getInstructorAnalytics,
} = require("../controllers/instructorAnalyticsController");
const {
  getInstructorEarnings,
} = require("../controllers/instructorPayoutController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get(
  "/",
  protect,
  authorizeRoles("instructor"),
  getInstructorAnalytics
);

router.get(
  "/earnings",
  protect,
  authorizeRoles("instructor"),
  getInstructorEarnings
);

module.exports = router;
