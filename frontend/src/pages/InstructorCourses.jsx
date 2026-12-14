import { useState, useEffect } from "react";
import "./InstructorCourses.css";
import { useAuth } from "../context/AuthContext";
import Swal from "sweetalert2";

function InstructorCourses({ onCreateCourse }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const coursesPerPage = 2;

  const totalPages = Math.ceil(courses.length / coursesPerPage);

  const startIndex = (currentPage - 1) * coursesPerPage;

  const currentCourses = courses.slice(startIndex, startIndex + coursesPerPage);
  const { token } = useAuth();

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);

        const response = await fetch(
          "http://localhost:5000/api/courses/my-courses",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          },
        );

        const result = await response.json();

        if (response.ok && result.success) {
          setCourses(result.data);
        } else {
          console.error(result.message || "Unable to fetch courses");
        }
      } catch (error) {
        console.error("Fetch courses error:", error);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchCourses();
    }
  }, [token]);

  const handleSubmitForApproval = async (courseId) => {
    const confirmSubmit = await Swal.fire({
      title: "Submit Course?",
      text: "Are you sure you want to submit this course for approval?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, Submit",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#2563eb",
    });

    if (!confirmSubmit.isConfirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/courses/${courseId}/submit`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (response.ok && result.success) {
        setCourses((previousCourses) =>
          previousCourses.map((course) =>
            course._id === courseId
              ? { ...course, status: "pending", rejectionReason: "" }
              : course,
          ),
        );

        Swal.fire(
          "Submitted!",
          "Course submitted for approval successfully.",
          "success",
        );
      } else {
        Swal.fire(
          "Error",
          result.message || "Unable to submit course.",
          "error",
        );
      }
    } catch (error) {
      console.error("Submit course error:", error);
      Swal.fire("Error", "Unable to connect to the server.", "error");
    }
  };
  const handleDeleteCourse = async (courseId) => {
    const confirmDelete = await Swal.fire({
      title: "Delete Course?",
      text: "Are you sure? This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#dc2626",
    });

    if (!confirmDelete.isConfirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/courses/${courseId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (response.ok && result.success) {
        setCourses((previousCourses) =>
          previousCourses.filter((course) => course._id !== courseId),
        );

        Swal.fire("Deleted!", "Course deleted successfully.", "success");
      } else {
        Swal.fire(
          "Error",
          result.message || "Unable to delete course.",
          "error",
        );
      }
    } catch (error) {
      console.error("Delete course error:", error);
      Swal.fire("Error", "Unable to connect to the server.", "error");
    }
  };

  const handleEditCourse = (course) => {
    setEditingCourse({
      ...course,
      price: String(course.price),
    });
  };

  const handleUpdateCourse = async () => {
    if (!editingCourse.title.trim()) {
      Swal.fire("Required", "Please enter the course title.", "warning");
      return;
    }

    if (!editingCourse.category.trim()) {
      Swal.fire("Required", "Please enter the course category.", "warning");
      return;
    }

    if (!editingCourse.description.trim()) {
      Swal.fire("Required", "Please enter the course description.", "warning");
      return;
    }

    if (
      editingCourse.price === "" ||
      !Number.isFinite(Number(editingCourse.price)) ||
      Number(editingCourse.price) < 0
    ) {
      Swal.fire(
        "Invalid Price",
        "Please enter a valid course price.",
        "warning",
      );
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/courses/${editingCourse._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: editingCourse.title,
            category: editingCourse.category,
            description: editingCourse.description,
            level: editingCourse.level,
            price: Number(editingCourse.price),
          }),
        },
      );

      const result = await response.json();

      if (response.ok && result.success) {
        setCourses((previousCourses) =>
          previousCourses.map((course) =>
            course._id === editingCourse._id
              ? {
                  ...course,
                  ...editingCourse,
                  price: Number(editingCourse.price),
                }
              : course,
          ),
        );

        setEditingCourse(null);
        Swal.fire("Updated!", "Course updated successfully.", "success");
      } else {
        Swal.fire(
          "Error",
          result.message || "Unable to update course.",
          "error",
        );
      }
    } catch (error) {
      console.error("Update course error:", error);
      Swal.fire("Error", "Unable to connect to the server.", "error");
    }
  };

  const handleArchiveCourse = async (courseId) => {
    const confirmArchive = await Swal.fire({
      title: "Archive Course?",
      text: "This course will disappear from the public catalogue. Existing enrolled students will retain access.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Archive",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#d97706",
    });

    if (!confirmArchive.isConfirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/courses/${courseId}/archive`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (response.ok && result.success) {
        setCourses((previousCourses) =>
          previousCourses.map((course) =>
            course._id === courseId
              ? { ...course, status: "archived" }
              : course,
          ),
        );

        Swal.fire("Archived!", "Course archived successfully.", "success");
      } else {
        Swal.fire(
          "Error",
          result.message || "Unable to archive course.",
          "error",
        );
      }
    } catch (error) {
      console.error("Archive course error:", error);
      Swal.fire("Error", "Unable to connect to the server.", "error");
    }
  };

  const handleRestoreCourse = async (courseId) => {
    const confirmRestore = await Swal.fire({
      title: "Restore Course?",
      text: "This course will become visible in the public catalogue again, and new students can enroll.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, Restore",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#16a34a",
    });

    if (!confirmRestore.isConfirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/courses/${courseId}/restore`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (response.ok && result.success) {
        setCourses((previousCourses) =>
          previousCourses.map((course) =>
            course._id === courseId
              ? { ...course, status: "published" }
              : course,
          ),
        );

        Swal.fire("Restored!", "Course restored successfully.", "success");
      } else {
        Swal.fire(
          "Error",
          result.message || "Unable to restore course.",
          "error",
        );
      }
    } catch (error) {
      console.error("Restore course error:", error);
      Swal.fire("Error", "Unable to connect to the server.", "error");
    }
  };

  return (
    <div className="instructor-courses">
      <div className="courses-header">
        <div>
          <h2>My Courses</h2>
          <p>Manage and track all your courses.</p>
        </div>

        <button className="create-course-btn" onClick={onCreateCourse}>
          + Create New Course
        </button>
      </div>

      <div className="courses-summary">
        <div className="course-summary-card">
          <span>Total Courses</span>
          <h3>{courses.length}</h3>
        </div>

        <div className="course-summary-card">
          <span>Published</span>
          <h3>
            {courses.filter((course) => course.status === "published").length}
          </h3>
        </div>

        <div className="course-summary-card">
          <span>Pending</span>
          <h3>
            {courses.filter((course) => course.status === "pending").length}
          </h3>
        </div>

        <div className="course-summary-card">
          <span>Drafts</span>
          <h3>
            {courses.filter((course) => course.status === "draft").length}
          </h3>
        </div>
      </div>

      <div className="courses-list-section">
        <h3>All Courses</h3>
        {editingCourse && (
          <div className="edit-course-form">
            <h3>Edit Course</h3>

            <div className="form-group">
              <label>Course Title</label>
              <input
                type="text"
                required
                value={editingCourse.title}
                onChange={(e) =>
                  setEditingCourse({
                    ...editingCourse,
                    title: e.target.value,
                  })
                }
              />
            </div>

            <div className="form-group">
              <label>Category</label>
              <input
                type="text"
                required
                value={editingCourse.category}
                onChange={(e) =>
                  setEditingCourse({
                    ...editingCourse,
                    category: e.target.value,
                  })
                }
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                required
                value={editingCourse.description}
                onChange={(e) =>
                  setEditingCourse({
                    ...editingCourse,
                    description: e.target.value,
                  })
                }
              />
            </div>

            <div className="form-group">
              <label>Difficulty Level</label>
              <select
                required
                value={editingCourse.level}
                onChange={(e) =>
                  setEditingCourse({
                    ...editingCourse,
                    level: e.target.value,
                  })
                }
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div className="form-group">
              <label>Price (₹)</label>
              <input
                type="number"
                required
                min="0"
                value={editingCourse.price}
                disabled={editingCourse.status === "published"}
                onChange={(e) =>
                  setEditingCourse({
                    ...editingCourse,
                    price: e.target.value,
                  })
                }
              />
              {editingCourse.status === "published" && (
                <small>Price cannot be changed after publication.</small>
              )}
            </div>

            <div className="edit-course-actions">
              <button type="button" onClick={handleUpdateCourse}>
                Save Changes
              </button>

              <button type="button" onClick={() => setEditingCourse(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <p>Loading courses...</p>
        ) : courses.length === 0 ? (
          <div className="empty-courses">
            <h3>No courses yet</h3>
            <p>Your created courses will appear here.</p>
          </div>
        ) : (
          <div className="instructor-course-list">
            {currentCourses.map((course) => (
              <div className="instructor-course-card" key={course._id}>
                <div className="course-card-top">
                  <div>
                    <span className="course-category">{course.category}</span>

                    <h3>{course.title}</h3>
                    <p>{course.description}</p>
                  </div>

                  <span className={`course-status ${course.status}`}>
                    {course.status}
                  </span>
                </div>
                {course.status === "rejected" && course.rejectionReason && (
                  <p className="course-rejection-reason">
                    Rejection Reason: {course.rejectionReason}
                  </p>
                )}

                <div className="course-card-details">
                  <span>{course.level}</span>
                  <span>₹{course.price}</span>
                  <span>⭐ {course.rating || 0}</span>
                  <span>👥 {course.enrollmentCount || 0} Enrolled</span>
                </div>

                <div className="course-card-actions">
                  {course.status !== "archived" &&
                    (course.status !== "published" ||
                      course.enrollmentCount === 0) && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleEditCourse(course)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-course-btn"
                          onClick={() => handleDeleteCourse(course._id)}
                        >
                          Delete
                        </button>
                      </>
                    )}

                  {course.status === "published" &&
                    course.enrollmentCount > 0 && (
                      <button
                        type="button"
                        className="archive-course-btn"
                        onClick={() => handleArchiveCourse(course._id)}
                      >
                        Archive
                      </button>
                    )}
                  {course.status === "archived" && (
                    <button
                      type="button"
                      className="restore-course-btn"
                      onClick={() => handleRestoreCourse(course._id)}
                    >
                      Restore
                    </button>
                  )}

                  {["draft", "rejected"].includes(course.status) && (
                    <button
                      type="button"
                      className="submit-course-btn"
                      onClick={() => handleSubmitForApproval(course._id)}
                    >
                      {course.status === "rejected"
                        ? "Resubmit for Approval"
                        : "Submit for Approval"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && courses.length > coursesPerPage && (
          <div className="courses-pagination">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(currentPage - 1)}
            >
              Previous
            </button>

            <span>
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(currentPage + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default InstructorCourses;
