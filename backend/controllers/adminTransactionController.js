
const Enrollment = require("../models/Enrollment");
const Payment = require("../models/Payment");

const getAdminTransactions = async (req, res) => {
  try {
    const enrollments = await Enrollment.find()
      .sort({ createdAt: -1 })
      .populate("student", "name email")
      .populate({
        path: "course",
        select: "title category price instructor",
        populate: {
          path: "instructor",
          select: "name email",
        },
      });

    const validEnrollments = enrollments.filter(
      (item) => item.student && item.course
    );

    const paymentConditions = validEnrollments.map((item) => ({
      student: item.student._id,
      course: item.course._id,
    }));

    const payments = paymentConditions.length
  ? await Payment.find({
      $or: paymentConditions,
      status: "paid",
    }).sort({ paidAt: -1, createdAt: -1 })
  : [];

    const paymentMap = new Map();

    payments.forEach((payment) => {
      const key = `${payment.student}_${payment.course}`;

      if (!paymentMap.has(key)) {
        paymentMap.set(key, payment);
      }
    });

    const transactions = validEnrollments.map((item) => {
      const key = `${item.student._id}_${item.course._id}`;
      const payment = paymentMap.get(key);

      return {
        student: item.student,
        course: {
          title: item.course.title,
          category: item.course.category,
        },
        instructor: item.course.instructor,
        amount: payment ? payment.amount / 100 : 0,
        currency: payment?.currency || "INR",
        enrollmentType: payment ? "Paid" : "Free",
        paymentMethod: payment?.paymentMethod || "N/A",
        paymentId: payment?.razorpayPaymentId || "N/A",
        orderId: payment?.razorpayOrderId || "N/A",
        paymentDate: payment?.paidAt || null,
        enrollmentDate: item.enrolledAt,
        paymentStatus: payment?.status || "N/A",
        enrollmentStatus: item.status,
      };
    });

    res.status(200).json({
      success: true,
      total: transactions.length,
      data: transactions,
    });
  } catch (error) {
    console.error("Admin transaction history error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch transaction history",
    });
  }
};

module.exports = { getAdminTransactions };
