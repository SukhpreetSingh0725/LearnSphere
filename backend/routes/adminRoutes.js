
const express = require("express");

const { getDashboardStats } = require("../controllers/adminController");
const {
  getInstructorPayouts,
  markPayoutAsPaid,
} = require("../controllers/adminPayoutController");
const { processRefund } = require("../controllers/refundController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

// Admin Dashboard Statistics
router.get(
  "/stats",
  protect,
  authorizeRoles("admin"),
  getDashboardStats
);
router.get(
  "/payouts",
  protect,
  authorizeRoles("admin"),
  getInstructorPayouts
);
router.put(
  "/payouts/:instructorId/mark-paid",
  protect,
  authorizeRoles("admin"),
  markPayoutAsPaid
);
// Process Payment Refund
router.post(
  "/payments/:paymentId/refund",
  protect,
  authorizeRoles("admin"),
  processRefund
);

module.exports = router;
