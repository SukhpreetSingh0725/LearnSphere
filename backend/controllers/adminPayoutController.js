
const Payment = require("../models/Payment");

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
        $group: {
          _id: "$instructor",
          totalEarnings: { $sum: "$instructorEarnings" },
          pendingPayout: {
            $sum: {
              $cond: [
                { $eq: ["$payoutStatus", "pending"] },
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
          paidOut: 1,
          totalPayments: 1,
        },
      },
      { $sort: { pendingPayout: -1 } },
    ]);

    return res.status(200).json({
      success: true,
      data: payouts,
    });
  } catch (error) {
    console.error("Admin payouts error:", error.message);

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

    const result = await Payment.updateMany(
      {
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

    if (result.modifiedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "No pending payouts found for this instructor",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Instructor payout marked as paid",
      updatedPayments: result.modifiedCount,
    });
  } catch (error) {
    console.error("Mark payout error:", error.message);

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
