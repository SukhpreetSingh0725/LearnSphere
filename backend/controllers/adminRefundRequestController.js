
const mongoose = require("mongoose");

const RefundRequest = require("../models/RefundRequest");
const Payment = require("../models/Payment");
const Enrollment = require("../models/Enrollment");
const Progress = require("../models/Progress");
const { processPaymentRefund } = require("../services/refundService");

// Admin: View all refund requests
exports.getRefundRequests = async (req, res) => {
  try {
    const requests = await RefundRequest.find()
      .populate("student", "name email")
      .populate("course", "title")
      .populate("payment", "amount currency status refundStatus")
      .populate("reviewedBy", "name email")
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

// Admin: Approve refund request

exports.approveRefundRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { adminNote } = req.body;

    if (
      adminNote !== undefined &&
      (typeof adminNote !== "string" || adminNote.trim().length > 250)
    ) {
      return res.status(400).json({
        success: false,
        message: "Admin note must be a string of up to 250 characters",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid refund request ID",
      });
    }

    const refundRequest = await RefundRequest.findOneAndUpdate(
      { _id: requestId, status: "pending" },
      {
        $set: {
          status: "approved",
          reviewedBy: req.user._id,
          reviewedAt: new Date(),
          adminNote: adminNote?.trim() || null,
        },
      },
      { returnDocument: "after" }
    );

    if (!refundRequest) {
      return res.status(404).json({
        success: false,
        message: "Pending refund request not found",
      });
    }

    const payment = await Payment.findById(refundRequest.payment);

    if (
      !payment ||
      payment.student.toString() !== refundRequest.student.toString()
    ) {
      await RefundRequest.findOneAndUpdate(
        { _id: requestId, status: "approved" },
        {
          $set: {
            status: "failed",
            adminNote: "Associated payment is invalid.",
          },
        }
      );

      return res.status(400).json({
        success: false,
        message: "Associated payment is invalid",
      });
    }

    const enrollment = await Enrollment.findOne({
      student: refundRequest.student,
      course: refundRequest.course,
      status: "active",
    });

    const progress = await Progress.findOne({
      student: refundRequest.student,
      course: refundRequest.course,
    });

    const hasStarted =
      progress &&
      (
        progress.lastLesson ||
        progress.lastPosition > 0 ||
        progress.completedLessons.length > 0
      );

    if (!enrollment || hasStarted) {
      await RefundRequest.findOneAndUpdate(
        { _id: requestId, status: "approved" },
        {
          $set: {
            status: "rejected",
            adminNote: "Course learning has started or enrollment is no longer active.",
          },
        }
      );

      return res.status(400).json({
        success: false,
        message: "Refund denied because the course is no longer eligible",
      });
    }

    if (
      payment.status !== "paid" ||
      payment.refundStatus !== "not_requested" ||
      payment.payoutStatus !== "pending"
    ) {
      await RefundRequest.findOneAndUpdate(
        { _id: requestId, status: "approved" },
        {
          $set: {
            status: "failed",
            adminNote: "Payment is no longer eligible for refund.",
          },
        }
      );

      return res.status(400).json({
        success: false,
        message: "Payment is no longer eligible for refund",
      });
    }

    const result = await processPaymentRefund(
      payment._id,
      refundRequest.reason
    );

    if (result.refundStatus === "processed") {
      await RefundRequest.findOneAndUpdate(
        { _id: requestId, status: "approved" },
        {
          $set: {
            status: "processed",
            adminNote: "Refund successfully processed by Razorpay.",
          },
        }
      );
    }

    return res.status(200).json({
      success: true,
      message:
        result.refundStatus === "processed"
          ? "Refund processed successfully"
          : "Refund submitted and awaiting Razorpay confirmation",
      data: result,
    });
  } catch (error) {
    console.error("Approve refund request error:", error);

    // If Razorpay may have accepted the refund, keep the request approved.
    // The webhook will update it when Razorpay confirms the final result.
    const { requestId } = req.params;
    const refundRequest = await RefundRequest.findById(requestId);
    const payment = refundRequest
      ? await Payment.findById(refundRequest.payment)
      : null;

    if (payment && payment.refundStatus === "not_requested") {
      await RefundRequest.findOneAndUpdate(
        { _id: requestId, status: "approved" },
        {
          $set: {
            status: "failed",
            adminNote: "Refund could not be submitted to Razorpay.",
          },
        }
      );
    }

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to approve refund request",
    });
  }
};

exports.rejectRefundRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { adminNote } = req.body;

    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid refund request ID",
      });
    }

    if (
      adminNote !== undefined &&
      (typeof adminNote !== "string" || adminNote.trim().length > 250)
    ) {
      return res.status(400).json({
        success: false,
        message: "Admin note must be a string of up to 250 characters",
      });
    }

    const request = await RefundRequest.findOneAndUpdate(
      { _id: requestId, status: "pending" },
      {
        $set: {
          status: "rejected",
          adminNote: adminNote?.trim() || "Refund request rejected",
          reviewedBy: req.user._id,
          reviewedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pending refund request not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Refund request rejected",
      data: request,
    });
  } catch (error) {
    console.error("Reject refund request error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reject refund request",
    });
  }
};