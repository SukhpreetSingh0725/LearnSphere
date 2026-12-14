import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./InstructorDashboard.css";
import InstructorCourses from "./InstructorCourses";
import CreateCourse from "./CreateCourse";
import CurriculumBuilder from "./CurriculumBuilder";
import Students from "./Students";
import InstructorAnalytics from "./InstructorAnalytics";
import InstructorSettings from "./InstructorSettings";
import InstructorQuizzes from "./InstructorQuizzes";
import InstructorAssignments from "./InstructorAssignments";
import InstructorQuestions from "./InstructorQuestions";
import InstructorAnnouncements from "./InstructorAnnouncements";
import InstructorEarnings from "./InstructorEarnings";
import Swal from "sweetalert2";

function InstructorDashboard() {
  const { token, user, logout } = useAuth();
const [analytics, setAnalytics] = useState(null);

useEffect(() => {
  let ignore = false;

  const fetchAnalytics = async () => {
    try {
      const response = await fetch(
  `${import.meta.env.VITE_API_URL}/api/instructor/analytics`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok && data.success && !ignore) {
        setAnalytics(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch instructor analytics:", error);
    }
  };

  if (token) {
    fetchAnalytics();
  }

  return () => {
    ignore = true;
  };
}, [token]);
const [activeTab, setActiveTab] = useState("Overview");
const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

const handleLogout = async () => {
  const result = await Swal.fire({
    title: "Logout?",
    text: "Are you sure you want to logout from your instructor account?",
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
    "My Courses",
    "Create Course",
    "Curriculum Builder",
    "Quiz Management",
    "Assignment Management",
    "Q&A Management",
    "Announcements",
    "Students",
    "Analytics",
    "Earnings",
    "Settings",
    
  ];

  return (
    <div className="instructor-dashboard">

     {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div
          className="instructor-sidebar-overlay"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`instructor-sidebar
          ${sidebarCollapsed ? "instructor-sidebar-collapsed" : ""}
          ${mobileSidebarOpen ? "instructor-sidebar-mobile-open" : ""}`}
      >

        <div className="instructor-brand">
          <h2>LearnSphere</h2>
          <p>Instructor Panel</p>
        </div>

        <nav className="instructor-menu">
          {menuItems.map((item) => (
            <button
              key={item}
              className={activeTab === item ? "active" : ""}
              onClick={() => {
                setActiveTab(item);
                setMobileSidebarOpen(false);
              }}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="instructor-sidebar-footer">
  <p>LearnSphere © 2026</p>

  <button
    className="instructor-logout-btn"
    onClick={handleLogout}
  >
    Logout
  </button>
</div>

      </aside>

      {/* Main Content */}
      <main className="instructor-main">

      <button
        className="instructor-sidebar-toggle"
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

        <header className="instructor-topbar">
          <div>
            <h1>{activeTab}</h1>
            <p>Manage your teaching activities</p>
          </div>

          <div className="instructor-profile">
    <div className="instructor-avatar">
        {user?.name?.charAt(0).toUpperCase() || "I"}
    </div>

    <button
        className="instructor-profile-link"
        onClick={() => setActiveTab("Settings")}
    >
        {user?.name || "Instructor"}
    </button>
</div>
        </header>

        {activeTab === "Overview" && (
          <section className="instructor-overview">

            <div className="instructor-welcome">
              <h2>Welcome to LearnSphere!</h2>
              <p>Manage your courses and share your knowledge with students.</p>
            </div>

            <div className="instructor-stats">

<div className="instructor-stat-card">
    <div className="stat-card-top">
        <span>Total Courses</span>
        <div className="stat-card-icon blue">📚</div>
    </div>
    <h2>{analytics ? analytics.totalCourses : "..."}</h2>
    <p>Courses created by you</p>
</div>

<div className="instructor-stat-card">
    <div className="stat-card-top">
        <span>Total Students</span>
        <div className="stat-card-icon green">👨‍🎓</div>
    </div>
    <h2>{analytics ? analytics.totalStudents : "..."}</h2>
    <p>Students enrolled in your courses</p>
</div>

<div className="instructor-stat-card">
    <div className="stat-card-top">
        <span>Published Courses</span>
        <div className="stat-card-icon purple">🚀</div>
    </div>
    <h2>{analytics ? analytics.publishedCourses : "..."}</h2>
    <p>Courses available to students</p>
</div>

<div className="instructor-stat-card">
    <div className="stat-card-top">
        <span>Pending Approval</span>
        <div className="stat-card-icon orange">⏳</div>
    </div>
    <h2>{analytics ? analytics.pendingCourses : "..."}</h2>
    <p>Courses awaiting admin review</p>
</div>

</div>

            <div className="instructor-quick-actions">
              <h2>Quick Actions</h2>

              <button onClick={() => setActiveTab("Create Course")}>
                + Create New Course
              </button>

              <button onClick={() => setActiveTab("My Courses")}>
                View My Courses
              </button>
            </div>

          </section>
        )}

{activeTab === "My Courses" && (
  <InstructorCourses
    onCreateCourse={() => setActiveTab("Create Course")}
  />
)}
          {activeTab === "Create Course" && <CreateCourse />}
          {activeTab === "Curriculum Builder" && <CurriculumBuilder />}
          {activeTab === "Quiz Management" && <InstructorQuizzes />}
          {activeTab === "Assignment Management" && <InstructorAssignments />}
          {activeTab === "Students" && <Students />}
          {activeTab === "Q&A Management" && <InstructorQuestions />}
          {activeTab === "Announcements" && <InstructorAnnouncements />}
          {activeTab === "Analytics" && <InstructorAnalytics />}
          {activeTab === "Earnings" && <InstructorEarnings />}
          {activeTab === "Settings" && <InstructorSettings />}

      </main>
    </div>
  );
}

export default InstructorDashboard;