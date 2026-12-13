
const Payment = require("../models/Payment");
const Progress = require("../models/Progress");
const RefundRequest = require("../models/RefundRequest");

exports.getInstructorEarnings = async (req, res) => {
  try {
    const instructorId = req.user.id;

    const payments = await Payment.find({
      instructor: instructorId,
      status: "paid",
    })
      .populate("course", "title")
      .populate("student", "name email")
      .sort({ paidAt: -1 });

    const paymentIds = payments.map((payment) => payment._id);

    const studentIds = payments.map((payment) => payment.student?._id);
    const courseIds = payments.map((payment) => payment.course?._id);

    const [progressRecords, refundRequests] = await Promise.all([
      Progress.find({
        $or: payments.map((payment) => ({
          student: payment.student?._id,
          course: payment.course?._id,
        })),
      }),

      RefundRequest.find({
        payment: { $in: paymentIds },
        status: { $in: ["pending", "approved"] },
      }),
    ]);

    const progressMap = new Map(
      progressRecords.map((progress) => [
        `${progress.student}_${progress.course}`,
        progress,
      ])
    );

    const refundPaymentIds = new Set(
      refundRequests.map((request) => request.payment.toString())
    );

    let totalEarnings = 0;
    let pendingPayout = 0;
    let eligiblePayout = 0;
    let paidOut = 0;

    const paymentHistory = payments.map((payment) => {
      const amount = payment.instructorEarnings || 0;

      totalEarnings += amount;

      const progress = progressMap.get(
        `${payment.student?._id}_${payment.course?._id}`
      );

      const hasStarted =
        progress &&
        (
          progress.lastLesson ||
          progress.lastPosition > 0 ||
          progress.completedLessons.length > 0
        );

      const hasRefundRequest = refundPaymentIds.has(
        payment._id.toString()
      );

      let eligibilityStatus = "Not Started";

      if (payment.payoutStatus === "paid") {
        paidOut += amount;
        eligibilityStatus = "Paid";
      } else {
        pendingPayout += amount;

        if (hasRefundRequest) {
          eligibilityStatus = "Refund On Hold";
        } else if (hasStarted) {
          eligiblePayout += amount;
          eligibilityStatus = "Eligible";
        }
      }

      return {
        ...payment.toObject(),
        eligibilityStatus,
      };
    });

    return res.status(200).json({
      totalEarnings,
      pendingPayout,
      eligiblePayout,
      paidOut,
      payments: paymentHistory,
    });
  } catch (error) {
    console.error("Instructor earnings error:", error);

    return res.status(500).json({
      message: "Unable to fetch instructor earnings",
    });
  }
};
