import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./AdminCourses.css";
import Swal from "sweetalert2";

function AdminCourses() {
  const { token } = useAuth();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [priceFilter, setPriceFilter] = useState("all");

  const fetchCourses = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
      `${import.meta.env.VITE_API_URL}/api/courses/admin/all`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch courses");
      }

      setCourses(data.data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchCourses();
  }, [token]);

  const approveCourse = async (courseId) => {
    const result = await Swal.fire({
      title: "Approve Course?",
      text: "This course will be published and made available to students.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, Approve",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#16a34a",
      cancelButtonColor: "#64748b",
    });

    if (!result.isConfirmed) return;

    try {
      const response = await fetch(
       `${import.meta.env.VITE_API_URL}/api/courses/admin/${courseId}/approve`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to approve course");
      }

      await Swal.fire({
        title: "Approved!",
        text: "Course approved successfully.",
        icon: "success",
        confirmButtonColor: "#2563eb",
      });

      await fetchCourses();
    } catch (error) {
      Swal.fire({
        title: "Error!",
        text: error.message,
        icon: "error",
        confirmButtonColor: "#dc2626",
      });
    }
  };
  const rejectCourse = async (courseId) => {
    const result = await Swal.fire({
      title: "Reject Course?",
      text: "Please provide a reason for rejecting this course.",
      input: "textarea",
      inputPlaceholder: "Enter rejection reason...",
      inputAttributes: {
        "aria-label": "Rejection reason",
      },
      showCancelButton: true,
      confirmButtonText: "Reject Course",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      inputValidator: (value) => {
        if (!value || !value.trim()) {
          return "Please enter a rejection reason!";
        }
      },
    });

    if (!result.isConfirmed) return;

    const rejectionReason = result.value.trim();

    try {
      const response = await fetch(
       `${import.meta.env.VITE_API_URL}/api/courses/admin/${courseId}/reject`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ rejectionReason }),
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to reject course");
      }

      await Swal.fire({
        title: "Rejected!",
        text: "Course rejected successfully.",
        icon: "success",
        confirmButtonColor: "#2563eb",
      });

      await fetchCourses();
    } catch (error) {
      Swal.fire({
        title: "Error!",
        text: error.message,
        icon: "error",
        confirmButtonColor: "#dc2626",
      });
    }
  };

  const filteredCourses = courses.filter((course) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      course.title?.toLowerCase().includes(searchText) ||
      course.instructor?.name?.toLowerCase().includes(searchText) ||
      course.instructor?.email?.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "all" || course.status === statusFilter;

    const matchesLevel =
      levelFilter === "all" || course.level?.toLowerCase() === levelFilter;

    const matchesPrice =
      priceFilter === "all" ||
      (priceFilter === "free" && Number(course.price) === 0) ||
      (priceFilter === "paid" && Number(course.price) > 0);

    return matchesSearch && matchesStatus && matchesLevel && matchesPrice;
  });

  const pendingCount = courses.filter(
    (course) => course.status === "pending",
  ).length;

  if (loading) {
    return <p>Loading courses...</p>;
  }

  return (
    <div className="admin-courses">
      <div className="admin-courses-header">
        <div>
          <h2>Course Management</h2>
          <p>View, search and manage all courses on LearnSphere.</p>
        </div>

        <span className="admin-course-count">
          {courses.length} Total Courses
        </span>
      </div>

      {error && (
        <div className="admin-message admin-message-error">{error}</div>
      )}

      <div className="admin-course-filters">
        <input
          type="text"
          placeholder="Search by course or instructor..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Courses</option>
          <option value="pending">Pending ({pendingCount})</option>
          <option value="published">Published</option>
          <option value="rejected">Rejected</option>
          <option value="draft">Draft</option>
        </select>

        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
        >
          <option value="all">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>

        <select
          value={priceFilter}
          onChange={(e) => setPriceFilter(e.target.value)}
        >
          <option value="all">All Prices</option>
          <option value="free">Free</option>
          <option value="paid">Paid</option>
        </select>
      </div>

      {filteredCourses.length === 0 ? (
        <div className="admin-empty-state">
          <h3>No courses found</h3>
          <p>Try changing your search or status filter.</p>
        </div>
      ) : (
        <div className="admin-course-list">
          {filteredCourses.map((course) => (
            <div className="admin-course-card" key={course._id}>
              <div className="admin-course-top">
                <span className="admin-course-category">{course.category}</span>

                <span className="admin-course-status">{course.status}</span>
              </div>

              <h3>{course.title}</h3>

              <p className="admin-course-description">{course.description}</p>

              <div className="admin-course-info">
                <div>
                  <span>Instructor</span>
                  <strong>{course.instructor?.name || "Unknown"}</strong>
                </div>

                <div>
                  <span>Email</span>
                  <strong>{course.instructor?.email || "N/A"}</strong>
                </div>

                <div>
                  <span>Level</span>
                  <strong>{course.level}</strong>
                </div>

                <div>
                  <span>Course Price</span>
                  <strong>₹{course.price}</strong>
                </div>
              </div>

              {course.status === "pending" && (
                <div className="admin-course-actions">
                  <button
                    className="admin-approve-btn"
                    onClick={() => approveCourse(course._id)}
                  >
                    Approve
                  </button>

                  <button
                    className="admin-reject-btn"
                    onClick={() => rejectCourse(course._id)}
                  >
                    Reject
                  </button>
                </div>
              )}

              {course.status === "rejected" && course.rejectionReason && (
                <p className="admin-course-description">
                  Rejection reason: {course.rejectionReason}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminCourses;
