const Razorpay = require("razorpay");

const Payment = require("../models/Payment");
const Enrollment = require("../models/Enrollment");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});


exports.processRefund = async (req, res) => {
    try {
      const { paymentId } = req.params;
      const { reason } = req.body;
  
      if (reason !== undefined && typeof reason !== "string") {
        return res.status(400).json({
          message: "Refund reason must be a string",
        });
      }
      
      if (reason && reason.trim().length > 250) {
        return res.status(400).json({
          message: "Refund reason cannot exceed 250 characters",
        });
      }
  
      const payment = await Payment.findById(paymentId);
  
      if (!payment) {
        return res.status(404).json({
          message: "Payment not found",
        });
      }
  
      if (payment.status !== "paid") {
        return res.status(400).json({
          message: "Only successful payments can be refunded",
        });
      }
  
      if (payment.refundStatus !== "not_requested") {
        return res.status(400).json({
          message: "A refund has already been requested or processed",
        });
      }
  
      if (payment.payoutStatus !== "pending") {
        return res.status(400).json({
          message: "Refund unavailable because instructor payout is not pending",
        });
      }
  
      if (!payment.razorpayPaymentId) {
        return res.status(400).json({
          message: "Razorpay payment ID not found",
        });
      }
  
      // Reserve the refund request to prevent duplicate requests.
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
        return res.status(409).json({
          message: "Payment refund is already being processed",
        });
      }
  
      try {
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
        const updatedPayment = await Payment.findById(payment._id);

        if (!updatedPayment) {
          throw new Error("Payment record not found after refund");
        }
        
        return res.status(200).json({
          success: true,
          message: "Refund request submitted",
          refundId: refund.id,
          refundStatus: updatedPayment.refundStatus,
        });
      } catch (refundError) {
        console.error("Razorpay refund request error:", refundError);
      
        // Keep the status pending if the outcome is uncertain.
        throw refundError;
      }
    } catch (error) {
      console.error("Process refund error:", error);
  
      return res.status(500).json({
        message: "Unable to process refund",
      });
    }
  };
  