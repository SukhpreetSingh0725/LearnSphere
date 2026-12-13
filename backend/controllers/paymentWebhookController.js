
const crypto = require("crypto");

const Payment = require("../models/Payment");
const Enrollment = require("../models/Enrollment");
const WebhookEvent = require("../models/WebhookEvent");
const RefundRequest = require("../models/RefundRequest");

exports.handleRazorpayWebhook = async (req, res) => {
  let eventRecord;

  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers["x-razorpay-signature"];
    const eventId = req.headers["x-razorpay-event-id"];

    if (!webhookSecret || !signature || !eventId) {
      return res.status(400).json({
        message: "Missing webhook configuration or headers",
      });
    }

    if (!Buffer.isBuffer(req.body)) {
      return res.status(400).json({
        message: "Raw webhook body is required",
      });
    }

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(req.body)
      .digest("hex");

    const signaturesMatch =
      signature.length === expectedSignature.length &&
      crypto.timingSafeEqual(
        Buffer.from(expectedSignature),
        Buffer.from(signature)
      );

    if (!signaturesMatch) {
      return res.status(400).json({
        message: "Invalid webhook signature",
      });
    }

    const event = JSON.parse(req.body.toString("utf8"));

    // Check whether this event was already processed.
    const existingEvent = await WebhookEvent.findOne({ eventId });

    if (existingEvent?.status === "processed") {
      return res.status(200).json({
        success: true,
        message: "Event already processed",
      });
    }

    if (existingEvent) {
      return res.status(500).json({
        message: "Event is currently being processed. Retry later.",
      });
    }

    try {
      eventRecord = await WebhookEvent.create({
        eventId,
        eventType: event.event,
        status: "processing",
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(500).json({
          message: "Duplicate event is being processed. Retry later.",
        });
      }

      throw error;
    }

    const paymentEntity = event.payload?.payment?.entity;

    // Handle payment events.
    if (
      ["payment.captured", "payment.failed"].includes(event.event) &&
      paymentEntity
    ) {
      const payment = await Payment.findOne({
        razorpayOrderId: paymentEntity.order_id,
      });

      if (!payment) {
        throw new Error("Payment order not found");
      }

      if (
        event.event === "payment.captured" &&
        payment.status !== "refunded"
      ) {
        if (
          paymentEntity.amount !== payment.amount ||
          paymentEntity.currency !== payment.currency
        ) {
          throw new Error("Webhook payment amount or currency mismatch");
        }

        if (payment.status !== "paid") {
          payment.razorpayPaymentId = paymentEntity.id;
          payment.paymentMethod = paymentEntity.method || null;
          payment.status = "paid";
          payment.paidAt = paymentEntity.created_at
            ? new Date(paymentEntity.created_at * 1000)
            : new Date();

          await payment.save();
        }

        await Enrollment.findOneAndUpdate(
          {
            student: payment.student,
            course: payment.course,
          },
          {
            $setOnInsert: {
              student: payment.student,
              course: payment.course,
              status: "active",
              enrolledAt: new Date(),
            },
          },
          { upsert: true, new: true }
        );
      }

      if (
        event.event === "payment.failed" &&
        payment.status !== "paid" &&
        payment.status !== "refunded"
      ) {
        payment.status = "failed";
        payment.razorpayPaymentId = paymentEntity.id;
        payment.failureReason =
          paymentEntity.error_description ||
          paymentEntity.error_reason ||
          "Payment failed";

        await payment.save();
      }
    }

    // Handle refund events.
    if (
      ["refund.processed", "refund.failed"].includes(event.event)
    ) {
      const refundEntity = event.payload?.refund?.entity;

      if (!refundEntity) {
        throw new Error("Refund details missing from webhook");
      }

      const payment = await Payment.findOne({
        razorpayPaymentId: refundEntity.payment_id,
      });

      if (!payment) {
        throw new Error("Original payment not found for refund");
      }

      if (
        !refundEntity.amount ||
        refundEntity.amount > payment.amount
      ) {
        throw new Error("Invalid refund amount");
      }

      payment.razorpayRefundId = refundEntity.id;
      payment.refundAmount = refundEntity.amount;

      if (event.event === "refund.processed") {
        payment.refundStatus = "processed";

        if (refundEntity.amount === payment.amount) {
          payment.status = "refunded";
          payment.refundedAt = new Date();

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
      }

      if (
        event.event === "refund.failed" &&
        payment.refundStatus !== "processed"
      ) {
        payment.refundStatus = "failed";
      }

      await payment.save();

      // Update the student's refund request without overwriting admin notes.
      if (event.event === "refund.processed") {
        await RefundRequest.findOneAndUpdate(
          {
            payment: payment._id,
            status: "approved",
          },
          {
            $set: {
              status: "processed",
            },
          }
        );
      }

      if (
        event.event === "refund.failed" &&
        payment.refundStatus === "failed"
      ) {
        await RefundRequest.findOneAndUpdate(
          {
            payment: payment._id,
            status: "approved",
          },
          {
            $set: {
              status: "failed",
            },
          }
        );
      }
    }

    // Mark webhook event as processed.
    await WebhookEvent.updateOne(
      { eventId },
      {
        $set: {
          status: "processed",
          processedAt: new Date(),
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: "Webhook event processed",
    });
  } catch (error) {
    console.error("Razorpay webhook error:", error);

    // Remove the processing record so Razorpay can retry.
    if (eventRecord) {
      await WebhookEvent.deleteOne({ _id: eventRecord._id }).catch(
        (deleteError) => {
          console.error("Webhook event cleanup error:", deleteError);
        }
      );
    }

    return res.status(500).json({
      message: "Webhook processing failed",
    });
  }
};
