
const mongoose = require("mongoose");

const RefundRequest = require("../models/RefundRequest");
const Payment = require("../models/Payment");
const Enrollment = require("../models/Enrollment");
const Progress = require("../models/Progress");

exports.createRefundRequest = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { reason } = req.body;
    const studentId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(paymentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID",
      });
    }

    if (
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.trim().length > 250
    ) {
      return res.status(400).json({
        success: false,
        message: "A reason of up to 250 characters is required",
      });
    }

    const payment = await Payment.findOne({
      _id: paymentId,
      student: studentId,
      status: "paid",
      refundStatus: "not_requested",
    });

    if (!payment) {
      return res.status(400).json({
        success: false,
        message: "Payment is not eligible for a refund request",
      });
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: payment.course,
      status: "active",
    });

    if (!enrollment) {
      return res.status(400).json({
        success: false,
        message: "Active enrollment not found",
      });
    }

    const progress = await Progress.findOne({
      student: studentId,
      course: payment.course,
    });

    const hasStarted =
      progress &&
      (
        progress.lastLesson ||
        progress.lastPosition > 0 ||
        progress.completedLessons.length > 0
      );

    if (hasStarted) {
      return res.status(400).json({
        success: false,
        message: "Refund requests are not allowed after starting a course",
      });
    }

    const existingRequest = await RefundRequest.findOne({
      student: studentId,
      course: payment.course,
      status: { $in: ["pending", "approved", "processed"] },
    });

    if (existingRequest) {
      return res.status(400).json({
        success: false,
        message: "A refund request already exists for this course",
      });
    }

    let refundRequest = await RefundRequest.create({
      student: studentId,
      course: payment.course,
      payment: payment._id,
      reason: reason.trim(),
    });
    
    refundRequest = await RefundRequest.findById(refundRequest._id)
      .populate("course", "title")
      .populate("payment", "amount currency");

    return res.status(201).json({
      success: true,
      message: "Refund request submitted successfully",
      data: refundRequest,
    });
  } catch (error) {
    console.error("Create refund request error:", error);
  
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A refund request already exists for this course",
      });
    }
  
    return res.status(500).json({
      success: false,
      message: "Unable to submit refund request",
    });
  }
};

exports.getMyRefundRequests = async (req, res) => {
  try {
    const requests = await RefundRequest.find({
      student: req.user._id,
    })
      .populate("course", "title")
      .populate("payment", "amount currency")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error) {
    console.error("Get refund requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load refund requests",
    });
  }
};
