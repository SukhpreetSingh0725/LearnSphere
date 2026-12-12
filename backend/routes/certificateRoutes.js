const express = require("express");
const { downloadCertificate } = require("../controllers/certificateController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get(
  "/:courseId",
  protect,
  authorizeRoles("student"),
  downloadCertificate
);

module.exports = router;
