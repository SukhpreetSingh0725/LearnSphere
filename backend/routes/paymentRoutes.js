const express = require("express");
const {
  createOrder,
  verifyPayment,
} = require("../controllers/paymentController");

const {
  createRefundRequest,
  getMyRefundRequests,
} = require("../controllers/refundRequestController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

// Student: Create Razorpay order
router.post(
  "/create-order",
  protect,
  authorizeRoles("student"),
  createOrder
);

// Student: Verify Razorpay payment
router.post(
  "/verify",
  protect,
  authorizeRoles("student"),
  verifyPayment
);

// Student: Submit refund request
router.post(
  "/:paymentId/refund-request",
  protect,
  authorizeRoles("student"),
  createRefundRequest
);

// Student: View refund request history
router.get(
  "/refund-requests",
  protect,
  authorizeRoles("student"),
  getMyRefundRequests
);

module.exports = router;
