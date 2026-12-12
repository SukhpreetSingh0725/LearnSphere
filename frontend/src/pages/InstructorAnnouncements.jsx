
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

function InstructorAnnouncements() {
  const { token } = useAuth();
  const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
        setError(err.message);
      }
    };

    if (token) fetchCourses();
  }, [API, token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!courseId || !title.trim() || !message.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API}/api/announcements/${courseId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ title, message }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to publish announcement");
      }

      setTitle("");
      setMessage("");
      setSuccess("Announcement published successfully!");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>Course Announcements</h2>

      {error && <p style={{ color: "red" }}>{error}</p>}
      {success && <p style={{ color: "green" }}>{success}</p>}

      <form onSubmit={handleSubmit}>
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

        <br /><br />

        <label>Announcement Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={150}
          placeholder="Enter announcement title"
        />

        <br /><br />

        <label>Message</label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={3000}
          rows={5}
          placeholder="Write your announcement..."
        />

        <br /><br />

        <button type="submit" disabled={loading}>
          {loading ? "Publishing..." : "Publish Announcement"}
        </button>
      </form>
    </div>
  );
}

export default InstructorAnnouncements;
