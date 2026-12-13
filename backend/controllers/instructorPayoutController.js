const Payment = require("../models/Payment");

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

    const totalEarnings = payments.reduce(
      (sum, payment) => sum + payment.instructorEarnings,
      0
    );

    const pendingPayout = payments
      .filter((payment) => payment.payoutStatus === "pending")
      .reduce((sum, payment) => sum + payment.instructorEarnings, 0);

    const paidOut = payments
      .filter((payment) => payment.payoutStatus === "paid")
      .reduce((sum, payment) => sum + payment.instructorEarnings, 0);

    return res.status(200).json({
      totalEarnings,
      pendingPayout,
      paidOut,
      payments,
    });
  } catch (error) {
    console.error("Instructor earnings error:", error);

    return res.status(500).json({
      message: "Unable to fetch instructor earnings",
    });
  }
};