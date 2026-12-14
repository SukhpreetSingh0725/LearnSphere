import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./AdminDashboard.css";
import AdminCourses from "./AdminCourses";
import AdminUsers from "./AdminUsers";
import AdminAnalytics from "./AdminAnalytics";
import AdminInstructors from "./AdminInstructors";
import AdminRefundRequests from "./AdminRefundRequests";
import AdminPayouts from "./AdminPayouts";
import Swal from "sweetalert2";

function AdminDashboard() {
  const { user, token, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("Overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/stats`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to load statistics");
        }

        setStats(data.data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchStats();
    }
  }, [token]);

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Logout?",
      text: "Are you sure you want to logout from the admin panel?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Logout",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
    });

    if (result.isConfirmed) {
      logout();
    }
  };

  const menuItems = [
    "Overview",
    "Course Management",
    "User Management",
    "Instructor Management",
    "Analytics",
    "Refund Requests",
    "Instructor Payouts",
  ];

  return (
    <div className="admin-layout">
      {mobileSidebarOpen && (
        <div
          className="admin-sidebar-overlay"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <aside
        className={`admin-sidebar
    ${sidebarCollapsed ? "admin-sidebar-collapsed" : ""}
    ${mobileSidebarOpen ? "admin-sidebar-mobile-open" : ""}`}
      >
        <div className="admin-logo">
          <h2>LearnSphere</h2>
          <p>Admin Panel</p>
        </div>

        <nav className="admin-menu">
          {menuItems.map((item) => (
            <button
              key={item}
              title={item}
              className={
                activeTab === item
                  ? "admin-menu-item active"
                  : "admin-menu-item"
              }
              onClick={() => {
                setActiveTab(item);
                setMobileSidebarOpen(false);
              }}
            >
              {item}
            </button>
          ))}
        </nav>

        <button className="admin-logout" onClick={handleLogout}>
          Logout
        </button>
      </aside>
      <main className="admin-main">
        <header className="admin-header">
          <button
            className="admin-sidebar-toggle"
            onClick={() => {
              if (window.innerWidth <= 700) {
                setMobileSidebarOpen(!mobileSidebarOpen);
              } else {
                setSidebarCollapsed(!sidebarCollapsed);
              }
            }}
            aria-label="Toggle sidebar"
          >
            ☰
          </button>
          <div className="admin-header-title">
            <h1>{activeTab}</h1>
            <p>Manage your LearnSphere platform</p>
          </div>

          <div className="admin-profile">
            <div className="admin-profile-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || "A"}
            </div>

            <span className="admin-profile-name">
              {user?.name || "LearnSphere Admin"}
            </span>
          </div>
        </header>

        {activeTab === "Overview" && (
          <section className="admin-content">
            <div className="admin-overview-welcome">
              <h2>Welcome to LearnSphere!</h2>
              <p>
                Monitor your platform, manage courses and oversee your learning
                community.
              </p>
            </div>

            {loading && <p>Loading statistics...</p>}

            {error && <div className="admin-overview-error">{error}</div>}

            {!loading && !error && stats && (
              <div className="admin-stats-grid">
                <div className="admin-stat-card">
                  <div>
                    <h3>Total Courses</h3>
                    <p>{stats.totalCourses}</p>
                  </div>
                  <span className="admin-stat-icon blue">📚</span>
                </div>

                <div className="admin-stat-card">
                  <div>
                    <h3>Total Students</h3>
                    <p>{stats.totalStudents}</p>
                  </div>
                  <span className="admin-stat-icon green">👨‍🎓</span>
                </div>

                <div className="admin-stat-card">
                  <div>
                    <h3>Total Instructors</h3>
                    <p>{stats.totalInstructors}</p>
                  </div>
                  <span className="admin-stat-icon purple">👨‍🏫</span>
                </div>

                <div className="admin-stat-card">
                  <div>
                    <h3>Pending Approval</h3>
                    <p>{stats.pendingCourses}</p>
                  </div>
                  <span className="admin-stat-icon orange">⏳</span>
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === "Course Management" && (
          <section className="admin-content">
            <AdminCourses />
          </section>
        )}

        {activeTab === "User Management" && (
          <section className="admin-content">
            <AdminUsers />
          </section>
        )}

        {activeTab === "Instructor Management" && (
          <section className="admin-content">
            <AdminInstructors />
          </section>
        )}
        {activeTab === "Analytics" && (
          <section className="admin-content">
            <AdminAnalytics />
          </section>
        )}
        {activeTab === "Refund Requests" && (
          <section className="admin-content">
            <AdminRefundRequests />
          </section>
        )}
        {activeTab === "Instructor Payouts" && (
          <section className="admin-content">
            <AdminPayouts />
          </section>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
