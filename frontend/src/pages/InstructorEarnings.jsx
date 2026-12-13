
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

function InstructorEarnings() {
  const { token } = useAuth();

  const [earnings, setEarnings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchEarnings = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/instructor/analytics/earnings",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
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

  const formatAmount = (amount = 0) =>
    `₹${(amount / 100).toFixed(2)}`;

  if (loading) return <p>Loading earnings...</p>;
  if (error) return <p>{error}</p>;

  return (
    <div className="instructor-earnings">
      <h2>Earnings Overview</h2>

      <div className="instructor-stats">
        <div className="instructor-stat-card">
          <span>Total Earnings</span>
          <h2>{formatAmount(earnings.totalEarnings)}</h2>
        </div>

        <div className="instructor-stat-card">
          <span>Pending Payout</span>
          <h2>{formatAmount(earnings.pendingPayout)}</h2>
        </div>

        <div className="instructor-stat-card">
          <span>Eligible Payout</span>
          <h2>{formatAmount(earnings.eligiblePayout)}</h2>
        </div>

        <div className="instructor-stat-card">
          <span>Paid Out</span>
          <h2>{formatAmount(earnings.paidOut)}</h2>
        </div>
      </div>

      <h3>Payment History</h3>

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
                <td colSpan="7">No earnings yet.</td>
              </tr>
            ) : (
              earnings.payments.map((payment) => (
                <tr key={payment._id}>
                  <td>{payment.course?.title || "Course"}</td>
                  <td>{formatAmount(payment.amount)}</td>
                  <td>{formatAmount(payment.instructorEarnings)}</td>
                  <td>{formatAmount(payment.platformCommission)}</td>
                  <td>{payment.payoutStatus}</td>
                  <td>{payment.eligibilityStatus || "Not Started"}</td>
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
  );
}

export default InstructorEarnings;
