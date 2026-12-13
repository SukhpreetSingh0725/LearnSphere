
const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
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

    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    
    instructorEarnings: {
      type: Number,
      default: 0,
    },
    
    platformCommission: {
      type: Number,
      default: 0,
    },
    
    payoutStatus: {
      type: String,
      enum: ["pending", "processing", "paid", "failed"],
      default: "pending",
    },
    
    paidOutAt: {
      type: Date,
      default: null,
    },
    
    payoutReference: {
      type: String,
      default: null,
    },

    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
    },

    razorpayPaymentId: {
        type: String,
        default: null,
        unique: true,
        sparse: true,
      },

    razorpaySignature: {
      type: String,
      default: null,
    },

    webhookEventId: {
      type: String,
      default: null,
    },
    
    failureReason: {
      type: String,
      default: null,
    },
    
    paymentMethod: {
      type: String,
      default: null,
    },
    
    paidAt: {
      type: Date,
      default: null,
    },

    amount: {
      type: Number,
      required: true,
    },

    currency: {
      type: String,
      default: "INR",
    },

    status: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    
    refundStatus: {
      type: String,
      enum: ["not_requested", "pending", "processed", "failed"],
      default: "not_requested",
    },
    
    razorpayRefundId: {
      type: String,
      default: null,
    },
    
    refundAmount: {
      type: Number,
      default: 0,
    },
    
    refundReason: {
      type: String,
      default: null,
    },
    
    refundedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const Payment = mongoose.model("Payment", paymentSchema);

module.exports = Payment;
