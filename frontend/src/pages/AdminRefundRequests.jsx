import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./AdminRefundRequests.css";
import Swal from "sweetalert2";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

function AdminRefundRequests() {
  const { token } = useAuth();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/api/admin/refund-requests`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load refund requests");
      }

      setRequests(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchRequests();
  }, [token]);

  const handleAction = async (requestId, action) => {
    const isApprove = action === "approve";

    const result = await Swal.fire({
      title: isApprove ? "Approve Refund Request?" : "Reject Refund Request?",
      text: isApprove
        ? "Are you sure you want to approve this refund request?"
        : "Please provide a reason for rejecting this request.",
      icon: "warning",
      input: "textarea",
      inputPlaceholder: isApprove
        ? "Optional admin note..."
        : "Enter rejection reason...",
      inputAttributes: {
        "aria-label": "Admin note",
      },
      inputValidator: (value) => {
        if (!isApprove && !value?.trim()) {
          return "Please enter a rejection reason.";
        }
      },
      showCancelButton: true,
      confirmButtonText: isApprove ? "Yes, Approve" : "Yes, Reject",
      cancelButtonText: "Cancel",
      confirmButtonColor: isApprove ? "#16a34a" : "#dc2626",
      cancelButtonColor: "#64748b",
    });

    if (!result.isConfirmed) return;

    const adminNote = result.value || "";

    setActionLoading((prev) => ({
      ...prev,
      [requestId]: true,
    }));

    try {
      const response = await fetch(
        `${API}/api/admin/refund-requests/${requestId}/${action}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ adminNote }),
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || `Unable to ${action} request`);
      }

      await fetchRequests();

      await Swal.fire({
        title: "Success!",
        text: data.message || `Refund request ${action}d successfully.`,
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
      setActionLoading((prev) => ({
        ...prev,
        [requestId]: false,
      }));
    }
  };

  const filteredRequests = requests.filter((request) => {
    const matchesStatus =
      statusFilter === "all" || request.status === statusFilter;

    const searchText = search.toLowerCase().trim();

    const matchesSearch =
      !searchText ||
      request.student?.name?.toLowerCase().includes(searchText) ||
      request.student?.email?.toLowerCase().includes(searchText) ||
      request.course?.title?.toLowerCase().includes(searchText);

    return matchesStatus && matchesSearch;
  });

  if (loading) return <p>Loading refund requests...</p>;

  if (error) return <p className="admin-refund-error">{error}</p>;

  return (
    <div className="admin-refunds">
      <div className="admin-refunds-heading">
        <div>
          <h2>Student Refund Requests</h2>
          <p>Review and manage student refund applications.</p>
        </div>

        <button onClick={fetchRequests}>Refresh</button>
      </div>

      <div className="admin-refund-filters">
        <input
          type="text"
          placeholder="Search student or course..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="processed">Processed</option>
          <option value="failed">Failed</option>
        </select>

        <span>
          Showing {filteredRequests.length} of {requests.length} requests
        </span>
      </div>

      {filteredRequests.length === 0 ? (
        <p className="admin-refund-empty">No matching refund requests found.</p>
      ) : (
        <div className="admin-refund-list">
          {filteredRequests.map((request) => (
            <div className="admin-refund-card" key={request._id}>
              <div className="admin-refund-card-header">
                <h3>{request.course?.title || "Course unavailable"}</h3>
                <span className={`refund-badge ${request.status}`}>
                  {request.status}
                </span>
              </div>

              <p>
                <strong>Student:</strong> {request.student?.name || "Unknown"}
              </p>

              <p>
                <strong>Email:</strong> {request.student?.email || "N/A"}
              </p>

              <p>
                <strong>Amount:</strong> {request.payment?.currency || "INR"}{" "}
                {request.payment?.amount != null
                  ? (request.payment.amount / 100).toFixed(2)
                  : "N/A"}
              </p>

              <p>
                <strong>Reason:</strong> {request.reason}
              </p>

              <p>
                <strong>Requested:</strong>{" "}
                {new Date(request.createdAt).toLocaleString()}
              </p>

              {request.adminNote && (
                <p>
                  <strong>Admin Note:</strong> {request.adminNote}
                </p>
              )}

              {request.status === "pending" && (
                <div className="admin-refund-actions">
                  <button
                    className="refund-approve-btn"
                    disabled={actionLoading[request._id]}
                    onClick={() => handleAction(request._id, "approve")}
                  >
                    Approve
                  </button>

                  <button
                    className="refund-reject-btn"
                    disabled={actionLoading[request._id]}
                    onClick={() => handleAction(request._id, "reject")}
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminRefundRequests;
