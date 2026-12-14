import { Fragment, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./AdminAnalytics.css";
import "./AdminUsers.css";

function AdminAnalytics() {
  const { token } = useAuth();

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [transactions, setTransactions] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [transactionsError, setTransactionsError] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [enrollmentStatusFilter, setEnrollmentStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [expandedId, setExpandedId] = useState("");

  const fetchTransactions = async () => {
    try {
      setTransactionsLoading(true);
      setTransactionsError("");

      const response = await fetch(
      `${import.meta.env.VITE_API_URL}/api/admin/analytics/transactions`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to fetch transactions");
      }

      setTransactions(data.data || []);
    } catch (err) {
      setTransactionsError(err.message);
    } finally {
      setTransactionsLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;

    let ignore = false;

    fetch(`${import.meta.env.VITE_API_URL}/api/admin/analytics`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to fetch analytics");
        }

        return data;
      })
      .then((data) => {
        if (!ignore) setAnalytics(data.data);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [token]);

  useEffect(() => {
    if (!token) return;

    let ignore = false;

    fetch(`${import.meta.env.VITE_API_URL}/api/admin/analytics/transactions`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to fetch transactions");
        }

        return data;
      })
      .then((data) => {
        if (!ignore) setTransactions(data.data || []);
      })
      .catch((err) => {
        if (!ignore) setTransactionsError(err.message);
      })
      .finally(() => {
        if (!ignore) setTransactionsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [token]);

  if (loading) {
    return <div className="admin-analytics">Loading analytics...</div>;
  }

  if (error) {
    return <div className="admin-analytics analytics-error">{error}</div>;
  }

  if (!analytics) {
    return <div className="admin-analytics">No analytics available.</div>;
  }

  const sections = [
    {
      title: "Users",
      items: [
        { label: "Total Students", value: analytics.users.totalStudents },
        { label: "Total Instructors", value: analytics.users.totalInstructors },
      ],
    },
    {
      title: "Courses",
      items: [
        { label: "Total Courses", value: analytics.courses.totalCourses },
        { label: "Published Courses", value: analytics.courses.publishedCourses },
        { label: "Pending Courses", value: analytics.courses.pendingCourses },
      ],
    },
    {
      title: "Enrollments",
      items: [
        { label: "Total Enrollments", value: analytics.enrollments.totalEnrollments },
        { label: "Active Enrollments", value: analytics.enrollments.activeEnrollments },
        { label: "Completed Enrollments", value: analytics.enrollments.completedEnrollments },
        { label: "Cancelled Enrollments", value: analytics.enrollments.cancelledEnrollments },
      ],
    },
  ];

  const paidCount = transactions.filter(
    (item) => item.enrollmentType === "Paid"
  ).length;

  const freeCount = transactions.filter(
    (item) => item.enrollmentType === "Free"
  ).length;

  const totalRevenue = transactions
    .filter((item) => item.enrollmentType === "Paid")
    .reduce((total, item) => total + (Number(item.amount) || 0), 0);

  const paymentMethods = [
    ...new Set(
      transactions
        .map((item) => item.paymentMethod)
        .filter((method) => method && method !== "N/A")
    ),
  ];

  const filteredTransactions = transactions.filter((item) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (item.student?.name || "").toLowerCase().includes(searchText) ||
      (item.student?.email || "").toLowerCase().includes(searchText) ||
      (item.course?.title || "").toLowerCase().includes(searchText) ||
      (item.instructor?.name || "").toLowerCase().includes(searchText) ||
      (item.instructor?.email || "").toLowerCase().includes(searchText);

    const matchesType =
      typeFilter === "all" || item.enrollmentType === typeFilter;

    const matchesPaymentStatus =
      paymentStatusFilter === "all" ||
      item.paymentStatus === paymentStatusFilter;

    const matchesEnrollmentStatus =
      enrollmentStatusFilter === "all" ||
      item.enrollmentStatus === enrollmentStatusFilter;

    const matchesMethod =
      methodFilter === "all" || item.paymentMethod === methodFilter;

    return (
      matchesSearch &&
      matchesType &&
      matchesPaymentStatus &&
      matchesEnrollmentStatus &&
      matchesMethod
    );
  });

  return (
    <div className="admin-analytics">
      <div className="analytics-heading">
        <div>
          <h2>Analytics Overview</h2>
          <p>Monitor LearnSphere platform performance.</p>
        </div>
      </div>

      {sections.map((section) => (
        <section className="analytics-section" key={section.title}>
          <h3>{section.title}</h3>

          <div className="analytics-grid">
            {section.items.map((item) => (
              <div className="analytics-card" key={item.label}>
                <p>{item.label}</p>
                <h2>{item.value}</h2>
              </div>
            ))}
          </div>
        </section>
      ))}

      <section className="analytics-section">
        <h3>Revenue Overview</h3>

        <div className="analytics-grid">
          {analytics.revenue?.map((item) => (
            <div className="analytics-card" key={item.currency}>
              <p>Total Revenue ({item.currency})</p>
              <h2>
                {new Intl.NumberFormat("en-IN", {
                  style: "currency",
                  currency: item.currency,
                  maximumFractionDigits: 2,
                }).format(item.totalRevenue / 100)}
              </h2>
              <span>{item.totalPayments} successful payments</span>
            </div>
          ))}

          {(!analytics.revenue || analytics.revenue.length === 0) && (
            <div className="analytics-card">
              <p>Total Revenue</p>
              <h2>₹0</h2>
              <span>No successful payments yet.</span>
            </div>
          )}
        </div>
      </section>

      <section className="analytics-section">
        <div className="admin-users-heading">
          <div>
            <h3>Payment & Enrollment History</h3>
            <p>View and manage platform enrollment records.</p>
          </div>

          <button onClick={fetchTransactions} disabled={transactionsLoading}>
            {transactionsLoading ? "Refreshing..." : "Refresh History"}
          </button>
        </div>

        <div className="admin-user-filters">
          <input
            type="text"
            placeholder="Search student, course or instructor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">All Types</option>
            <option value="Paid">Paid</option>
            <option value="Free">Free</option>
          </select>

          <select
            value={paymentStatusFilter}
            onChange={(e) => setPaymentStatusFilter(e.target.value)}
          >
            <option value="all">All Payment Status</option>
            <option value="paid">Paid</option>
            <option value="N/A">N/A</option>
          </select>

          <select
            value={enrollmentStatusFilter}
            onChange={(e) => setEnrollmentStatusFilter(e.target.value)}
          >
            <option value="all">All Enrollment Status</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
          >
            <option value="all">All Payment Methods</option>
            {paymentMethods.map((method) => (
              <option value={method} key={method}>
                {method}
              </option>
            ))}
            <option value="N/A">N/A</option>
          </select>
        </div>

        <div className="analytics-grid transaction-summary">
          <div className="analytics-card">
            <p>Total Records</p>
            <h2>{transactions.length}</h2>
          </div>

          <div className="analytics-card">
            <p>Paid Enrollments</p>
            <h2>{paidCount}</h2>
          </div>

          <div className="analytics-card">
            <p>Free Enrollments</p>
            <h2>{freeCount}</h2>
          </div>

          <div className="analytics-card">
            <p>Total Revenue</p>
            <h2>
              {new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 2,
              }).format(totalRevenue)}
            </h2>
          </div>
        </div>

        {transactionsError && (
          <p className="analytics-error">{transactionsError}</p>
        )}

        {transactionsLoading ? (
          <p>Loading transaction history...</p>
        ) : filteredTransactions.length === 0 ? (
          <p className="admin-user-empty">No records found.</p>
        ) : (
          <div className="admin-users-table-wrapper">
            <table className="transaction-table admin-users-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Instructor</th>
                  <th>Amount</th>
                  <th>Type</th>
                  <th>Payment Status</th>
                  <th>Enrollment Status</th>
                  <th>Details</th>
                </tr>
              </thead>

              <tbody>
                {filteredTransactions.map((item, index) => {
                  const rowId = `${item.orderId}-${item.student?._id}-${index}`;
                  const isExpanded = expandedId === rowId;

                  return (
                    <Fragment key={rowId}>
                      <tr key={rowId}>
                        <td>
                          {item.student?.name || "N/A"}
                          <br />
                          <small>{item.student?.email || ""}</small>
                        </td>

                        <td>{item.course?.title || "N/A"}</td>

                        <td>
                          {item.instructor?.name || "N/A"}
                          <br />
                          <small>{item.instructor?.email || ""}</small>
                        </td>

                        <td>
                          {new Intl.NumberFormat("en-IN", {
                            style: "currency",
                            currency: item.currency || "INR",
                          }).format(item.amount || 0)}
                        </td>

                        <td>
                          <span className={`user-role ${item.enrollmentType?.toLowerCase()}`}>
                            {item.enrollmentType}
                          </span>
                        </td>

                        <td>{item.paymentStatus}</td>

                        <td>
                          <span className={`user-status ${item.enrollmentStatus}`}>
                            {item.enrollmentStatus}
                          </span>
                        </td>

                        <td>
                          <button
                            className="user-action activate"
                            onClick={() =>
                              setExpandedId(isExpanded ? "" : rowId)
                            }
                          >
                            {isExpanded ? "Hide" : "View"}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr key={`${rowId}-details`} className="transaction-details-row">
                          <td colSpan="8">
                            <div className="transaction-details">
                              <p>
                                <strong>Payment Method:</strong>{" "}
                                {item.paymentMethod}
                              </p>
                              <p>
                                <strong>Payment ID:</strong>{" "}
                                {item.paymentId}
                              </p>
                              <p>
                                <strong>Order ID:</strong> {item.orderId}
                              </p>
                              <p>
                                <strong>Payment Date:</strong>{" "}
                                {item.paymentDate
                                  ? new Date(item.paymentDate).toLocaleString("en-IN")
                                  : "N/A"}
                              </p>
                              <p>
                                <strong>Enrollment Date:</strong>{" "}
                                {item.enrollmentDate
                                  ? new Date(item.enrollmentDate).toLocaleString("en-IN")
                                  : "N/A"}
                              </p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="admin-users-count">
          Showing {filteredTransactions.length} of {transactions.length} records
        </p>
      </section>
    </div>
  );
}

export default AdminAnalytics;
