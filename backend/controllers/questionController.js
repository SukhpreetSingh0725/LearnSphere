const mongoose = require("mongoose");

const Question = require("../models/Question");
const Lesson = require("../models/Lesson");
const Section = require("../models/Section");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");

// Helper: Verify lesson and find its course
const getLessonCourse = async (lessonId) => {
  if (!mongoose.Types.ObjectId.isValid(lessonId)) {
    return null;
  }

  const lesson = await Lesson.findById(lessonId);

  if (!lesson) return null;

  const section = await Section.findById(lesson.section);

  if (!section) return null;

  return { lesson, courseId: section.course };
};

// Student: Ask a question
const askQuestion = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { question } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Question is required",
      });
    }

    const result = await getLessonCourse(lessonId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found",
      });
    }

    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: result.courseId,
      status: { $in: ["active", "completed"] },
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You must be enrolled to ask a question",
      });
    }

    const newQuestion = await Question.create({
      course: result.courseId,
      lesson: result.lesson._id,
      student: req.user._id,
      question: question.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Question submitted successfully",
      question: newQuestion,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to submit question",
    });
  }
};

// Student: View questions for a lesson
const getLessonQuestions = async (req, res) => {
  try {
    const { lessonId } = req.params;

    const result = await getLessonCourse(lessonId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found",
      });
    }

    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: result.courseId,
      status: { $in: ["active", "completed"] },
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course",
      });
    }

    const questions = await Question.find({
      lesson: result.lesson._id,
    })
      .populate("student", "name profileImage")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      questions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch questions",
    });
  }
};

// Instructor: View questions for their course
const getInstructorQuestions = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      course.instructor.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot access these questions",
      });
    }

    const questions = await Question.find({ course: courseId })
      .populate("student", "name email profileImage")
      .populate("lesson", "title")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      questions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch questions",
    });
  }
};

// Instructor: Answer a question
const answerQuestion = async (req, res) => {
  try {
    const { questionId } = req.params;
    const { answer } = req.body;

    if (!mongoose.Types.ObjectId.isValid(questionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID",
      });
    }

    if (!answer || !answer.trim()) {
      return res.status(400).json({
        success: false,
        message: "Answer is required",
      });
    }

    const question = await Question.findById(questionId);

    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found",
      });
    }

    const course = await Course.findById(question.course);

    if (
      !course ||
      (req.user.role !== "admin" &&
        course.instructor.toString() !== req.user._id.toString())
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot answer this question",
      });
    }

    question.answer = answer.trim();
    question.answeredAt = new Date();

    await question.save();

    return res.status(200).json({
      success: true,
      message: "Answer submitted successfully",
      question,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to submit answer",
    });
  }
};

module.exports = {
  askQuestion,
  getLessonQuestions,
  getInstructorQuestions,
  answerQuestion,
};
