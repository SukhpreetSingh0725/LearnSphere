
const mongoose = require("mongoose");

const refundRequestSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },

    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      required: true,
    },

    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "processed", "failed"],
      default: "pending",
    },

    adminNote: {
      type: String,
      default: null,
      maxlength: 250,
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

refundRequestSchema.index(
  { student: 1, course: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["pending", "approved", "processed"] },
    },
  }
);

module.exports = mongoose.model("RefundRequest", refundRequestSchema);
