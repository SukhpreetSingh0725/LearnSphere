const Razorpay = require("razorpay");
const crypto = require("crypto");

const Course = require("../models/Course");
const Payment = require("../models/Payment");
const Enrollment = require("../models/Enrollment");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Create Razorpay Order
exports.createOrder = async (req, res) => {
  try {
    const { courseId } = req.body;
    const studentId = req.user.id;

    const course = await Course.findOne({
      _id: courseId,
      status: "published",
    });

    if (!course) {
      return res.status(404).json({
        message: "Course not found",
      });
    }
    
    if (!course.instructor) {
      return res.status(400).json({
        message: "This course has no assigned instructor",
      });
    }

    if (course.price <= 0) {
      return res.status(400).json({
        message: "This is a free course. Use free enrollment.",
      });
    }

    const existingEnrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
    });

    if (existingEnrollment) {
      return res.status(400).json({
        message: "You are already enrolled in this course",
      });
    }

    const amount = Math.round(course.price * 100);

    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: `course_${Date.now()}`,
    });

    await Payment.create({
      student: studentId,
      course: courseId,
      instructor: course.instructor,
      razorpayOrderId: order.id,
      amount,
      instructorEarnings: Math.round((amount * 80) / 100),
      platformCommission: amount - Math.round((amount * 80) / 100),
      currency: "INR",
      status: "pending",
    });
    return res.status(201).json({
      message: "Payment order created",
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      courseTitle: course.title,
    });
  } catch (error) {
    console.error("Create order error:", error);
    return res.status(500).json({
      message: "Unable to create payment order",
    });
  }
};

// Verify Razorpay Payment
exports.verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
        !razorpay_order_id ||
        !razorpay_payment_id ||
        !razorpay_signature
      ) {
        return res.status(400).json({
          message: "Missing payment verification details",
        });
      }

    const studentId = req.user.id;

    const payment = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
      student: studentId,
    });

    if (!payment) {
      return res.status(404).json({
        message: "Payment order not found",
      });
    }

    if (payment.status === "paid") {
        await Enrollment.findOneAndUpdate(
          {
            student: studentId,
            course: payment.course,
          },
          {
            $setOnInsert: {
              student: studentId,
              course: payment.course,
              status: "active",
              enrolledAt: new Date(),
            },
          },
          { upsert: true, new: true }
        );
      
        return res.status(200).json({
          message: "Payment already verified. Enrollment confirmed.",
        });
      }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const signaturesMatch =
      typeof razorpay_signature === "string" &&
      expectedSignature.length === razorpay_signature.length &&
      crypto.timingSafeEqual(
        Buffer.from(expectedSignature),
        Buffer.from(razorpay_signature)
      );

    if (!signaturesMatch) {
      return res.status(400).json({
        message: "Invalid payment signature",
      });
    }

    const razorpayPayment = await razorpay.payments.fetch(
        razorpay_payment_id
      );
      
      if (
        razorpayPayment.order_id !== razorpay_order_id ||
        razorpayPayment.status !== "captured" ||
        razorpayPayment.amount !== payment.amount ||
        razorpayPayment.currency !== payment.currency
      ) {
        return res.status(400).json({
          message: "Payment details could not be verified",
        });
      }

      payment.razorpayPaymentId = razorpay_payment_id;
      payment.razorpaySignature = razorpay_signature;
      payment.status = "paid";
      payment.paymentMethod = razorpayPayment.method || null;
      payment.paidAt = razorpayPayment.created_at
        ? new Date(razorpayPayment.created_at * 1000)
        : new Date();
      
      await payment.save();

    await Enrollment.findOneAndUpdate(
      {
        student: studentId,
        course: payment.course,
      },
      {
        $setOnInsert: {
          student: studentId,
          course: payment.course,
          status: "active",
          enrolledAt: new Date(),
        },
      },
      {
        upsert: true,
        new: true,
      }
    );

    return res.status(200).json({
      message: "Payment verified and enrollment successful",
    });
  } catch (error) {
    console.error("Verify payment error:", error);
    return res.status(500).json({
      message: "Payment verification failed",
    });
  }
};
