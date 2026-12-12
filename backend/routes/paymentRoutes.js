const express = require("express");
const {
  createOrder,
  verifyPayment,
} = require("../controllers/paymentController");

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

module.exports = router;
