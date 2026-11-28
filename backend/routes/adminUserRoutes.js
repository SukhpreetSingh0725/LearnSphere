const express = require("express");

const {
  getAllUsers,
  updateUserStatus,
  updateUserRole,
  getAllInstructors,
} = require("../controllers/adminUserController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

// Get all users (Admin only)
router.get(
  "/",
  protect,
  authorizeRoles("admin"),
  getAllUsers
);

// Activate or deactivate user (Admin only)
router.patch(
  "/:id/status",
  protect,
  authorizeRoles("admin"),
  updateUserStatus
);
// Update user role (Admin only)
router.patch(
  "/:id/role",
  protect,
  authorizeRoles("admin"),
  updateUserRole
);
// Get all instructors with statistics
router.get(
  "/instructors",
  protect,
  authorizeRoles("admin"),
  getAllInstructors
);

module.exports = router;
