import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./InstructorEarnings.css";

function InstructorEarnings() {
  const { token } = useAuth();

  const [earnings, setEarnings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchEarnings = async () => {
      try {
        const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/instructor/analytics/earnings`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch earnings");
        }

        setEarnings(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (token) fetchEarnings();
  }, [token]);

  const formatAmount = (amount = 0) => `₹${(amount / 100).toFixed(2)}`;

  if (loading) return <p>Loading earnings...</p>;
  if (error) return <p>{error}</p>;

  return (
    <div className="instructor-earnings">
      <div className="earnings-header">
        <h2>Earnings Overview</h2>
        <p>Track your course revenue, payouts and payment history.</p>
      </div>

      <div className="earnings-stats">
        <div className="earnings-stat-card total">
          <span>Total Earnings</span>
          <h2>{formatAmount(earnings.totalEarnings)}</h2>
          <p>Your share from course sales</p>
        </div>

        <div className="earnings-stat-card pending">
          <span>Pending Payout</span>
          <h2>{formatAmount(earnings.pendingPayout)}</h2>
          <p>Awaiting payout eligibility</p>
        </div>

        <div className="earnings-stat-card eligible">
          <span>Eligible Payout</span>
          <h2>{formatAmount(earnings.eligiblePayout)}</h2>
          <p>Available for admin processing</p>
        </div>

        <div className="earnings-stat-card paid">
          <span>Paid Out</span>
          <h2>{formatAmount(earnings.paidOut)}</h2>
          <p>Already marked as paid</p>
        </div>
      </div>

      <div className="earnings-history-card">
        <div className="earnings-history-header">
          <div>
            <h3>Payment History</h3>
            <p>Details of your course payment transactions.</p>
          </div>
          <span className="earnings-payment-count">
            {earnings.payments.length} Payments
          </span>
        </div>

        <div className="instructor-earnings-table">
          <table>
            <thead>
              <tr>
                <th>Course</th>
                <th>Amount</th>
                <th>Your Earnings</th>
                <th>Platform Commission</th>
                <th>Payout Status</th>
                <th>Eligibility</th>
                <th>Payment Date</th>
              </tr>
            </thead>

            <tbody>
              {earnings.payments.length === 0 ? (
                <tr>
                  <td colSpan="7" className="earnings-empty">
                    No earnings yet.
                  </td>
                </tr>
              ) : (
                earnings.payments.map((payment) => (
                  <tr key={payment._id}>
                    <td className="earnings-course-name">
                      {payment.course?.title || "Course"}
                    </td>
                    <td>{formatAmount(payment.amount)}</td>
                    <td className="earnings-amount">
                      {formatAmount(payment.instructorEarnings)}
                    </td>
                    <td>{formatAmount(payment.platformCommission)}</td>
                    <td>
                      <span
                        className={`earnings-status ${payment.payoutStatus?.toLowerCase()}`}
                      >
                        {payment.payoutStatus}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`earnings-status ${(payment.eligibilityStatus || "not-started").toLowerCase().replace(/\s+/g, "-")}`}
                      >
                        {payment.eligibilityStatus || "Not Started"}
                      </span>
                    </td>
                    <td>
                      {payment.paidAt
                        ? new Date(payment.paidAt).toLocaleDateString()
                        : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default InstructorEarnings;
