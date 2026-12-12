const express = require("express");

const {
  askQuestion,
  getLessonQuestions,
  getInstructorQuestions,
  answerQuestion,
} = require("../controllers/questionController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

// Student routes
router.post(
  "/lessons/:lessonId",
  protect,
  authorizeRoles("student"),
  askQuestion
);

router.get(
  "/lessons/:lessonId",
  protect,
  authorizeRoles("student"),
  getLessonQuestions
);

// Instructor/Admin routes
router.get(
  "/courses/:courseId",
  protect,
  authorizeRoles("instructor", "admin"),
  getInstructorQuestions
);

router.put(
  "/:questionId/answer",
  protect,
  authorizeRoles("instructor", "admin"),
  answerQuestion
);

module.exports = router;
