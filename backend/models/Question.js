const mongoose = require("mongoose");
const questionSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },

    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      required: true,
    },

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    answer: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2000,
    },

    answeredAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

questionSchema.index({ lesson: 1, createdAt: -1 });
questionSchema.index({ student: 1, course: 1 });

module.exports = mongoose.model("Question", questionSchema);
