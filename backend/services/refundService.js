
const Razorpay = require("razorpay");

const Payment = require("../models/Payment");
const Enrollment = require("../models/Enrollment");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

exports.processPaymentRefund = async (paymentId, reason) => {
  const payment = await Payment.findById(paymentId);

  if (!payment) {
    throw new Error("Payment not found");
  }

  if (payment.status !== "paid") {
    throw new Error("Only successful payments can be refunded");
  }

  if (payment.refundStatus !== "not_requested") {
    throw new Error("A refund has already been requested or processed");
  }

  if (payment.payoutStatus !== "pending") {
    throw new Error("Instructor payout is not pending");
  }

  if (!payment.razorpayPaymentId) {
    throw new Error("Razorpay payment ID not found");
  }

  const reservedPayment = await Payment.findOneAndUpdate(
    {
      _id: payment._id,
      status: "paid",
      refundStatus: "not_requested",
      payoutStatus: "pending",
    },
    {
      $set: {
        refundStatus: "pending",
        refundReason: reason?.trim() || "Admin initiated refund",
      },
    },
    { returnDocument: "after" }
  );

  if (!reservedPayment) {
    throw new Error("Payment refund is already being processed");
  }

  const refund = await razorpay.payments.refund(
    payment.razorpayPaymentId,
    {
      amount: payment.amount,
      notes: {
        reason: reservedPayment.refundReason,
      },
    }
  );

  if (!refund || !refund.id || !refund.amount) {
    throw new Error("Invalid refund response from Razorpay");
  }

  await Payment.findOneAndUpdate(
    {
      _id: payment._id,
      refundStatus: "pending",
    },
    {
      $set: {
        razorpayRefundId: refund.id,
        refundAmount: refund.amount,
        ...(refund.status === "processed" && {
          refundStatus: "processed",
          status: "refunded",
          refundedAt: new Date(),
        }),
      },
    }
  );

  if (refund.status === "processed") {
    await Enrollment.findOneAndUpdate(
      {
        student: payment.student,
        course: payment.course,
      },
      {
        $set: { status: "cancelled" },
      }
    );
  }

  return {
    refundId: refund.id,
    refundStatus:
      refund.status === "processed" ? "processed" : "pending",
  };
};
