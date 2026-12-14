import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import "./Students.css";

function Students() {
  const [searchTerm, setSearchTerm] = useState("");
  const { token } = useAuth();

  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(true);


  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);
        setError("");
  
        const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/courses/my-courses`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );
  
        const data = await response.json();
  
        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch courses");
        }
  
        setCourses(data.data || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
  
    if (token) {
      fetchCourses();
    }
  }, [token]);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        setStudentsLoading(true);
  
        const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/enrollments/instructor/students`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );
  
        const data = await response.json();
  
        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch students");
        }
  
        setStudents(data.data || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setStudentsLoading(false);
      }
    };
  
    if (token) {
      fetchStudents();
    }
  }, [token]);


  return (
    <div className="students-page">
      <div className="students-heading">
        <div>
          <h2>My Students</h2>
          <p>Manage and monitor students enrolled in your courses.</p>
        </div>
      </div>
    
        <div className="students-stats">
          <div className="student-stat-card">
            <h3>Total Students</h3>
            <p>
              {studentsLoading ? "..." : new Set(
                students.map((enrollment) => enrollment.student?._id)
                  .filter(Boolean)
              ).size}
            </p>
          </div>

          <div className="student-stat-card">
            <h3>Active Students</h3>
            <p>
              {studentsLoading ? "..." : new Set(
                students
                  .filter((enrollment) => enrollment.status === "active")
                  .map((enrollment) => enrollment.student?._id)
                  .filter(Boolean)
              ).size}
            </p>
          </div>

          <div className="student-stat-card">
            <h3>Total Courses</h3>
            <p>{loading ? "..." : courses.length}</p>
          </div>
        </div>

      <div className="students-content">
      <div className="students-toolbar">
        <input
            type="text"
            placeholder="Search students..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
        />
          <select
            className="students-course-filter"
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
          >
            <option value="all">All Courses</option>

            {courses.map((course) => (
              <option key={course._id} value={course._id}>
                {course.title}
              </option>
            ))}
          </select>
        </div>
        {loading && <p>Loading courses...</p>}

        {error && <p className="students-error">{error}</p>}

        <div className="students-table-container">
          <table className="students-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Email</th>
                <th>Course</th>
                <th>Enrollment Date</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
                {studentsLoading ? (
                  <tr>
                    <td colSpan="5" className="students-empty-cell">
                      Loading students...
                    </td>
                  </tr>
                ) : students.filter((enrollment) => {
                    const studentName = enrollment.student?.name || "";
                    const studentEmail = enrollment.student?.email || "";
                   

                    const matchesSearch =
                      studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      studentEmail.toLowerCase().includes(searchTerm.toLowerCase());

                    const matchesCourse =
                      selectedCourse === "all" ||
                      enrollment.course?._id === selectedCourse;

                    return matchesSearch && matchesCourse;
                  }).length === 0 ? (
                  <tr>
                    <td colSpan="5" className="students-empty-cell">
                      No students found.
                    </td>
                  </tr>
                ) : (
                  students
                    .filter((enrollment) => {
                      const studentName = enrollment.student?.name || "";
                      const studentEmail = enrollment.student?.email || "";

                      const matchesSearch =
                        studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        studentEmail.toLowerCase().includes(searchTerm.toLowerCase());

                      const matchesCourse =
                        selectedCourse === "all" ||
                        enrollment.course?._id === selectedCourse;

                      return matchesSearch && matchesCourse;
                    })
                    .map((enrollment) => (
                      <tr key={enrollment._id}>
                        <td>{enrollment.student?.name || "Unknown Student"}</td>
                        <td>{enrollment.student?.email || "N/A"}</td>
                        <td>{enrollment.course?.title || "Unknown Course"}</td>
                        <td>
                          {enrollment.enrolledAt
                            ? new Date(enrollment.enrolledAt).toLocaleDateString()
                            : "N/A"}
                        </td>
                        <td>
                          <span className="enrollment-status">
                            {enrollment.status}
                          </span>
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

export default Students;
