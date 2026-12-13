
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./RefundHistory.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

function RefundHistory() {
  const { token } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const response = await fetch(
          `${API}/api/payments/refund-requests`,
          {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load refund history");
        }

        setRequests(data.data || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (token) fetchRequests();
  }, [token]);

  if (loading) return <p>Loading refund history...</p>;
  if (error) return <p className="refund-history-error">{error}</p>;

  return (
    <div className="refund-history-page">
      <div className="refund-history-heading">
        <h2>Refund History</h2>
        <p>Track all your course refund requests.</p>
      </div>

      {requests.length === 0 ? (
        <div className="refund-history-empty">
          No refund requests found.
        </div>
      ) : (
        <div className="refund-history-list">
          {requests.map((request) => (
            <div className="refund-history-card" key={request._id}>
              <div className="refund-history-card-header">
                <h3>{request.course?.title || "Course"}</h3>
                <span className={`refund-badge ${request.status}`}>
                  {request.status}
                </span>
              </div>

              <p>
                Amount: ₹
                {((request.payment?.amount || 0) / 100).toFixed(2)}
              </p>
              <p>Reason: {request.reason}</p>
              <p>
                Requested:{" "}
                {new Date(request.createdAt).toLocaleDateString()}
              </p>

              {request.adminNote && (
                <p>Admin Note: {request.adminNote}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default RefundHistory;
