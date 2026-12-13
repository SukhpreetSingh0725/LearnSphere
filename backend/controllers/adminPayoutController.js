const Payment = require("../models/Payment");
const Progress = require("../models/Progress");
const RefundRequest = require("../models/RefundRequest");

const getInstructorPayouts = async (req, res) => {
  try {
    const payouts = await Payment.aggregate([
      {
        $match: {
          status: "paid",
          instructor: { $exists: true, $ne: null },
        },
      },
      {
        $lookup: {
          from: "progresses",
          let: {
            studentId: "$student",
            courseId: "$course",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$student", "$$studentId"] },
                    { $eq: ["$course", "$$courseId"] },
                    {
                      $or: [
                        { $ne: ["$lastLesson", null] },
                        { $gt: ["$lastPosition", 0] },
                        {
                          $gt: [
                            { $size: { $ifNull: ["$completedLessons", []] } },
                            0,
                          ],
                        },
                      ],
                    },
                  ],
                },
              },
            },
          ],
          as: "progress",
        },
      },
      {
        $lookup: {
          from: "refundrequests",
          let: { paymentId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$payment", "$$paymentId"] },
                    { $in: ["$status", ["pending", "approved"]] },
                  ],
                },
              },
            },
          ],
          as: "activeRefund",
        },
      },
      {
        $group: {
          _id: "$instructor",

          totalEarnings: {
            $sum: "$instructorEarnings",
          },

          pendingPayout: {
            $sum: {
              $cond: [
                { $eq: ["$payoutStatus", "pending"] },
                "$instructorEarnings",
                0,
              ],
            },
          },

          eligiblePayout: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$payoutStatus", "pending"] },
                    { $gt: [{ $size: "$progress" }, 0] },
                    { $eq: [{ $size: "$activeRefund" }, 0] },
                  ],
                },
                "$instructorEarnings",
                0,
              ],
            },
          },

          paidOut: {
            $sum: {
              $cond: [
                { $eq: ["$payoutStatus", "paid"] },
                "$instructorEarnings",
                0,
              ],
            },
          },

          totalPayments: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "instructor",
        },
      },
      { $unwind: "$instructor" },
      {
        $project: {
          instructorId: "$_id",
          instructorName: "$instructor.name",
          instructorEmail: "$instructor.email",
          totalEarnings: 1,
          pendingPayout: 1,
          eligiblePayout: 1,
          paidOut: 1,
          totalPayments: 1,
        },
      },
      { $sort: { eligiblePayout: -1 } },
    ]);

    return res.status(200).json({
      success: true,
      data: payouts,
    });
  } catch (error) {
    console.error("Admin payouts error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch instructor payouts",
    });
  }
};

const markPayoutAsPaid = async (req, res) => {
  try {
    const { instructorId } = req.params;
    const { payoutReference } = req.body;

    if (
      typeof payoutReference !== "string" ||
      !payoutReference.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Payout reference is required",
      });
    }

    const payments = await Payment.find({
      instructor: instructorId,
      status: "paid",
      payoutStatus: "pending",
    });

    let updatedCount = 0;

    for (const payment of payments) {
      const progress = await Progress.findOne({
        student: payment.student,
        course: payment.course,
      });

      const hasStarted =
        progress &&
        (
          progress.lastLesson ||
          progress.lastPosition > 0 ||
          progress.completedLessons.length > 0
        );

      if (!hasStarted) {
        continue;
      }

      const activeRefund = await RefundRequest.findOne({
        payment: payment._id,
        status: { $in: ["pending", "approved"] },
      });

      if (activeRefund) {
        continue;
      }

      const result = await Payment.updateOne(
        {
          _id: payment._id,
          instructor: instructorId,
          status: "paid",
          payoutStatus: "pending",
        },
        {
          $set: {
            payoutStatus: "paid",
            paidOutAt: new Date(),
            payoutReference: payoutReference.trim(),
          },
        }
      );

      updatedCount += result.modifiedCount;
    }

    if (updatedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "No eligible pending payouts found for this instructor",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Eligible instructor payouts marked as paid",
      updatedPayments: updatedCount,
    });
  } catch (error) {
    console.error("Mark payout error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update instructor payout",
    });
  }
};

module.exports = {
  getInstructorPayouts,
  markPayoutAsPaid,
};
