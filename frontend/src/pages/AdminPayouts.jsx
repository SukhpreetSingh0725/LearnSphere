import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./AdminPayouts.css";
import Swal from "sweetalert2";

const API = `${import.meta.env.VITE_API_URL}/api/admin`;

function AdminPayouts() {
  const { token } = useAuth();

  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [references, setReferences] = useState({});
  const [processingId, setProcessingId] = useState("");

  const fetchPayouts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/payouts`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load payouts");
      }

      setPayouts(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchPayouts();
  }, [token]);

  const markAsPaid = async (instructorId) => {
    const payoutReference = references[instructorId]?.trim();

    if (!payoutReference) {
      await Swal.fire({
        title: "Reference Required",
        text: "Enter a payout reference before marking as paid.",
        icon: "warning",
        confirmButtonColor: "#2563eb",
      });
      return;
    }

    const result = await Swal.fire({
      title: "Mark Payout as Paid?",
      text: "All eligible payouts for this instructor will be marked as paid.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Mark as Paid",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#16a34a",
      cancelButtonColor: "#64748b",
    });

    if (!result.isConfirmed) return;

    try {
      setProcessingId(instructorId);
      setError("");

      const response = await fetch(`${API}/payouts/${instructorId}/mark-paid`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ payoutReference }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update payout");
      }

      setReferences((prev) => ({ ...prev, [instructorId]: "" }));

      await fetchPayouts();

      await Swal.fire({
        title: "Payout Updated!",
        text: `${data.message}. Updated payments: ${data.updatedPayments}`,
        icon: "success",
        confirmButtonColor: "#2563eb",
      });
    } catch (err) {
      await Swal.fire({
        title: "Error!",
        text: err.message,
        icon: "error",
        confirmButtonColor: "#2563eb",
      });
    } finally {
      setProcessingId("");
    }
  };

  const formatAmount = (amount) =>
    `₹${((amount || 0) / 100).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  if (loading) return <p>Loading instructor payouts...</p>;

  return (
    <div className="admin-payouts">
      <div className="admin-payouts-heading">
        <div>
          <h2>Instructor Payout Management</h2>
          <p>Review instructor earnings and manage eligible payouts.</p>
        </div>

        <button onClick={fetchPayouts} className="payout-refresh-btn">
          Refresh
        </button>
      </div>

      {error && <div className="payout-message error">{error}</div>}

      {payouts.length === 0 ? (
        <p className="payout-empty">No instructor payout records found.</p>
      ) : (
        <div className="payout-table-wrapper">
          <table className="payout-table">
            <thead>
              <tr>
                <th>Instructor</th>
                <th>Total Earnings</th>
                <th>Pending Payout</th>
                <th>Eligible Payout</th>
                <th>Paid Out</th>
                <th>Payments</th>
                <th>Payout Reference</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {payouts.map((item) => (
                <tr key={item.instructorId}>
                  <td>
                    <strong>{item.instructorName}</strong>
                    <small>{item.instructorEmail}</small>
                  </td>

                  <td>{formatAmount(item.totalEarnings)}</td>
                  <td>{formatAmount(item.pendingPayout)}</td>
                  <td className="eligible-amount">
                    {formatAmount(item.eligiblePayout)}
                  </td>
                  <td>{formatAmount(item.paidOut)}</td>
                  <td>{item.totalPayments}</td>

                  <td>
                    <input
                      type="text"
                      placeholder="Enter reference"
                      value={references[item.instructorId] || ""}
                      onChange={(e) =>
                        setReferences((prev) => ({
                          ...prev,
                          [item.instructorId]: e.target.value,
                        }))
                      }
                      disabled={
                        !item.eligiblePayout ||
                        processingId === item.instructorId
                      }
                    />
                  </td>

                  <td>
                    <button
                      className="mark-paid-btn"
                      onClick={() => markAsPaid(item.instructorId)}
                      disabled={
                        !item.eligiblePayout ||
                        !references[item.instructorId]?.trim() ||
                        processingId === item.instructorId
                      }
                    >
                      {processingId === item.instructorId
                        ? "Processing..."
                        : "Mark as Paid"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminPayouts;
