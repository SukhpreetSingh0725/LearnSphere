import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import Swal from "sweetalert2";
import "./InstructorAnnouncements.css";

function InstructorAnnouncements() {
  const { token } = useAuth();
  const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const response = await fetch(`${API}/api/courses/my-courses`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch courses");
        }

        setCourses(data.data || []);
      } catch (err) {
        await Swal.fire("Loading Failed", err.message, "error");
      }
    };

    if (token) fetchCourses();
  }, [API, token]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!courseId || !title.trim() || !message.trim()) {
      await Swal.fire(
        "Missing Details",
        "Please fill in all fields.",
        "warning",
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API}/api/announcements/${courseId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, message }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to publish announcement");
      }

      setTitle("");
      setMessage("");
      await Swal.fire(
        "Published",
        "Announcement published successfully!",
        "success",
      );
    } catch (err) {
      await Swal.fire("Publishing Failed", err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="announcements-page">
      <div className="announcements-header">
        <div>
          <h2>Course Announcements</h2>
          <p>Share important updates and information with your students.</p>
        </div>
      </div>

      <div className="announcement-form-card">
        <div className="announcement-form-heading">
          <h3>Create Announcement</h3>
          <p>Fill in the details below to publish an announcement.</p>
        </div>

        <form onSubmit={handleSubmit} className="announcement-form">
          <div className="announcement-field">
            <label>Select Course</label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
            >
              <option value="">Select a course</option>
              {courses.map((course) => (
                <option key={course._id} value={course._id}>
                  {course.title}
                </option>
              ))}
            </select>
          </div>

          <div className="announcement-field">
            <label>Announcement Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={150}
              placeholder="Enter announcement title"
            />
            <span className="announcement-hint">Maximum 150 characters</span>
          </div>

          <div className="announcement-field">
            <label>Message</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={3000}
              rows={6}
              placeholder="Write your announcement..."
            />
            <span className="announcement-hint">Maximum 3000 characters</span>
          </div>

          <div className="announcement-form-actions">
            <button type="submit" disabled={loading}>
              {loading ? "Publishing..." : "Publish Announcement"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default InstructorAnnouncements;
