const { processPaymentRefund } = require("../services/refundService");

const processRefund = async (req, res) => {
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

    const result = await processPaymentRefund(
      paymentId,
      reason?.trim() || "Admin initiated refund"
    );

    return res.status(200).json({
      success: true,
      message: "Refund request submitted",
      ...result,
    });
  } catch (error) {
    console.error("Process refund error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to process refund",
    });
  }
};

module.exports = { processRefund };
