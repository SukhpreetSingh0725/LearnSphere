const express = require("express");

const {
  getAdminAnalytics,
} = require("../controllers/adminAnalyticsController");
const {
  getAdminTransactions,
} = require("../controllers/adminTransactionController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get(
  "/",
  protect,
  authorizeRoles("admin"),
  getAdminAnalytics
);
router.get(
  "/transactions",
  protect,
  authorizeRoles("admin"),
  getAdminTransactions
);

module.exports = router;
